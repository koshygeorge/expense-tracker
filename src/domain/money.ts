import type { Minor } from './types';

export const CURRENCIES = [
  'INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'AUD', 'CAD', 'JPY', 'CHF', 'SAR', 'ZAR', 'NZD', 'MYR', 'QAR',
] as const;

/** Display-only formatting: values are NOT converted when currency changes. */
export function formatMoney(minor: Minor, currency: string, locale?: string): string {
  const digits = new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(minor / 10 ** digits);
}

/** Parse user text ("1,234.50") to minor units. Returns null for invalid input. */
export function parseMoney(text: string, fractionDigits = 2): Minor | null {
  const clean = text.replace(/[,\s]/g, '');
  if (!/^\d{1,12}(\.\d{0,2})?$/.test(clean)) return null;
  return Math.round(parseFloat(clean) * 10 ** fractionDigits);
}
