# Sprint 3 architecture and design patterns

## 1. Repository pattern — `src/data/vaultRepository.js`
The encrypted repository encapsulates read/write access to the account data and Web Crypto mechanics. UI views call `register`, `login`, `save` and `deleteAccount`, without direct knowledge of localStorage. This isolates persistence, allows injected test storage, and makes future server-backed persistence easier to substitute. Passwords are used to derive encryption keys; the raw password is not stored.

## 2. Strategy pattern — `src/core/progress.js`
`METRIC_STRATEGIES` maps goal metrics (`sessions`, `minutes`, `intensity`) to independent aggregation functions. `metricValue` selects the appropriate strategy and rejects unknown metrics. This prevents branching throughout the UI, makes calculations testable, and allows new metric strategies to be added without rewriting goal components.

## Separation of concerns
- Presentation: `src/App.jsx` and `src/components/Advanced.jsx`.
- Business validation/calculation: `src/core/*.js` (pure functions).
- Persistence and security: `src/data/vaultRepository.js`.
- Static health signal: `public/health.json`.

## Data model
Encrypted vault contains `{username, profile, sessions[], goals[], measurements[]}`. Existing Sprint 1 accounts remain readable because new collections default to empty arrays in the UI. Identifiers are generated in the browser with `crypto.randomUUID()`. All data is scoped to a single encrypted vault and never sent to a central server.

## Security and deployment limitations
One account per browser profile, no cross-device sync, no credential recovery, no managed user identity, no server authorization and no central audit trail. Deletion removes only the local browser vault. CSV output guards against spreadsheet formula injection. The static health signal indicates asset availability, not runtime health. GitHub Actions now deploys through the Vercel REST API after main-branch quality checks and verifies READY status and the public static health signal. Native Vercel Git integration is not required. Run #15 verified this pipeline. Browser E2E and enforced PR merge protection remain separate verification tasks.

## Enhancement priorities
Server-side authentication and hosted database with per-user row access, secure key management/recovery, cross-device sync, Stronger CI environment approval and branch protection, browser E2E tests, error tracking and uptime alerting.
