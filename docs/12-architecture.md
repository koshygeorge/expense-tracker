[← Back to README](../README.md)

# 12. Architecture

## The big picture
Almost everything happens **on your phone**. Google services are only used to sign in, keep a scrambled backup and store the backup key.

```mermaid
flowchart TB
    subgraph Phone["📱 Phone"]
        UI["Screens"] --> State["App state"]
        State --> Domain["Rules engine<br/>delta, alerts, lock, auto-fill, bleed"]
        Domain --> DB["Encrypted DB (SQLCipher)"]
        Domain --> Notif["Reminder scheduler"]
        KS["Android Keystore"] --> DB
        Sync["Sync module"] --> DB
    end
    subgraph Google["☁️ Google (free tier)"]
        Auth["Firebase Auth"]
        FS["Firestore<br/>ciphertext only"]
        BS["Block Store"]
    end
    UI --> Auth
    Sync <-->|"AES-256-GCM blobs"| FS
    KS <-->|"data key backup"| BS
```

---

## For the technical reader

### Save an expense
```mermaid
sequenceDiagram
    participant U as User
    participant UI as Screen
    participant D as Domain
    participant DB as SQLCipher DB
    participant N as Scheduler
    U->>UI: Add expense
    UI->>D: validate & compute delta
    D->>DB: write (minor units)
    D->>D: check threshold / lock
    D->>N: schedule alert if needed
    UI-->>U: Money Left updated
```

### Sync to cloud
```mermaid
sequenceDiagram
    participant DB as SQLCipher DB
    participant S as Sync
    participant FS as Firestore
    DB->>S: changed records
    S->>S: encrypt each with AES-256-GCM (data key)
    S->>FS: upsert ciphertext + IV + version
    FS-->>S: ack
    S->>DB: mark synced
```

### Restore on new phone
```mermaid
sequenceDiagram
    participant U as User
    participant A as App
    participant Auth as Firebase Auth
    participant BS as Block Store
    participant FS as Firestore
    U->>A: Sign in with Google
    A->>Auth: authenticate
    A->>BS: get data key
    alt key found
        BS-->>A: data key
    else not found
        U->>A: 12-word code
        A->>FS: fetch wrapped key
        A->>A: unwrap with derived key
    end
    A->>FS: download ciphertext
    A->>A: decrypt → new local DB
    A-->>U: data restored
```

### Module map
| Folder | Responsibility |
|---|---|
| `src/domain` | Pure TypeScript rules, 100% unit-tested |
| `src/security` | Keystore, PIN, biometrics, hardening, crypto |
| `src/db` | Schema, migrations, repositories |
| `src/sync` | Firestore and Block Store |
| `src/notifications` | Local notifications |
| `src/state` | Stores |
| `src/theme`, `src/components`, `src/screens` | UI |

Conflict policy: last-writer-wins per record using a version counter (single user, one active device in the MVP).

[← Back to README](../README.md)
