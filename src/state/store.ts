import { create } from 'zustand';
import { repo } from '../db/repo';
import { openDatabase, closeDatabase, destroyDatabase } from '../db/database';
import { computeDelta, type DeltaBreakdown } from '../domain/delta';
import { evaluateAlerts, type AppAlert } from '../domain/alerts';
import { nextLockState, type LockState } from '../domain/lock';
import { findBleedPoints, type BleedPoint } from '../domain/bleed';
import { suggestAutofill } from '../domain/trends';
import { hashPin, verifyPin } from '../security/crypto';
import { createDataKey, createRecoveryPhrase, isValidRecoveryPhrase } from '../security/recovery';
import * as keys from '../security/keystore';
import * as cloud from '../sync/cloudSync';
import { initNotifications, scheduleReminders, notifyLowBalance } from '../notifications/scheduler';
import type { Charity, Commitment, CommitmentPayment, Expense, ExpenseCategory, Income, MonthKey, Settings } from '../domain/types';

export type Phase = 'loading' | 'welcome' | 'recoveryCode' | 'unlock' | 'restore' | 'ready';

export const currentMonth = (d = new Date()): MonthKey => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` as MonthKey;
const uid = (): string => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

interface State {
  phase: Phase;
  error: string | null;
  pendingPhrase: string | null;
  settings: Settings;
  month: MonthKey;
  income: Income[]; commitments: Commitment[]; payments: CommitmentPayment[];
  expenses: Expense[]; charity: Charity;
  lock: LockState;
  delta: DeltaBreakdown;
  alerts: AppAlert[];
  bleed: BleedPoint[];
  suggestions: Record<string, number>;

  boot(): Promise<void>;
  startSetup(pin: string, currency: string, thresholdMinor: number): Promise<void>;
  confirmRecoveryCode(): Promise<void>;
  unlockWithPin(pin: string): Promise<boolean>;
  unlockedByBiometrics(): Promise<void>;
  lockApp(): void;
  restoreWithBlockStore(pin: string): Promise<boolean>;
  restoreWithPhrase(pin: string, phrase: string): Promise<boolean>;
  signIn(): Promise<void>;

  setCurrency(c: string): void;
  setThreshold(n: number): void;
  addIncome(label: string, amount: number): void;
  saveCommitment(c: Omit<Commitment, 'id'> & { id?: string }): boolean;
  removeCommitment(id: string): boolean;
  markPaid(id: string): void;
  addExpense(category: ExpenseCategory, amount: number, note?: string): void;
  setCharity(planned: number, given: number): void;
  exportData(): string;
  deleteEverything(): Promise<void>;
}

const emptyDelta: DeltaBreakdown = { income: 0, committed: 0, charity: 0, spent: 0, left: 0 };
const defaultSettings: Settings = { currency: 'INR', thresholdMinor: 0, cycleStartDay: 1 };

export const useStore = create<State>((set, get) => {
  /** Recompute everything derived from the database, apply lock + alerts, schedule reminders, push encrypted copy. */
  const refresh = (sync = true): void => {
    const month = currentMonth();
    const settings: Settings = {
      currency: repo.getSetting('currency') ?? 'INR',
      thresholdMinor: Number(repo.getSetting('threshold') ?? '0'),
      cycleStartDay: Number(repo.getSetting('cycleStartDay') ?? '1'),
    };
    const income = repo.income(month);
    const commitments = repo.commitments();
    const payments = repo.payments(month);
    const expenses = repo.expenses(month);
    const charity = repo.charity(month);
    const delta = computeDelta({ month, income, commitments, payments, expenses, charity });
    const prevLock = JSON.parse(repo.getSetting('lock') ?? '{"locked":false,"lockedMonth":null}') as LockState;
    const lock = nextLockState(prevLock, month, delta.left < settings.thresholdMinor, income.length > 0);
    if (lock !== prevLock) repo.setSetting('lock', JSON.stringify(lock));
    const alerts = income.length === 0 ? [] : evaluateAlerts({
      left: delta.left, threshold: settings.thresholdMinor, commitments, payments, month, today: new Date().getDate(),
    });
    const history = repo.categoryHistory();
    const invHistory = repo.investmentHistory();
    const suggestions: Record<string, number> = {};
    for (const [k, v] of Object.entries(history)) {
      const s = suggestAutofill(k, v.slice(0, -1)); // history before the current month
      if (s !== null && (history[k]?.length ?? 0) >= 1 && !expenses.some(e => e.category === k)) suggestions[k] = s;
    }
    for (const [k, v] of Object.entries(invHistory)) {
      const s = suggestAutofill(k, v);
      if (s !== null) suggestions[k] = s;
    }
    set({ settings, month, income, commitments, payments, expenses, charity, lock, delta, alerts,
      bleed: findBleedPoints(history), suggestions });
    if (alerts.some(a => a.kind === 'LOW_BALANCE') && repo.getSetting('lowNotifiedMonth') !== month) {
      repo.setSetting('lowNotifiedMonth', month);
      void notifyLowBalance();
    }
    void scheduleReminders(commitments);
    if (sync) void keys.loadDataKey().then(k => k && cloud.pushEncryptedCopy(k)).catch(() => undefined);
  };

  const finishUnlock = async (dk: Uint8Array): Promise<void> => {
    openDatabase(dk);
    refresh(false);
    await initNotifications();
    set({ phase: 'ready', error: null });
  };

  return {
    phase: 'loading', error: null, pendingPhrase: null, settings: defaultSettings, month: currentMonth(),
    income: [], commitments: [], payments: [], expenses: [], charity: { month: currentMonth(), planned: 0, given: 0 },
    lock: { locked: false, lockedMonth: null }, delta: emptyDelta, alerts: [], bleed: [], suggestions: {},

    async boot() {
      const dk = await keys.loadDataKey();
      set({ phase: dk && (await keys.loadPinHash()) ? 'unlock' : 'welcome' });
    },

    async signIn() {
      try { await cloud.signInWithGoogle(); set({ error: null }); }
      catch { set({ error: 'Google sign-in did not complete. Please try again.' }); }
    },

    async startSetup(pin, currency, thresholdMinor) {
      const dk = createDataKey();
      const phrase = createRecoveryPhrase();
      await keys.saveDataKey(dk);
      await keys.savePinHash(hashPin(pin));
      openDatabase(dk);
      repo.setSetting('currency', currency);
      repo.setSetting('threshold', String(thresholdMinor));
      const wrapped = cloud.makeWrappedKey(dk, phrase);
      await cloud.pushEncryptedCopy(dk, wrapped).catch(() => undefined);
      set({ pendingPhrase: phrase, phase: 'recoveryCode' });
    },

    async confirmRecoveryCode() {
      set({ pendingPhrase: null }); // the phrase is never kept after the user has saved it
      const dk = await keys.loadDataKey();
      if (dk) await finishUnlock(dk);
    },

    async unlockWithPin(pin) {
      const wait = await keys.pinWaitSeconds();
      if (wait > 0) { set({ error: `Too many tries. Please wait ${wait} seconds.` }); return false; }
      const stored = await keys.loadPinHash();
      if (!stored || !verifyPin(pin, stored)) {
        const r = await keys.registerPinFailure();
        set({ error: r.waitSeconds ? `Wrong PIN. Please wait ${r.waitSeconds} seconds.` : 'Wrong PIN. Please try again.' });
        return false;
      }
      await keys.resetPinFailures();
      const dk = await keys.loadDataKey();
      if (!dk) return false;
      await finishUnlock(dk);
      return true;
    },

    async unlockedByBiometrics() {
      const dk = await keys.loadDataKey();
      if (dk) await finishUnlock(dk);
    },

    lockApp() { closeDatabase(); set({ phase: 'unlock', error: null }); },

    async restoreWithBlockStore(pin) {
      const dk = await keys.restoreKeyFromBlockStore();
      if (!dk) { set({ error: 'Automatic restore was not available on this phone.' }); return false; }
      return completeRestore(dk, pin);
    },

    async restoreWithPhrase(pin, phrase) {
      if (!isValidRecoveryPhrase(phrase)) { set({ error: 'That Emergency Passkey does not look right. Check the 12 words.' }); return false; }
      try { return await completeRestore(await cloud.restoreWithPhrase(phrase), pin); }
      catch { set({ error: 'Those words did not unlock your backup.' }); return false; }
    },

    setCurrency(c) { repo.setSetting('currency', c); refresh(); },
    setThreshold(n) { repo.setSetting('threshold', String(n)); refresh(); },
    addIncome(label, amount) { repo.upsertIncome({ id: uid(), month: get().month, label, amount }); refresh(); },

    saveCommitment(c) {
      const isNew = !c.id;
      const kind = c.kind;
      const { lock } = get();
      if (kind === 'INVESTMENT' && lock.locked) return false; // locked: no add/edit for investments
      repo.upsertCommitment({ ...c, id: c.id ?? uid() } as Commitment);
      void isNew; refresh(); return true;
    },
    removeCommitment(id) {
      const c = get().commitments.find(x => x.id === id);
      if (c?.kind === 'INVESTMENT' && get().lock.locked) return false;
      repo.deleteCommitment(id); refresh(); return true;
    },
    markPaid(id) { repo.markPaid(id, get().month); refresh(); },
    addExpense(category, amount, note) {
      repo.addExpense({ id: uid(), month: get().month, category, amount, ...(note ? { note } : {}) }); refresh();
    },
    setCharity(planned, given) { repo.setCharity({ month: get().month, planned, given }); refresh(); },

    exportData: () => JSON.stringify(repo.exportAll(), null, 2),

    async deleteEverything() {
      await cloud.deleteCloudCopyAndAccount().catch(() => undefined);
      destroyDatabase();
      await keys.wipeAllKeys();
      set({ phase: 'welcome', pendingPhrase: null });
    },
  };

  async function completeRestore(dk: Uint8Array, pin: string): Promise<boolean> {
    try {
      openDatabase(dk);
      const ok = await cloud.pullEncryptedCopy(dk);
      if (!ok) { closeDatabase(); set({ error: 'No backup found for this Google account.' }); return false; }
    } catch { closeDatabase(); set({ error: 'The backup could not be opened with that key.' }); return false; }
    await keys.saveDataKey(dk);
    await keys.savePinHash(hashPin(pin));
    await finishUnlock(dk);
    return true;
  }
});
