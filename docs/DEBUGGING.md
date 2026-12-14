# Debugging, verification and monitoring — Sprint 3

## Scope and caveats
Stride is a browser-local React application. Browser data is encrypted locally. No production server, sign-in API, centralized logs, or external database is included in the MVP. Do not mistake the public static health asset for an application-runtime or user-data availability check.

## First checks

1. Visit the production URL and confirm the registration UI displays without an error.
2. Fetch `/health.json` (returns a static JSON status and service name). HTTP 200 verifies that the static asset is served, **not** that client-side crypto or storage works.
3. Open the browser developer tools → Console and Network. Check for uncaught errors and failed JS/CSS bundle requests.
4. Inspect deployment state and build logs in Vercel → Project → Deployments.
5. Inspect CI status in GitHub → Actions → Sprint 3 Quality.

## How to reproduce a defect

Record (a) the page/section, (b) exact steps and inputs, (c) expected vs. actual result, (d) browser, (e) the deployed commit SHA, and (f) sanitized console errors (never passwords, encrypted vault content or personal data). Write a failing test for the smallest reproducible core operation before fixing.

## Common failures

| Symptom | Likely cause | Correction |
| --- | --- | --- |
| Registration rejected | Invalid email / short password | Use a valid email and 12+ character password |
| Cannot sign in | Wrong browser profile or password | Use the original browser and credentials; no reset is available |
| Save fails | Browser storage disabled, full, or corrupted | Enable site storage; use browser developer tools to inspect quota errors |
| Report shows no data | Empty or reversed date range | Clear filters; check saved session dates |
| Goal progress seems unexpected | Metric strategy aggregates all sessions | Confirm metric and target; sessions/minutes/intensity are all-time in Sprint 3 |
| Health JSON works but UI is blank | JS compilation or browser runtime failure | Review Vercel build logs and browser console |
| GitHub checks fail | Failed test or Vite build | Run `npm install && npm test && npm run build`, fix and push a new PR |
| New GitHub commits do not deploy | Vercel API authorization, build or health-check failure | Inspect the deployment job; verify the `VERCEL_TOKEN` secret and project/team scope without exposing the token |

## Automated QA

- Unit tests: `tests/core.test.js`, `tests/progress.test.js`, `tests/vault.test.js`.
- Integration tests: `tests/integration.test.js` exercises registration, encrypted persistence, profile, sessions, goals, measurements, report generation, bad login and local deletion.
- Failure paths include invalid dates, malformed metrics, missing account information, bad credentials and empty reports.
- CI: runs tests, syntax checks and Vite production build on push/PR.
- Deployment: GitHub Actions calls the Vercel REST API on main after quality checks pass, waits for READY, and validates the public health JSON. [Run #15](https://github.com/zpattKC5/athlete-performance-tracker/actions/runs/49221694194) passed all deployment steps. The CLI settings lookup was bypassed because it failed despite successful API authorization.

## Monitoring

Vercel build/deployment status, app availability via HTTPS and a static `/health.json` asset are available. No external uptime alerting, real-user monitoring or server-side exception collector is configured. These are future production-hardening tasks.

## Basic acceptance test checklist

- [ ] Register with a valid email and long password; reject invalid email / short password.
- [ ] Sign out, sign in again; incorrect password is rejected.
- [ ] Edit athlete profile including preferred units, reload and unlock.
- [ ] Create a training session; invalid duration and future date are rejected.
- [ ] Filter workout history by date/activity; clear filters.
- [ ] Set and complete a goal; confirm progress changes after adding a workout.
- [ ] Record a measurement and verify chronological history.
- [ ] Download date-range CSV; empty range reports an error.
- [ ] Export personal JSON; deletion requires typed phrase and browser confirmation.
- [ ] Verify desktop/mobile layouts and browser console.
- [ ] Verify CI check and Vercel production deployment point to the same main commit.
