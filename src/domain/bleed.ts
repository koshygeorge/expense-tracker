import type { Minor } from './types';

export interface BleedPoint {
  category: string;
  current: Minor;
  average: Minor;       // previous 3-month average
  increase: Minor;      // current - average
  percent: number;      // rounded %
}

/**
 * Rank categories whose current spend exceeds their previous 3-month average.
 * @param history map category -> monthly values, oldest first, last = current month
 */
export function findBleedPoints(history: Record<string, Minor[]>, minPercent = 10): BleedPoint[] {
  const out: BleedPoint[] = [];
  for (const [category, values] of Object.entries(history)) {
    if (values.length < 2) continue;
    const current = values[values.length - 1] ?? 0;
    const prev = values.slice(-4, -1);
    const average = Math.round(prev.reduce((a, b) => a + b, 0) / prev.length);
    if (average <= 0) continue;
    const increase = current - average;
    const percent = Math.round((increase / average) * 100);
    if (percent >= minPercent) out.push({ category, current, average, increase, percent });
  }
  return out.sort((a, b) => b.increase - a.increase);
}
