[← Back to README](../README.md)

# 14. Review findings and what we did about them

Five reviewers read the docs and code: a Product Owner, a Security officer, a Privacy lawyer, a Developer and Investor, and a first-time user. This page lists what they found and the current status.

## Fixed

| Finding | Fix |
|---|---|
| Docs said the phrase wraps the key, but the code derived the key from the phrase | Code now wraps a random data key with a phrase-derived key (`src/security/recovery.ts`), with tests |
| Firestore rules blocked the wrapped key | Rules allow and validate it (`firestore.rules`) |
| Android phone backup could copy the app folder | `allowBackup` set to `false` |
| PIN back-off was calculated but not enforced | Lockout time is saved and checked before each PIN try |
| SQLCipher got a text key | Now a raw 256-bit hex key; SQLCipher turned on in `package.json` |
| Lock froze loans as well as investments | Only investments lock; loans are never locked |
| Day-1 false alarm when no income is entered yet | Alerts and lock wait until income is entered |
| Alert timing differed between pages | Reminder 3 days before and on the due day; the "please update" alert starts the day after |
| Docs claimed root detection and StrongBox | Removed; listed as planned |
| Missing build pieces | Added `expo-build-properties`, `index.ts`, `google-services.json.example` |
| Scary words for new users | Screens say "Spending spikes", "Savings shield", "Emergency Passkey" |
| Accidental currency change | Header dropdown now asks for confirmation |

## Still open (honest list)

| Item | Why it matters | Plan |
|---|---|---|
| The PIN is an app-level gate, not tied to the key | A rooted phone could read the key | Require device authentication for key use |
| No foreground inactivity lock | Auto-lock works only after leaving the app | Add a touch timer |
| No root check | Rooted phones are outside our protection | Play Integrity API |
| Block Store module needs manual linking | `expo prebuild --clean` removes native edits | Turn it into an Expo config plugin |
| Cloud copy is one blob under about 1 MiB | Very long history will not fit | Split into chunks |
| Auto-fill for investments has no history yet | Only expense categories get suggestions today | Record investment payments per month |
| Currency with different decimals (for example JPY) | Stored amounts are whole minor units | Normalise on switch |
| Privacy policy, grievance contact and deletion web page | Needed before the Play Store listing | Publish before launch |
| Monetisation | None decided | Decide after the MVP result |

## Privacy and compliance additions

- **Roles:** the publisher is the data controller (GDPR) or data fiduciary (DPDP). Google Firebase is the processor.
- **Lawful basis:** account and encrypted backup rely on contract; notifications rely on consent.
- **Age:** 18+ only, enforced on the first screen.
- **Play Data Safety:** declare email and user ID (account management) and financial info (app functionality, encrypted on device) as **collected**, **not shared**. Play also requires a web page where people can ask for deletion.
- **Deletion:** the in-app button removes the cloud copy, the sign-in account, the phone database and the saved keys. Uninstalling alone does not remove cloud data.
- **Breach:** notify the regulator within 72 hours (GDPR) and affected people without delay (DPDP).
- **Contact:** publish a privacy contact and grievance officer. *Replace these placeholders before launch.*

[← Back to README](../README.md)
