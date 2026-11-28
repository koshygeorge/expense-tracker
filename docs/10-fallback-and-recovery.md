[← Back to README](../README.md)

# 10. Fallback & Recovery

Your data can be brought back on a new phone using one of two "keys":

| | Key | How it works |
|---|---|---|
| 1️⃣ Main | **Google Block Store** | Android saves your app key securely and restores it automatically when you set up a new phone from backup |
| 2️⃣ Spare | **12-word Recovery Code** | The words you wrote down at setup |

## New phone: what happens
```mermaid
flowchart TD
    N["New phone"] --> G["Sign in with same Google account"]
    G --> B{"Key restored by<br/>Block Store?"}
    B -- "Yes (most cases)" --> PIN["Set your PIN"]
    B -- No --> R["Type 12-word Recovery Code"]
    R --> PIN
    PIN --> D["Scrambled copy downloaded & unlocked"]
    D --> OK["✅ Data back"]
    R -. "Code lost too" .-> L["⚠️ Cannot recover<br/>start fresh"]
```

## Step-by-step new phone guide
1. On the new phone, during Android setup, choose **"Restore from backup / Copy from old phone"** and use the same Google account.
2. Make sure the new phone has a **screen lock** (PIN, pattern or password).
3. Install MoneyPulse from the Play Store.
4. Tap **Sign in with Google** using the same account.
5. If asked, type your **12-word Recovery Code**.
6. Create a PIN (it can be new).
7. Wait a few seconds while your data downloads. Done ✅

## Forgot your PIN?
Your PIN only unlocks the app; it isn't the key. Tap **Forgot PIN** → sign in with Google again → MoneyPulse unlocks with the Block Store key (or asks for your Recovery Code) → set a new PIN.

```mermaid
flowchart LR
    F["Forgot PIN"] --> G["Google sign-in"]
    G --> K{"Block Store key<br/>available?"}
    K -- Yes --> N["Set new PIN"]
    K -- No --> R["Enter Recovery Code"] --> N
```

## What if both are lost?
If Block Store can't restore the key **and** the Recovery Code is lost, **your data cannot be recovered**. That's the price of nobody else, including us, being able to read it. You can start fresh with the same Google account.

---

## For the technical reader
- The data key (DK, 256-bit) encrypts cloud records. Stored in Block Store with `shouldBackupToCloud = true` (end-to-end encrypted by Google, gated by the device screen lock).
- Recovery Code: BIP39 mnemonic (128-bit entropy) → PBKDF2/HKDF → KEK, which wraps DK; the wrapped DK is stored in Firestore. The mnemonic itself is never stored.
- Restore: fetch wrapped DK + ciphertext → unwrap → decrypt → rebuild SQLCipher DB with a new device-local Keystore-wrapped key.
- "Forgot PIN" requires a fresh Google re-auth so that someone with the unlocked phone can't simply reset the PIN.

[← Back to README](../README.md)
