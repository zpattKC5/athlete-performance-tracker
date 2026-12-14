# Stride — Athlete Performance & Training Tracker

**Keystone College — SDLC Final Project (Sprints 1–3)**  
**Developer:** Zion Patterson

- **Public source:** https://github.com/zpattKC5/athlete-performance-tracker
- **Production URL:** https://athlete-performance-tracker-omega.vercel.app
- **Jira sprint history:** https://5icertified15.atlassian.net/jira/software/projects/KAN/boards/2
- **CI workflow:** [Sprint 3 Quality](.github/workflows/ci.yml)
- **Detailed architecture:** [Sprint 3 Architecture](docs/ARCHITECTURE_SPRINT3.md)
- **Debugging / monitoring:** [Debugging Guide](docs/DEBUGGING.md)

## About the app
Stride is a responsive, local-first React training tracker for athletes. It supports encrypted browser-local sign-in, workout history, training goals, performance measurements, reporting and personal-data controls. The design emphasizes fast workflows, clear validation, maintainable code, and testability. It is a coursework portfolio MVP, not a server-authenticated multi-user service.

## All delivered features

| Sprint | Jira story | Implementation |
| --- | --- | --- |
| 1 | KAN-4 | Register by valid email + password, sign in, sign out, encrypted local vault |
| 1 | KAN-5 | Editable athlete profile including sport, level, and preferred units |
| 1 | KAN-6 | Training session entry/history, notes, duration and intensity validation |
| 2 | KAN-7 | Create, edit, complete and archive measurable training goals |
| 2 | KAN-8 | Responsive dashboard with all-time/7/30/90-day summary |
| 2 | KAN-9 | Workout history filtering by date range and activity |
| 2 | KAN-13 | Dated performance measurements with chronological history |
| 3 | KAN-10 | Date-range CSV report with spreadsheet formula protection |
| 3 | KAN-11 | View personal data, export JSON, and delete local account with confirmation |
| 3 | KAN-12 | Automated tests and builds on PRs; GitHub Actions deployment on main, production health check, and debugging notes |

## Installation

Requirements: **Node.js >=22.12**, npm, modern browser (Web Crypto), browser storage enabled.

```bash
git clone https://github.com/zpattKC5/athlete-performance-tracker.git
cd athlete-performance-tracker
npm install
npm run dev
```

Open the Vite URL printed in the terminal (usually http://localhost:5173).

```bash
npm test             # business-logic, error-path, repository and integration tests
npm run build        # production Vite bundle
npm run preview      # serve compiled static app locally
```

## User guide

1. Register with an email address and a password containing at least 12 characters. The encrypted account is saved **only in this browser**.
2. Set display name, sport, level and preferred units in **Athlete profile**.
3. Record sessions with activity, date, duration, intensity and notes in **Training log**.
4. Use **Overview** to see aggregate stats for all time or 7, 30 and 90 days.
5. Add training targets in **Training goals**; complete/archive them as needed. Session count, total minutes and average intensity are calculated by metric strategies.
6. Save dated tests (e.g. a sprint time or vertical jump) in **Measurements**.
7. Use **Reports** to filter by date and activity and download the filtered-date CSV (activity text filtering applies to the preview; export uses the date range).
8. Use **Privacy & data** to download a JSON copy or delete the local account. Account deletion permanently erases its browser vault.

## Design patterns (minimum 2)

**1. Repository Pattern** — `src/data/vaultRepository.js` isolates persistence, encryption and account access behind `register`, `login`, `save`, `deleteAccount`, and `hasAccount`. Injection of a storage object makes it independently testable. The UI never handles raw encrypted storage records.

**2. Strategy Pattern** — `src/core/progress.js` implements `METRIC_STRATEGIES` for session count, total training minutes and average intensity. `metricValue` selects a strategy by key. This lets the project add new performance metrics without branching throughout UI code.

Architecture is layered into presentation (`src/App.jsx`, `src/components/Advanced.jsx`), pure core business logic (`src/core/`), and storage (`src/data/`). See [design justification](docs/ARCHITECTURE_SPRINT3.md).

## Tests and CI/CD

- **Unit tests:** Validation, calculations, statistics, goal progress, filtering, measurement ordering, CSV sanitation, and error cases. Files: `tests/core.test.js`, `tests/progress.test.js`, `tests/vault.test.js`.
- **Integration tests:** `tests/integration.test.js` covers the local register → profile → session → goal → measurement → CSV/JSON export → sign-in workflow, plus account deletion and malformed inputs.
- **GitHub Actions:** `.github/workflows/ci.yml` runs Node syntax checks, unit/integration tests, and a production build on pull requests and pushes to `main`.
- **Vercel:** After quality checks pass on a push to `main`, the deployment job uses the Vercel REST API to verify the intended project, publish the tracked application source, poll until the deployment is READY, and check the public `/health.json` endpoint. The workflow uses a privately configured `VERCEL_TOKEN` Actions secret and the project/team identifiers. No native Vercel Git integration is required. Verified by [successful run #15](https://github.com/zpattKC5/athlete-performance-tracker/actions/runs/49221694194). Required PR merge protection is a separate repository setting and has not been verified.
- **Monitoring:** The static `/health.json` file and Vercel deployment/build status give basic availability signals. There is no backend health probe or real-user error monitoring.

## Technical limitations / security

- One local account per browser. No hosted authentication, identity provider, cross-device sync, account recovery or central database.
- The password is not stored; AES-GCM encrypts records using a PBKDF2-derived key (Web Crypto). Encryption protects stored bytes, but device-local auth should not be treated as equivalent to a production server security boundary.
- If browser storage is cleared or the password forgotten, data is unrecoverable.
- Exporting CSV/JSON intentionally writes **unencrypted files** to the user's device; keep them private.
- Goals apply to aggregate lifetime workouts; measuring goal-specific activity windows is future work.
- Static `/health.json` proves asset availability only, not that the React application or account storage works.
- Instructor Jira access must be granted by the project owner separately.

## Troubleshooting and debugging

Review [the full debugging guide](docs/DEBUGGING.md). Common checks:
- **App won't start:** Verify Node >=22.12, then run `npm install`, `npm test`, `npm run build`.
- **Sign-in fails:** Use the browser profile and email/password originally used to register.
- **Wrong stats:** Check the selected summary period and each session's duration/intensity.
- **No CSV:** Make sure dates are ordered and at least one workout falls within the export range.
- **Data missing:** Confirm local browser storage was not cleared and private browsing is off.
- **Deployment stale:** Inspect Vercel Deployments and compare the published commit SHA to main. Review the deploy job for API access, build, readiness or health-check errors; confirm the token is present and scoped to the project team.
- **Failed CI:** Open GitHub Actions job logs, reproduce locally and add a regression test.

## Agile history

Sprint 1: [Epic KAN-1](https://5icertified15.atlassian.net/browse/KAN-1); feature-branch PRs #1–#5.
Sprint 2: [Epic KAN-2](https://5icertified15.atlassian.net/browse/KAN-2).
Sprint 3: [Epic KAN-3](https://5icertified15.atlassian.net/browse/KAN-3).
PRs and Jira comment evidence document incremental development. Run #15 verifies automated production deployment and the static health endpoint. Browser acceptance testing and instructor access should be confirmed separately.

## Final testing checklist

- Run `npm test` and `npm run build` on `main`.
- Confirm the application loads at the production URL and `/health.json` returns HTTP 200.
- Exercise valid and invalid inputs; confirm auth persistence, profile updates, goals, measurements, report export, and local deletion.
- Check small-screen layout and browser developer tools.
- Verify the repository is public and Jira is accessible to the instructor.
