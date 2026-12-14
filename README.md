# Stride — Athlete Performance & Training Tracker

**Sprint 1 MVP · Athlete Performance & Training Tracker**

**Live app:** https://athlete-performance-tracker-omega.vercel.app  
**Source code:** https://github.com/zpattKC5/athlete-performance-tracker  
**Jira:** https://5icertified15.atlassian.net/jira/software/projects/KAN/boards/2

Stride helps athletes capture their daily training and monitor their consistency. Sprint 1 focuses on a simple, functioning training journal rather than advanced sports analytics.

## Features

- **KAN-4 — Local account registration / sign-in:** Register using a valid email address and a password of at least 12 characters. The application encrypts the browser's athlete data using Web Crypto PBKDF2 key derivation and AES-GCM.
- **KAN-5 — Athlete profile:** Add or edit a display name, primary sport, experience level, and preferred units (metric or imperial).
- **KAN-6 — Training log:** Record workouts with date, activity, duration, intensity (1–10) and optional notes; see sessions chronologically; remove a session with confirmation.
- **Overview:** Training count, cumulative minutes and average intensity.
- **Validation:** Rejects invalid email addresses, weak initial passwords, impossible/future dates, zero-duration sessions and out-of-range intensity.
- **Responsive UI:** Dashboard, training history, athlete profile and mobile layout.

## Run locally

Install Node.js 22.12+ and npm, then:

```bash
git clone https://github.com/zpattKC5/athlete-performance-tracker.git
cd athlete-performance-tracker
npm install
npm run dev
```

Open the local URL shown by Vite (typically http://localhost:5173). To test and build:

```bash
npm test
npm run build
npm run preview
```

The test runner is Node's built-in `node:test`. The tests verify domain validation, successful session statistics and error cases, local account creation and unlock failures, and encrypted vault persistence. GitHub Actions runs the test suite and production build on pushes and pull requests.

## First-time usage

1. Open the live app in a modern browser with Web Crypto support.
2. Choose **Create my account** and use a valid email address and 12+ character password.
3. Open **Athlete profile**; enter a display name, sport and level, and save.
4. Select **Training log → New session**; add the date, workout type, duration and intensity, then save.
5. Return to **Overview** to see updated totals. Sign out and sign back in to unlock saved device-local records.

## Architecture

The app implements a **layered architecture** and the **Repository pattern**:

```text
React UI (src/App.jsx)
       |
Business rules (src/core/validation.js, src/core/workouts.js)
       |
Encrypted repository (src/data/vaultRepository.js)
       |
Web Crypto + localStorage on this device
```

The repository abstraction isolates persistence from presentation and business rules; see [architecture decisions](docs/ARCHITECTURE.md). No third-party authentication or external database is used in this Sprint 1 build.

## Professional Git workflow

Development was performed on feature branches and merged through pull requests:

- [PR #1 — Initial architecture and domain logic](../../pull/1)
- [PR #2 — Encrypted local account repository](../../pull/2)
- [PR #3 — Athlete profile and workout logging UI](../../pull/3)

The CI workflow and documentation are also version-controlled. Main is the production source branch.

## Deployment

Built with **React + Vite** and published to Vercel:

https://athlete-performance-tracker-omega.vercel.app

The initial deployment was published through the Vercel API from the repository's current source files. **Continuous automatic deployment from GitHub to Vercel is not configured yet** because the Vercel account needs its separate GitHub login connection. The GitHub Actions workflow independently checks pushes and pull requests.

## Privacy and known limitations

- The app stores **one encrypted account per browser** and does not provide multi-device synchronization.
- This is **local vault access**, not production-grade server-side authentication, and does not include email verification, password reset or account recovery.
- Clearing browser data removes the vault permanently; if the password is forgotten, the data cannot be recovered.
- Avoid storing confidential medical or injury details in the training notes.
- The dashboard summarizes all workouts; advanced graphs, goals, workout search and exports are reserved for future sprints.
- Browser storage may be limited in private/incognito mode.
- Session deletion is permanent after confirmation.

## Troubleshooting

- **App won't start:** Check that Node.js is at least 22.12, then run `npm install` again.
- **Build fails:** Run `npm test` and `npm run build` locally to inspect errors.
- **Can't sign in:** Use the same email address and password on the same browser/device where you registered.
- **Saved workouts disappeared:** Confirm that you are in the same browser profile and have not cleared site data.
- **Unable to save:** Ensure site storage is enabled and sufficient space is available.

## Sprint 2 / 3 roadmap

Sprint 2: Training goals, more detailed performance summaries, filtering, and optional server-side accounts.  
Sprint 3: Expanded test coverage, secure production identity/storage, exports, accessibility review, and automated deployments.

**Coursework:** Software Development Life Cycle — Sprint 1 MVP  
**Developer:** Zion Patterson
