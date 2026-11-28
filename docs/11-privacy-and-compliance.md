[← Back to README](../README.md)

# 11. Privacy & Compliance

## Our promise in plain words
- Your money data is **yours**. We can't read the cloud copy.
- **No ads, no selling data, no tracking analytics.**
- You can **export** or **delete** everything at any time.

## Your rights (Settings → Privacy)
| Right | Tap | Result |
|---|---|---|
| Access / portability | **Export my data** | JSON/CSV file of all entries |
| Correction | Edit any entry | Updated everywhere |
| Erasure | **Delete my account** | Phone + cloud data wiped, Block Store key removed |
| Withdraw consent | Notification settings / Delete | Takes effect immediately |

## Laws we design for
| Law | Region | How we comply |
|---|---|---|
| **GDPR** | EU/UK | Lawful basis = consent + contract; data minimisation; export & erasure; encryption |
| **DPDP Act 2023** | India | Clear notice, consent, grievance contact, erasure on request |
| **CCPA/CPRA** | California | No sale/sharing of data; right to know & delete |
| Others | Global via Play Store | Same baseline everywhere |

## Data retention
- On the phone: until you delete it.
- In the cloud: the scrambled copy is kept while your account is active and deleted within **30 days** of account deletion.
- Accounts inactive for 24 months: deletion after an email notice (planned).

---

## For the technical reader

### Play Console Data Safety (draft answers)
| Question | Answer |
|---|---|
| Data collected | Email/user ID (Google sign-in, for account management); financial info stored **end-to-end encrypted** |
| Shared with third parties | No |
| Encrypted in transit | Yes |
| User can request deletion | Yes (in-app + web form) |
| Ads / analytics | None |

### Firebase free tier (Spark)
Auth plus Firestore with 1 GiB storage and 50k reads/day is enough for the MVP. Firebase acts as a **processor**; accept Google's Data Processing Terms. Choose the Firestore region at project creation (e.g. `asia-south1` or `eur3`).

- Privacy policy URL is required in the Play listing and inside the app.
- Store the consent version in the DB; ask for consent again when the policy changes.

[← Back to README](../README.md)
