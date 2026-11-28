/** Repository: all queries are parameterised (no string concatenation, so no SQL injection). */
import { getDb } from './database';
import type { Commitment, CommitmentPayment, Expense, Income, Charity, MonthKey } from '../domain/types';

type Row = Record<string, unknown>;
const rows = (sql: string, params: (string | number | null)[] = []): Row[] =>
  (getDb().executeSync(sql, params).rows ?? []) as Row[];
const run = (sql: string, params: (string | number | null)[]): void => { getDb().executeSync(sql, params); };

export const repo = {
  getSetting: (k: string): string | null => (rows('SELECT v FROM settings WHERE k=?', [k])[0]?.v as string) ?? null,
  setSetting: (k: string, v: string) => run('INSERT OR REPLACE INTO settings(k,v) VALUES(?,?)', [k, v]),

  income: (m: MonthKey): Income[] => rows('SELECT * FROM income WHERE month=?', [m]) as unknown as Income[],
  upsertIncome: (i: Income) => run('INSERT OR REPLACE INTO income VALUES(?,?,?,?)', [i.id, i.month, i.label, i.amount]),

  commitments: (): Commitment[] => rows('SELECT * FROM commitments').map(r => ({
    id: r.id as string, kind: r.kind as Commitment['kind'], name: r.name as string,
    ...(r.investment_type ? { investmentType: r.investment_type as Commitment['investmentType'] } : {}),
    amount: r.amount as number, dueDay: r.due_day as number, mandatory: r.mandatory === 1,
  }) as Commitment),
  upsertCommitment: (c: Commitment) => run('INSERT OR REPLACE INTO commitments VALUES(?,?,?,?,?,?,?)',
    [c.id, c.kind, c.name, c.investmentType ?? null, c.amount, c.dueDay, c.mandatory ? 1 : 0]),
  deleteCommitment: (id: string) => run('DELETE FROM commitments WHERE id=?', [id]),

  payments: (m: MonthKey): CommitmentPayment[] => rows('SELECT * FROM payments WHERE month=?', [m])
    .map(r => ({ commitmentId: r.commitment_id as string, month: r.month as MonthKey, paidOn: r.paid_on as string })),
  markPaid: (id: string, m: MonthKey) => run('INSERT OR REPLACE INTO payments VALUES(?,?,?)', [id, m, new Date().toISOString()]),

  expenses: (m: MonthKey): Expense[] => rows('SELECT * FROM expenses WHERE month=?', [m]) as unknown as Expense[],
  addExpense: (e: Expense) => run('INSERT INTO expenses VALUES(?,?,?,?,?)', [e.id, e.month, e.category, e.amount, e.note ?? null]),
  categoryHistory: (): Record<string, number[]> => {
    const out: Record<string, number[]> = {};
    for (const r of rows('SELECT category, month, SUM(amount) s FROM expenses GROUP BY category, month ORDER BY month')) {
      (out[r.category as string] ??= []).push(r.s as number);
    }
    return out;
  },
  investmentHistory: (): Record<string, number[]> => {
    const out: Record<string, number[]> = {};
    const q = `SELECT c.id id, p.month month, c.amount amount
               FROM payments p JOIN commitments c ON p.commitment_id = c.id
               WHERE c.kind = 'INVESTMENT' ORDER BY p.month`;
    for (const r of rows(q)) {
      (out[`INV:${r.id as string}`] ??= []).push(r.amount as number);
    }
    return out;
  },

  charity: (m: MonthKey): Charity =>
    (rows('SELECT * FROM charity WHERE month=?', [m])[0] as unknown as Charity) ?? { month: m, planned: 0, given: 0 },
  setCharity: (c: Charity) => run('INSERT OR REPLACE INTO charity VALUES(?,?,?)', [c.month, c.planned, c.given]),

  /** Full export for GDPR access/portability and cloud sync. */
  exportAll: (): Record<string, Row[]> => Object.fromEntries(
    ['settings', 'income', 'commitments', 'payments', 'expenses', 'charity'].map(t => [t, rows(`SELECT * FROM ${t}`)]),
  ),
  importAll: (data: Record<string, Row[]>) => {
    const allowed = ['settings', 'income', 'commitments', 'payments', 'expenses', 'charity'];
    for (const [table, list] of Object.entries(data)) {
      if (!allowed.includes(table)) continue;
      for (const r of list) {
        const cols = Object.keys(r).filter(c => /^[a-z_]+$/.test(c));
        run(`INSERT OR REPLACE INTO ${table}(${cols.join(',')}) VALUES(${cols.map(() => '?').join(',')})`,
          cols.map(c => r[c] as string | number | null));
      }
    }
  },
};
