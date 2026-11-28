[← Back to README](../README.md)

# 2. Getting Started

Setup takes about 3 minutes.

```mermaid
flowchart TD
    A["Install from Play Store"] --> B["1. Accept privacy terms"]
    B --> C["2. Sign in with Google"]
    C --> D["3. Create 6-digit PIN<br/>+ optional fingerprint"]
    D --> E["4. Write down 12-word Recovery Code"]
    E --> F["5. Pick currency"]
    F --> G["6. Set safety limit"]
    G --> H["🏠 Add your income & payments"]
```

## Step by step
1. **Consent.** A short, plain-language screen explains what's stored and why. You choose whether to allow notifications.
2. **Google sign-in.** One tap with your phone's Google account. No new password to remember.
3. **PIN.** Choose a 6-digit PIN. You can also turn on fingerprint or face unlock.
4. **Recovery Code.** You'll see 12 words **once**. Write them on paper and keep them safe. They're your spare key if you change phones. Don't screenshot them (screenshots are blocked anyway).
5. **Currency.** Pick your currency, for example ₹, $, € or £. You can change it later.
6. **Safety limit.** For example, "Warn me when Money Left drops below 5,000."

> 💡 **Tip:** The app asks you to re-type 3 of the 12 words to make sure you wrote them down correctly.

---

## For the technical reader
- Consent version and timestamp are stored locally; notification permission is requested via the Android 13+ `POST_NOTIFICATIONS` runtime prompt.
- Sign-in uses Android Credential Manager → Firebase Auth (Google provider).
- PIN is hashed with PBKDF2-SHA256 (210k iterations, random salt); see [Security](09-security.md).
- Recovery Code: BIP39 12 words (128-bit entropy) that wrap the data key; see [Recovery](10-fallback-and-recovery.md).
- The data key is also saved to Google Block Store during onboarding.

[← Back to README](../README.md)
