import type { Minor } from './types';

export const CURRENCIES = [
  'INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'AUD', 'CAD', 'JPY', 'CHF', 'SAR', 'ZAR', 'NZD', 'MYR', 'QAR',
] as const;

/** Canonical internal scale: all amounts are stored as hundredths of a major unit (e.g. 10000.00 -> 1000000). */
export const STORED_SCALE = 100;

/**
 * Display-only formatting: values are NOT converted using exchange rates when currency changes.
 * Always divides by STORED_SCALE so switching to a 0-decimal currency (e.g. JPY) never inflates values 100x.
 */
export function formatMoney(minor: Minor, currency: string, locale?: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(minor / STORED_SCALE);
}

/** Parse user text ("1,234.50") to canonical minor units. Returns null for invalid input. */
export function parseMoney(text: string): Minor | null {
  const clean = text.replace(/[,\s]/g, '');
  if (!/^\d{1,12}(\.\d{0,2})?$/.test(clean)) return null;
  return Math.round(parseFloat(clean) * STORED_SCALE);
}
