import { computeDelta } from './delta';
import { suggestAutofill } from './trends';
import { findBleedPoints } from './bleed';
import { nextLockState, isCommitmentActionAllowed } from './lock';
import { evaluateAlerts } from './alerts';
import { formatMoney, parseMoney } from './money';
import type { Commitment, MonthSnapshot } from './types';

const emi: Commitment = { id: 'l1', kind: 'LOAN', name: 'Home', amount: 20000_00, dueDay: 5, mandatory: true };
const sip: Commitment = { id: 'i1', kind: 'INVESTMENT', investmentType: 'MUTUAL_FUND', name: 'SIP', amount: 5000_00, dueDay: 10, mandatory: true };

const snap: MonthSnapshot = {
  month: '2026-11',
  income: [{ id: 's', month: '2026-11', label: 'Salary', amount: 80000_00 }],
  commitments: [emi, sip],
  payments: [],
  expenses: [{ id: 'e', month: '2026-11', category: 'FOOD', amount: 8000_00 }],
  charity: { month: '2026-11', planned: 2000_00, given: 0 },
};

describe('delta', () => {
  it('computes money left', () => {
    expect(computeDelta(snap).left).toBe(45000_00);
  });
});

describe('autofill', () => {
  it('suggests when 3 months within 5%', () => expect(suggestAutofill('GYM', [1500, 1500, 1520])).toBe(1507));
  it('rejects inconsistent', () => expect(suggestAutofill('FOOD', [5000, 8000, 6000])).toBeNull());
  it('never fills OTHER or income', () => {
    expect(suggestAutofill('OTHER', [1, 1, 1])).toBeNull();
    expect(suggestAutofill('INCOME', [1, 1, 1])).toBeNull();
  });
  it('fills investments', () => expect(suggestAutofill('INV:i1', [500, 500, 500])).toBe(500));
});

describe('bleed points', () => {
  it('ranks growing categories', () => {
    const r = findBleedPoints({ FOOD: [5000, 5000, 5000, 7000], GYM: [1500, 1500, 1500, 1500] });
    expect(r).toHaveLength(1);
    expect(r[0]?.percent).toBe(40);
  });
});

describe('lock', () => {
  it('locks on breach, sticks for month, resets next month', () => {
    let s = nextLockState({ locked: false, lockedMonth: null }, '2026-11', true);
    expect(s.locked).toBe(true);
    s = nextLockState(s, '2026-11', false);
    expect(s.locked).toBe(true);
    expect(isCommitmentActionAllowed(s, 'EDIT_AMOUNT')).toBe(false);
    expect(isCommitmentActionAllowed(s, 'MARK_PAID')).toBe(true);
    s = nextLockState(s, '2026-12', false);
    expect(s.locked).toBe(false);
  });
});

describe('alerts', () => {
  it('raises low balance and missed EMI', () => {
    const a = evaluateAlerts({ left: 100, threshold: 500, commitments: [emi, sip], payments: [], month: '2026-11', today: 6 });
    expect(a.map(x => x.kind)).toEqual(['LOW_BALANCE', 'MISSED_COMMITMENT']);
  });
  it('no missed alert when paid', () => {
    const a = evaluateAlerts({ left: 1000, threshold: 500, commitments: [emi], payments: [{ commitmentId: 'l1', month: '2026-11', paidOn: 'x' }], month: '2026-11', today: 6 });
    expect(a).toEqual([]);
  });
});

describe('parseMoney & formatMoney', () => {
  it('parses and rejects', () => {
    expect(parseMoney('1,234.50')).toBe(123450);
    expect(parseMoney('abc')).toBeNull();
    expect(parseMoney('-5')).toBeNull();
  });
  it('does not inflate 0-decimal currencies like JPY by 100x', () => {
    const minor = parseMoney('10000') ?? 0;
    expect(formatMoney(minor, 'USD', 'en-US')).toBe('$10,000.00');
    expect(formatMoney(minor, 'JPY', 'en-US')).toBe('¥10,000');
  });
});
