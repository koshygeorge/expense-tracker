[← Back to README](../README.md)

# 7. Currency

Tap the **currency dropdown in the header** on any screen to switch, for example from ₹ to $.

## Important: display only
- The **symbol and number format** change (e.g. ₹1,00,000 → $100,000).
- The **numbers stay the same**. There's **no exchange-rate conversion**.
- Works **fully offline**. Nothing is sent anywhere.

```mermaid
flowchart LR
    A["₹ 1,00,000"] -- "switch to USD" --> B["$ 100,000"]
    B -. "no conversion" .-> N["Same value, new label"]
```

Use this if you move countries or prefer a different format.

---

## For the technical reader
- Stored as an ISO 4217 code in settings; formatting via `Intl.NumberFormat` (Hermes with Intl enabled) using the currency's minor-unit digits.
- Amounts are stored in minor units. Switching between currencies with different decimals (e.g. JPY has 0) re-renders using the stored integer, with no data mutation.

[← Back to README](../README.md)
