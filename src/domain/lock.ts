export type CommitmentAction = 'EDIT_AMOUNT' | 'DELETE' | 'ADD' | 'MARK_PAID';

export interface LockState { locked: boolean; lockedMonth: string | null }

/**
 * Once money left breaches the threshold in a month, investments are locked for the rest
 * of that month (it stays locked even if balance recovers). Resets on a new cycle.
 */
export function nextLockState(prev: LockState, month: string, belowThreshold: boolean): LockState {
  if (prev.lockedMonth !== null && prev.lockedMonth !== month) prev = { locked: false, lockedMonth: null };
  if (prev.locked) return prev;
  return belowThreshold ? { locked: true, lockedMonth: month } : prev;
}

/** Charity and expenses are never governed by this; only commitments. */
export function isCommitmentActionAllowed(lock: LockState, action: CommitmentAction): boolean {
  if (!lock.locked) return true;
  return action === 'MARK_PAID';
}
