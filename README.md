# 💰 MoneyPulse

**MoneyPulse shows you how much of your salary is really left each month.** It tracks loan payments (EMIs), investments, charity and everyday spending, reminds you before things are due, and warns you when money runs low. It also shows where your money is quietly leaking (your **Bleed Points**).

This is the **Android MVP**, built with React Native + TypeScript (Expo bare workflow).

---

## ✨ Features at a glance

- 💵 Monthly income and **Money Left** (the "delta") at a glance
- 🏦 Loan EMI reminders: 3 days before, on the day, 1 day late
- 📈 Investment tracking: Mutual Funds/SIP, Post Office, NPS, PPF, Insurance, Shares, FD, Gold, EPF/VPF, Other
- 🤝 Flexible charity set-asides
- 🛒 Expense categories (Gym, Transport, Mobile & Data, Food, plus your own)
- 🪄 **Auto-fill** for amounts that stay the same for 3 months
- 🔔 Low-balance alert, and investments are protected (locked) while money is low
- 🩸 Bleed Points and trends
- 🌍 Currency picker (changes display only, works offline)
- 🔐 Encrypted on your phone; the cloud copy is encrypted too. No ads, no tracking

```mermaid
flowchart LR
    S["💰 Income"] --> P["MoneyPulse"]
    P --> C["🔒 Committed<br/>EMIs & investments"]
    P --> D["🤝 Charity"]
    P --> E["🛒 Spending"]
    P --> L["✅ Money Left"]
    L --> A{"Below your<br/>safety limit?"}
    A -- Yes --> W["🔔 Alert + investments locked"]
    A -- No --> OK["😊 All good"]
```

---

## 📚 Table of contents

| # | Page | What's inside |
|---|---|---|
| 1 | [Overview](docs/01-overview.md) | What the app does, the Money Left formula |
| 2 | [Getting started](docs/02-getting-started.md) | First-time setup |
| 3 | [Income & commitments](docs/03-income-and-commitments.md) | Salary, EMIs, investments, reminders |
| 4 | [Expenses & auto-fill](docs/04-expenses-and-autofill.md) | Categories, 3-month auto-fill |
| 5 | [Charity](docs/05-charity.md) | Flexible giving |
| 6 | [Alerts & lock](docs/06-alerts-and-lock.md) | The two alerts, what "locked" means |
| 7 | [Currency](docs/07-currency.md) | Switching currency display |
| 8 | [Bleed Points & trends](docs/08-bleed-points-and-trends.md) | Where money leaks |
| 9 | [Security](docs/09-security.md) | How your data is protected |
| 10 | [Fallback & recovery](docs/10-fallback-and-recovery.md) | New phone, forgotten PIN |
| 11 | [Privacy & compliance](docs/11-privacy-and-compliance.md) | GDPR, DPDP, CCPA, your rights |
| 12 | [Architecture](docs/12-architecture.md) | How it's built |
| 13 | [Roadmap](docs/13-roadmap.md) | Build stages and what's next |

---

## 🛠️ For developers

### Prerequisites
- **Node.js 20 LTS**
- **JDK 17**
- **Android Studio** (Android SDK, an emulator or a USB-debuggable device)

### Quick start
```bash
npm install                    # install dependencies
npx expo prebuild -p android   # generate the native Android project
npx expo run:android           # build & launch on emulator/device
npm test                       # unit tests (Jest, domain logic)
npm run typecheck              # TypeScript strict check (tsc --noEmit)
```

### Project structure
```text
moneypulse/
├── src/
│   ├── domain/         # Pure business rules: delta, trends, bleed, lock, alerts (unit-tested)
│   ├── security/       # Keystore, PIN/biometrics, auto-lock, hardening, crypto
│   ├── db/             # SQLCipher schema + repositories
│   ├── sync/           # Encrypted Firestore backup/restore, Block Store
│   ├── notifications/  # Local reminder scheduler (generic text only)
│   ├── state/          # App state stores
│   ├── theme/          # Design tokens: colors, type, spacing
│   ├── components/     # Reusable UI parts
│   └── screens/        # Onboarding, Home, Commitments, Expenses, Charity, Bleed, Settings
├── docs/               # This documentation
└── README.md
```

> Money is stored as **integer minor units** (e.g. paise/cents) with an ISO currency code. Never use floats for amounts.
