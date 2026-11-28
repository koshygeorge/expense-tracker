import type { Minor } from './types';

/** Tolerance for "consistent": every value within ±5% of the 3-month mean. */
export const AUTOFILL_TOLERANCE = 0.05;
export const AUTOFILL_WINDOW = 3;

/** Keys that may be auto-filled: investments and expense categories, never income/delta/OTHER. */
export function isAutofillEligible(key: string): boolean {
  if (key === 'OTHER' || key === 'INCOME' || key === 'DELTA') return false;
  return key.startsWith('INV:') || ['GYM', 'TRANSPORT', 'MOBILE_DATA', 'FOOD'].includes(key) || key.startsWith('CUSTOM:');
}

/**
 * Given values for consecutive months (oldest first), return a suggested amount
 * if the last 3 are consistent, otherwise null. The user must always confirm.
 */
export function suggestAutofill(key: string, history: Minor[]): Minor | null {
  if (!isAutofillEligible(key) || history.length < AUTOFILL_WINDOW) return null;
  const window = history.slice(-AUTOFILL_WINDOW);
  if (window.some(v => v <= 0)) return null;
  const mean = window.reduce((a, b) => a + b, 0) / AUTOFILL_WINDOW;
  const consistent = window.every(v => Math.abs(v - mean) <= mean * AUTOFILL_TOLERANCE);
  return consistent ? Math.round(mean) : null;
}
