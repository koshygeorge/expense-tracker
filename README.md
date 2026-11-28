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
| 14 | [Review findings](docs/14-review-findings.md) | What reviewers found, what is fixed, what is open |

---

## 🛠️ For developers

### Prerequisites
- **Node.js 20 LTS**
- **JDK 17**
- **Android Studio** (Android SDK, an emulator or a USB-debuggable device)

### One-time setup
1. **Firebase (free Spark plan):** create a project, add an Android app with package `com.moneypulse.app`, enable **Authentication > Google**, create **Firestore**, and publish [firestore.rules](firestore.rules).
2. Add your debug and release **SHA-1** fingerprints in Firebase project settings (needed for Google sign-in).
3. Download `google-services.json` into the project root (copy [google-services.json.example](google-services.json.example) for the shape). It is git-ignored.
4. Put your **Web client ID** into `GOOGLE_WEB_CLIENT_ID` in [src/App.tsx](src/App.tsx).
5. **Block Store:** after `expo prebuild`, copy [native/android/MPBlockStoreModule.kt](native/android/MPBlockStoreModule.kt) into `android/app/src/main/java/com/moneypulse/app/blockstore/`, register `MPBlockStorePackage()` in `MainApplication.kt`, and add `implementation("com.google.android.gms:play-services-auth-blockstore:16.4.0")` to `android/app/build.gradle`. Re-do this after `prebuild --clean` (a config plugin is planned).

### Quick start
```bash
npm install --legacy-peer-deps # install dependencies
npm test                       # unit tests (Jest, domain + security)
npm run typecheck              # TypeScript strict check (tsc --noEmit)
npm run lint                   # ESLint with security rules
npx expo prebuild -p android   # generate the native Android project
npx expo run:android           # build & launch on emulator/device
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
│   └── screens/        # AuthScreens (welcome, passkey, unlock), MainScreens (Home, Plan, Spend, Spikes, Settings)
├── native/android/     # Block Store bridge (Kotlin)
├── index.ts, firestore.rules, app.json
├── docs/               # This documentation
└── README.md
```

> Money is stored as **integer minor units** (e.g. paise/cents) with an ISO currency code. Never use floats for amounts.
