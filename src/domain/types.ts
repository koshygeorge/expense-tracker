/** Core domain types. All money is stored as integer minor units (e.g. paise/cents) to avoid float errors. */

export type Minor = number;
export type MonthKey = `${number}-${string}`; // "2026-11"

export type InvestmentType =
  | 'MUTUAL_FUND' | 'POST_OFFICE' | 'NPS' | 'PPF' | 'INSURANCE'
  | 'SHARES' | 'FIXED_DEPOSIT' | 'GOLD' | 'EPF_VPF' | 'OTHER';

export type ExpenseCategory = 'GYM' | 'TRANSPORT' | 'MOBILE_DATA' | 'FOOD' | 'OTHER' | `CUSTOM:${string}`;

export interface Income { id: string; month: MonthKey; label: string; amount: Minor }

/** A mandatory monthly commitment: loan EMI or investment. */
export interface Commitment {
  id: string;
  kind: 'LOAN' | 'INVESTMENT';
  name: string;                 // e.g. "Home loan", "Axis Bluechip SIP"
  investmentType?: InvestmentType;
  amount: Minor;
  dueDay: number;               // 1..28
  mandatory: boolean;
}

export interface CommitmentPayment { commitmentId: string; month: MonthKey; paidOn: string /* ISO */ }

export interface Expense { id: string; month: MonthKey; category: ExpenseCategory; amount: Minor; note?: string }

export interface Charity { month: MonthKey; planned: Minor; given: Minor }

export interface Settings {
  currency: string;             // ISO 4217, display only
  thresholdMinor: Minor;        // alert when money left < this
  cycleStartDay: number;        // salary day
}

export interface MonthSnapshot {
  month: MonthKey;
  income: Income[];
  commitments: Commitment[];
  payments: CommitmentPayment[];
  expenses: Expense[];
  charity: Charity;
}
