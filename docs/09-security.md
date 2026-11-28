[← Back to README](../README.md)

# 9. Security

## In plain words: the "safe box"
Your money data lives in a **locked safe box on your phone**. The key is kept on your phone. The copy in your Google account is **scrambled before it leaves your phone**, so Google and MoneyPulse cannot read it.

> No app can promise perfect safety. If someone gets your unlocked phone and knows your PIN, they can open the app. That is why we ask for a PIN, lock after 2 minutes and block screenshots.

```mermaid
flowchart LR
    D["Your data"] --> K["🔐 Locked on your phone"]
    K --> P["📱 Phone (main copy)"]
    K --> C["☁️ Cloud (scrambled copy)"]
    C -. "unreadable to" .-> X["Google, us, attackers"]
```

**What protects you every day:**
- 🔢 PIN or 👆 fingerprint to open the app
- ⏱️ The app locks itself after **2 minutes** of no use
- 📵 **Screenshots blocked** on money screens
- 🔕 Notifications **never show amounts or names**
- 📵 Your copy of the app folder is **not** included in Android's normal phone backup
- 🚫 **No ads, no tracking analytics**

---

## For the technical reader

| Control | Implementation |
|---|---|
| Local DB | **SQLCipher AES-256** via `op-sqlite` |
| Data key | Random 256-bit key held in Android Keystore-backed storage (`expo-secure-store`) and copied to Google Block Store. A 12-word phrase derives a separate key that **wraps** the data key for phrase-only recovery. StrongBox is **not** guaranteed (planned: native wrapper) |
| PIN | **PBKDF2-SHA256, 210,000 iterations**, 16-byte random salt, constant-time compare; used **only to unlock** (it is not the encryption key); lockout after 5 failed tries is **persisted** and escalates up to 1 hour. **Limitation:** the PIN is an app-level gate, so the data key is not cryptographically bound to it (planned hardening: require device authentication for key use) |
| Biometrics | `expo-local-authentication` (BIOMETRIC_STRONG), with the PIN as fallback |
| Auto-lock | Locks after 2 minutes of foreground inactivity (touch timer) or when returning from the background after more than 2 minutes |
| Screen capture | `FLAG_SECURE` on all screens; recents thumbnail blurred |
| Root | **Not implemented in the MVP.** Planned: Play Integrity API check with a warning |
| Notifications | Generic text only; notification channel uses private lock-screen visibility |
| Transport | TLS 1.2+ (Firebase SDK) |
| Cloud | **Client-side AES-256-GCM** (random 96-bit nonce) over one encrypted blob (`users/{uid}/vault/latest`) plus the wrapped data key, uploaded before it reaches Firestore. Rules restrict access to `request.auth.uid == userId` and validate fields. Limit: Firestore documents are capped at about 1 MiB, so chunking is planned |
| Telemetry | None. No analytics or ad SDKs |
| Target | **OWASP MASVS L2** (+ `eslint-plugin-security`, `npm audit`, TypeScript strict) |

### Threat table
| Threat | Mitigation |
|---|---|
| Lost/stolen phone | PIN/biometric, encrypted DB, auto-lock, Keystore key |
| Shoulder surfing / lock-screen peeking | Generic notifications, FLAG_SECURE |
| Malware reading app files | SQLCipher; key never stored in plain text |
| Cloud breach / insider at provider | Client-side AES-GCM; server holds ciphertext only |
| Account takeover (Google) | Attacker gets ciphertext only; still needs the key (Block Store requires device screen lock) or the recovery code |
| PIN brute force | PBKDF2 210k, back-off, PIN is not the key |
| Rooted device | Not detected in the MVP (planned). Keys are Keystore-backed, but a rooted phone is outside our protection |
| Network interception | TLS; data is also encrypted end-to-end |
| Supply-chain packages | Pinned versions, audit, minimal dependencies |

[← Back to README](../README.md)
