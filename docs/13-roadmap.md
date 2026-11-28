[← Back to README](../README.md)

# 13. Roadmap

```mermaid
flowchart LR
    S1["1. Foundation<br/>design & security"] --> S2["2. Sign-in, PIN,<br/>Recovery Code"]
    S2 --> S3["3. Income, loans,<br/>investments, charity, expenses"]
    S3 --> S4["4. Alerts, lock,<br/>auto-fill, Bleed Points"]
    S4 --> S5["5. Cloud copy &<br/>new-phone recovery"]
    S5 --> S6["6. Testing & Play Store"]
    S6 --> L["Later"]
```

| Stage | Delivers |
|---|---|
| 1. Foundation | Project setup, design system, encrypted DB, Keystore |
| 2. Identity | Consent, Google sign-in, PIN/biometrics, Recovery Code, Block Store |
| 3. Money data | Income, EMIs, investments, charity, expenses, currency |
| 4. Smart rules | Reminders, Alerts 1 & 2, lock, auto-fill, Bleed Points & trends |
| 5. Cloud | Encrypted Firestore sync, restore, export, delete |
| 6. Release | Tests, MASVS review, accessibility check, Data Safety form, Play Store launch |

## Later
- 🍎 **iOS** from the same React Native codebase (App Store, Keychain, iCloud Keychain in place of Block Store)
- 👨‍👩‍👧 **Family linking**: share selected budgets with a partner
- 🔑 **Optional server + PIN recovery**: an opt-in, easier recovery (e.g. a hardware-secured key escrow) for users who prefer convenience over zero-knowledge

---

## For the technical reader
- Each stage ends with a passing `npm test`, `npm run typecheck`, lint and `npm audit`.
- iOS will need: a Mac build host, the `FLAG_SECURE` equivalent (snapshot blur), Keychain with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`, and a Block Store replacement.
- Server PIN recovery would need rate-limited HSM/enclave escrow and a new threat-model review.

[← Back to README](../README.md)
