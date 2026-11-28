[← Back to README](../README.md)

# 9. Security

## In plain words: the "safe box"
Your money data lives in a **locked safe box on your phone**. Only your phone holds the key. The copy in Google's cloud is **scrambled before it leaves your phone**, so nobody can read it, not Google and not us.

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
- ⚠️ A warning if your phone is "rooted" (less safe)
- 🚫 **No ads, no tracking analytics**

---

## For the technical reader

| Control | Implementation |
|---|---|
| Local DB | **SQLCipher AES-256** via `op-sqlite` |
| Data key | Random 256-bit key, wrapped by a hardware-backed **Android Keystore** key (StrongBox where available) |
| PIN | **PBKDF2-SHA256, 210,000 iterations**, 16-byte random salt; used **only to unlock** (it is not the encryption key); exponential back-off after failed attempts |
| Biometrics | `expo-local-authentication` (BIOMETRIC_STRONG), with the PIN as fallback |
| Auto-lock | 2 minutes of inactivity or app in background |
| Screen capture | `FLAG_SECURE` on all screens; recents thumbnail blurred |
| Root | Root/emulator detection → warning (not a block) |
| Notifications | Generic text only; `VISIBILITY_PRIVATE` on the lock screen |
| Transport | TLS 1.2+ (Firebase SDK) |
| Cloud | **Client-side AES-256-GCM** (random 96-bit IV per record) before Firestore; Firestore rules restrict access to `request.auth.uid == userId` |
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
| Rooted device | Warning, plus hardware-backed keys |
| Network interception | TLS; data is also encrypted end-to-end |
| Supply-chain packages | Pinned versions, audit, minimal dependencies |

[← Back to README](../README.md)
