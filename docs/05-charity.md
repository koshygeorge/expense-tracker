[← Back to README](../README.md)

# 5. Charity

Set aside money for donations, such as a temple, church, mosque, NGO or a friend in need.

## Always flexible
- ✏️ **Edit** the amount any time
- ⏭️ **Skip** a month without guilt
- 🔓 Works **even when investments are locked** after a low-balance alert

```mermaid
flowchart LR
    C["Charity set-aside"] --> E["Edit"]
    C --> S["Skip this month"]
    C --> P["Mark as given ✓"]
    L["🔒 Investments locked"] -. "does not affect" .-> C
```

Charity is subtracted from Money Left, so you always see the true picture.

---

## For the technical reader
- `charity` entity has no `isMandatory` flag and is excluded from `lock.ts` rules and from Alert 2.
- Skipping sets `status = skipped` for the cycle (amount counted as 0).
- Charity can be auto-filled only if the user enables it per entry. It is treated as a custom category.

[← Back to README](../README.md)
