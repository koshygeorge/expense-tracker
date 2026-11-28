[← Back to README](../README.md)

# 8. Bleed Points & Trends

A **Bleed Point** is a category where your spending keeps growing, so money is quietly leaking.

## How it's worked out
MoneyPulse compares **this month** with your **average for the last 3 months**, then ranks categories by how much they've grown.

| Category | 3-month average | This month | Growth |
|---|---|---|---|
| 🍔 Food | 6,000 | 8,400 | **+40%** 🩸 |
| 🚕 Transport | 3,000 | 3,600 | +20% |
| 📱 Mobile & Data | 700 | 700 | 0% |

```mermaid
flowchart LR
    H["Last 3 months"] --> AVG["Average"]
    AVG --> CMP["Compare with this month"]
    CMP --> R["Rank by growth"]
    R --> T["Top bleed points shown<br/>in red/amber"]
```

## Trends
Simple bar and line charts show each category over time, colour-coded:
- 🟢 Mint: steady or down
- 🟠 Amber: rising
- 🔴 Coral: bleeding

Charts also have text labels, so you don't have to rely on colour alone.

---

## For the technical reader
- `src/domain/bleed.ts`: `growth = (current − avg3) / avg3`; categories with `avg3 = 0` show as "new" instead of a growth figure. A category is listed only if growth ≥ 10% and the absolute increase is above a small floor, to avoid noise.
- Charts are accessible: each bar carries an `accessibilityLabel` with the value and the change.

[← Back to README](../README.md)
