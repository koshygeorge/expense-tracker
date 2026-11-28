[← Back to README](../README.md)

# 6. Alerts & the Investment Lock

## 🔔 Alert 1: Running low
When **Money Left drops below your safety limit**, you get a notification: *"Your balance needs attention."* Your **investments become read-only until the next month starts**. You can still mark them as paid.

## 🔔 Alert 2: Missed payment update
When a **mandatory investment or EMI** hasn't been marked paid by its due date, you get reminders on the day and the next day.

```mermaid
flowchart TD
    subgraph A1["Alert 1"]
        X["Money Left below limit"] --> Y["Notify"] --> Z["Investments read-only<br/>until next cycle"]
    end
    subgraph A2["Alert 2"]
        D["Due date reached"] --> Q{"Marked paid?"}
        Q -- No --> R["Remind T-0 and T+1"]
        Q -- Yes --> OK["No alert"]
    end
```

## What "locked" means
| Action | Normal | Locked |
|---|---|---|
| Change investment amount | ✅ | ❌ |
| Delete an investment | ✅ | ❌ |
| Add a new investment | ✅ | ❌ |
| **Mark investment/EMI as paid** | ✅ | ✅ |
| Edit or skip charity | ✅ | ✅ |
| Add expenses | ✅ | ✅ |
| Change safety limit | ✅ | ✅ (the new limit applies next cycle) |

**Why lock?** So you don't quietly cut your savings when money is tight. It protects future-you. The lock lifts automatically on your next salary day.

---

## For the technical reader
- `src/domain/lock.ts`: `isLocked = cycle.lockedAt != null`; `lockedAt` is set the first time `delta < threshold` within the cycle and is cleared at rollover. It is sticky, so spending less later doesn't unlock it.
- Repository write guards reject investment mutations while locked (defence in depth beyond the UI).
- `src/domain/alerts.ts` deduplicates alerts per cycle per item.

[← Back to README](../README.md)
