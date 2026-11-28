[← Back to README](../README.md)

# 3. Income & Commitments

## Income
Add your monthly salary and any other regular income. Set your **salary day**; that's when a new month starts in MoneyPulse. Income is **never auto-filled**. You always enter it yourself, so the total is always right.

## Loans (EMIs)
For each loan, add a name (e.g. "Home loan"), the monthly EMI amount and the due date. MoneyPulse tells you how much to set aside before the due date.

## Investments
| Type | Examples |
|---|---|
| Mutual Funds / SIP | Monthly SIP in an index fund |
| Post Office schemes | RD, MIS, NSC, KVP, SCSS |
| NPS | Tier I / Tier II contributions |
| PPF | Yearly or monthly deposits |
| Insurance | Life, health, term premiums |
| Shares | Regular stock purchases |
| FD | Fixed / recurring deposits |
| Gold | Digital gold, SGB, gold savings |
| EPF / VPF | Voluntary contributions |
| Other | Anything else |

Each entry has a **type**, a **name**, an **amount**, a **due date** and whether it's **mandatory**.

## Reminders
```mermaid
flowchart LR
    T3["T-3<br/>3 days before:<br/>set money aside"] --> T0["T-0<br/>due today"]
    T0 --> P{"Marked paid?"}
    P -- Yes --> OK["✓ Done"]
    P -- No --> T1["T+1<br/>1 day late reminder"]
```
Tap **Mark as paid ✓** to stop the reminders. Notifications never show amounts or names, only "A payment needs attention".

---

## For the technical reader
- Entities: `income`, `loan`, `investment` (with `type` enum, `isMandatory`, `dueDay`, `amountMinor`).
- `src/notifications/scheduler.ts` schedules local notifications (T-3, T-0, T+1) and reschedules on edit, on mark-paid and at cycle rollover. Missing T+1 for a mandatory item triggers Alert 2 (see [Alerts](06-alerts-and-lock.md)).
- Due days past month end (e.g. the 31st) clamp to the last day of the month.

[← Back to README](../README.md)
