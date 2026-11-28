import type { MonthSnapshot, Minor } from './types';

export interface DeltaBreakdown {
  income: Minor;
  committed: Minor;   // loans + investments (full planned amount, paid or not: money is set aside)
  charity: Minor;     // given, or planned if more than given
  spent: Minor;
  left: Minor;        // the Delta
}

const sum = (xs: Minor[]): Minor => xs.reduce((a, b) => a + b, 0);

export function computeDelta(s: MonthSnapshot): DeltaBreakdown {
  const income = sum(s.income.map(i => i.amount));
  const committed = sum(s.commitments.map(c => c.amount));
  const charity = Math.max(s.charity.planned, s.charity.given);
  const spent = sum(s.expenses.map(e => e.amount));
  return { income, committed, charity, spent, left: income - committed - charity - spent };
}

export function isBelowThreshold(left: Minor, threshold: Minor): boolean {
  return left < threshold;
}
