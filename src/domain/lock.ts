import type { InvestmentType } from './types';

export type CommitmentKind = 'LOAN' | 'INVESTMENT';
export type CommitmentAction = 'EDIT_AMOUNT' | 'DELETE' | 'ADD' | 'MARK_PAID';

export interface LockState { locked: boolean; lockedMonth: string | null }

/**
 * Once money left breaches the threshold in a month, INVESTMENTS are locked for the rest of that
 * month (stays locked even if balance recovers). Resets on a new cycle.
 * Alerts/lock are deferred until income for the month has been entered (avoids a day-1 false alarm).
 */
export function nextLockState(
  prev: LockState, month: string, belowThreshold: boolean, incomeEntered = true,
): LockState {
  if (prev.lockedMonth !== null && prev.lockedMonth !== month) prev = { locked: false, lockedMonth: null };
  if (prev.locked || !incomeEntered) return prev;
  return belowThreshold ? { locked: true, lockedMonth: month } : prev;
}

/** Loans are never locked (they are legal obligations); charity/expenses are never governed here. */
export function isCommitmentActionAllowed(
  lock: LockState, action: CommitmentAction, kind: CommitmentKind = 'INVESTMENT',
): boolean {
  if (kind === 'LOAN' || !lock.locked) return true;
  return action === 'MARK_PAID';
}

export type { InvestmentType };
