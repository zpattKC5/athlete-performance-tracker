# Sprint 1 technical architecture

The MVP uses a **layered architecture** and the **Repository pattern**:

```text
React views (presentation and form feedback)
    ↓
Application actions (register, unlock, edit profile, log workout)
    ↓
Validation + workout calculations (pure business logic)
    ↓
EncryptedVaultRepository (data access abstraction)
    ↓
Web Crypto API (PBKDF2 → AES-GCM) + browser localStorage
```

- **UI:** React components own temporary form state and display errors.
- **Business logic:** `src/core/validation.js` validates inputs; `src/core/workouts.js` computes session summaries without side effects.
- **Repository pattern:** `src/data/vaultRepository.js` hides persistence and encryption details behind `createAccount`, `unlockAccount`, and `save`.
- **Storage boundary:** This is intentionally **local-first**: no external database or authentication API is deployed. Passwords are not transmitted to a server. Each browser stores an encrypted vault; profiles and workouts do not sync between devices. Browser storage and client-side crypto do not provide the same guarantees as managed server-side authentication.
- **Security decision:** A password-derived AES-GCM key protects each local vault. The password is never stored; the key exists in memory only until logout/reload. A fresh random IV is generated for each save. The data can be lost if browser storage is cleared, and forgotten passwords cannot be reset in this MVP.
- **Planned Sprint 2:** Server-side authenticated accounts, centralized persistence, dashboards and goals.

## Key user journeys

1. Register → validate credentials → generate salt → encrypt initial vault → store on this device.
2. Sign in → derive key → decrypt saved vault → display athlete profile/workouts.
3. Save profile → validate → update in-memory state → encrypt/store vault.
4. Log session → validate → create ID/date → encrypt/store → display totals.

## Testing and delivery

Native Node test runner validates failure and success paths in the core modules and crypto/repository. GitHub Actions runs tests and a Vite production build on pushes and pull requests. Vercel automatically deploys the `main` branch after connection.
