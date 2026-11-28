[← Back to README](../README.md)

# 1. Overview

## What MoneyPulse does
MoneyPulse answers one question: **"How much of my money is actually left this month?"**

You tell it what comes in (salary) and what must go out (loan EMIs, investments, charity, everyday spending). It works out what's left, reminds you before payments are due, and warns you if you're running low.

## The Money Left formula

> **Money Left = Income − Committed − Charity − Spending**

| Part | Examples |
|---|---|
| **Income** | Salary, side income |
| **Committed** | Loan EMIs, SIPs, PPF, NPS, insurance premiums |
| **Charity** | Donations you set aside |
| **Spending** | Gym, Transport, Mobile & Data, Food, your own categories |

```mermaid
flowchart LR
    I["Income 50,000"] --> M["− Committed 20,000"]
    M --> C["− Charity 1,000"]
    C --> S["− Spending 18,000"]
    S --> L["= Money Left 11,000"]
```

## A month with MoneyPulse
```mermaid
flowchart LR
    A["Salary day"] --> B["Amounts pre-filled<br/>if steady for 3 months"]
    B --> C["You confirm"]
    C --> D["Reminders before due dates"]
    D --> E["You spend & record"]
    E --> F["Month-end summary<br/>+ Bleed Points"]
    F --> A
```

## Who it's for
Anyone who earns a monthly salary and wants a simple, private view of their money. No finance knowledge needed.

---

## For the technical reader
- Formula implemented in `src/domain/delta.ts` as a pure function over integer minor units.
- Cycle boundaries are driven by the user's salary day (stored in settings), not calendar months.
- Home screen ("Money Glass") subscribes to the state store and recalculates on every write.

[← Back to README](../README.md)
