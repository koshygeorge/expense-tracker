import type { Commitment, CommitmentPayment, MonthKey } from './types';

export type AlertKind = 'LOW_BALANCE' | 'MISSED_COMMITMENT' | 'UPCOMING_COMMITMENT';

export interface AppAlert { kind: AlertKind; commitmentId?: string; message: string }

/** Generic, PII-free texts: safe to show on a lock screen. */
export const SAFE_TEXT: Record<AlertKind, string> = {
  LOW_BALANCE: 'Your balance needs attention.',
  MISSED_COMMITMENT: 'A payment needs your update.',
  UPCOMING_COMMITMENT: 'A payment is coming up soon.',
};

/** Reminder offsets in days relative to due day. */
export const REMINDER_OFFSETS = [-3, 0, 1] as const;

export function missedCommitments(
  commitments: Commitment[], payments: CommitmentPayment[], month: MonthKey, today: number,
): Commitment[] {
  const paid = new Set(payments.filter(p => p.month === month).map(p => p.commitmentId));
  return commitments.filter(c => c.mandatory && today >= c.dueDay && !paid.has(c.id));
}

export function evaluateAlerts(args: {
  left: number; threshold: number; commitments: Commitment[];
  payments: CommitmentPayment[]; month: MonthKey; today: number;
}): AppAlert[] {
  const alerts: AppAlert[] = [];
  if (args.left < args.threshold) alerts.push({ kind: 'LOW_BALANCE', message: SAFE_TEXT.LOW_BALANCE });
  for (const c of missedCommitments(args.commitments, args.payments, args.month, args.today)) {
    alerts.push({ kind: 'MISSED_COMMITMENT', commitmentId: c.id, message: SAFE_TEXT.MISSED_COMMITMENT });
  }
  return alerts;
}
