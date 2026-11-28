[← Back to README](../README.md)

# 4. Expenses & Auto-fill

## Expense categories
Built in: **Gym**, **Transport**, **Mobile & Data**, **Food**. You can add your own (e.g. "Pet care") or use **Other**.

## Auto-fill: less typing
If an amount stays about the same (**within ±5%**) for **3 months in a row**, MoneyPulse fills it in for you next month. **You always confirm** before it counts.

```mermaid
flowchart TD
    A["Month 1: Gym 1,000"] --> B["Month 2: Gym 1,020"]
    B --> C["Month 3: Gym 990"]
    C --> D{"All within ±5%?"}
    D -- Yes --> E["Month 4: 'Gym 1,000?' suggested"]
    E --> F["You confirm or change"]
    D -- No --> G["No suggestion"]
```

| Auto-filled ✅ | Never auto-filled ❌ |
|---|---|
| Investments | Income |
| Gym, Transport, Mobile & Data, Food | Money Left (delta) |
| Your custom categories | "Other" |

---

## For the technical reader
- `src/domain/trends.ts`: `isConsistent(last3: number[])` returns true when every value is within ±5% of the 3-month mean; the suggested value is the most recent month's amount.
- Suggestions are stored as `pending` and excluded from totals until confirmed.
- Excluded kinds are enforced in the domain layer, not only in the UI.

[← Back to README](../README.md)
