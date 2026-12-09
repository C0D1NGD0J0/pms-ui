# E2E Visual Regression Tests

Playwright-based visual regression suite that catches unintended UI changes
across the 10 main app pages.

---

## Directory Structure

```
e2e/
├── global-setup.ts          # One-time auth: logs in, writes .auth/session.json
├── fixtures.ts              # Custom 'page' fixture: injects sessionStorage before tests
├── .auth/
│   └── session.json         # Saved auth state (cookies + sessionStorage). Git-ignored.
├── regression/
│   └── baseline.spec.ts     # Visual regression tests (one per page)
│       └── baseline.spec.ts-snapshots/
│           ├── dashboard-chromium-darwin.png
│           ├── profile-chromium-darwin.png
│           └── ...          # One PNG baseline per page (10 total)
└── results/                 # Playwright failure artifacts (screenshots, traces)
```

---

## Commands

| Command                   | What it does                                                     |
| ------------------------- | ---------------------------------------------------------------- |
| `npm run test:e2e`        | Run all tests against current snapshots. Fails if pixels differ. |
| `npm run test:e2e:update` | Re-generate baseline PNGs from the current rendered state.       |
| `npm run test:e2e:report` | Open the HTML report in a browser to inspect diffs.              |

---

## Typical Testing Flow

### 1. Normal check (no visual changes intended)

```bash
npm run test:e2e
```

All 10 tests should be green. If any fail, open the report:

```bash
npm run test:e2e:report
```

The HTML report shows a side-by-side diff of expected vs actual with highlighted
pixel regions. Use this to confirm whether the diff is a real regression or
a false positive (see Masks section below).

---

### 2. After intentional visual changes (CSS refactor, UI updates)

```bash
# 1. Make your SCSS/component changes
# 2. Verify the app looks correct in the browser at localhost:3000
# 3. Run tests to see which pages are affected
npm run test:e2e

# 4. Open report and MANUALLY inspect each failure screenshot
npm run test:e2e:report

# 5. Only if the new screenshots look correct, update the baselines
npm run test:e2e:update

# 6. Re-run to confirm all tests pass against new baselines
npm run test:e2e
```

> **Never run `test:e2e:update` blindly.** Always inspect the report first.
> Updating overwrites the baselines permanently — an unreviewed update is
> the same as turning the safety net off.

---

### 3. Auth session is stale (login redirects, tests fail on first page)

The `setup` project runs `global-setup.ts` which logs in and saves
`.auth/session.json`. If that session expires or the credentials change:

```bash
# Delete the stale session and re-run — setup will re-authenticate
rm e2e/.auth/session.json
npm run test:e2e
```

---

## How Auth Works

### Why not standard `storageState`?

Playwright's `storageState` captures cookies but **silently drops sessionStorage**
in Next.js App Router (the `origins` array comes back empty).

This app stores Zustand auth state in `sessionStorage` under the key
`auth-storage`. Without it, Zustand reads `client: null` on load and the
router redirects every test to `/login`.

### The fix: manual session build + `addInitScript`

`global-setup.ts` reads `sessionStorage` directly from the browser via
`page.evaluate()` and writes the JSON file manually in the format Playwright
expects — cookies + sessionStorage + localStorage all together.

`fixtures.ts` then injects that sessionStorage back on every page load using
`page.addInitScript()`, which runs **before any page JavaScript executes**.
This guarantees Zustand sees the auth state during its initialisation, not after.

All spec files import `{ test, expect }` from `../fixtures` instead of
`@playwright/test` — that single import gives every test the auth injection
automatically, with no `beforeEach` boilerplate.

### Login account

`global-setup.ts` logs in with `E2E_USER_EMAIL` / `E2E_USER_PASSWORD`. Locally
they fall back to the dev account (`wayne@example.com` / `Password`); in CI they
are required.

`E2E_TENANT_EMAIL` / `E2E_VENDOR_EMAIL` (same password) add tenant and vendor
sessions. The `tenant` and `vendor` Playwright projects run `qa/13-tenant-portal`,
`qa/14-vendor-portal` and `flows/tenant-flows` with them; without the variables
those specs skip.

`flows/` holds the critical-path tests that change data: add a unit, create a
property (Google Places is stubbed), create a lease and check its dates, record a
manual payment, approve proof of payment, staff edit approval, and the tenant
seeing and paying a charge. Receipt uploads go to S3 inside the request, so the
tenant's proof submission stubs only that response.

The specs use hard-coded ids from `qa/helpers.ts` (client `MMQHHVX09JJT`, the
admin, staff and vendor uids), so the account must have exactly those ids.

---

## Nightly CI

The nightly `e2e` job (`.github/workflows/nightly.yml`) needs no deployed API:

1. Starts MongoDB and Redis as service containers.
2. Checks out `pms-api` (`main`, or the `api_ref` input on a manual run).
3. Runs `npm run seed:e2e` there, which creates the client, admin, staff, vendor,
   two tenants, a property with units, an active lease, rent charges (open, awaiting
   review, paid) and a service request, using the ids above.
4. Starts the API on `http://localhost:5001` with `NODE_ENV=development` and
   placeholder keys, then runs Playwright against it.

`e2e/regression/` (screenshot baselines) is skipped in CI: the baselines are
macOS-only and depend on the local dev data. On failure the job uploads the
Playwright report and the API log.

### Run it locally

Uses a separate `pms_e2e` database and Redis db 9, so your dev data is untouched
(the seed refuses any database whose name doesn't contain `e2e`).

1. In **pms-api**, stop your dev API, then seed and start it on the E2E database:

   ```bash
   export DEV_DB_URL=mongodb://localhost:27017/pms_e2e REDIS_URL=redis://localhost:6379/9 JWT_EXPIREIN=2h
   npm run seed:e2e && redis-cli -n 9 flushdb
   npm run dev:api
   ```

2. In **pms-ui**, with `npm run dev` running on port 3000 (Playwright reuses it):

   ```bash
   E2E_USER_EMAIL=wayne@example.com E2E_USER_PASSWORD=Password \
   E2E_TENANT_EMAIL=e2e.tenant@example.com E2E_VENDOR_EMAIL=e2e.vendor@example.com \
   QA_TENANT_UID=E2ETENANT001 QA_VENDOR_PORTAL_UID=GNTM8EMXMA2Z \
   npx playwright test e2e/qa e2e/flows
   ```

   Open the report with `npm run test:e2e:report`.

The flows change data, so re-run step 1's seed and flush before each full run.
The first run in dev mode is slow while Next compiles each page; a production
build (`npm run build && npm start`) is closer to what CI does.

---

## Masks — Hiding Dynamic Content

Some page regions change on every run (time-of-day text, conditionally rendered
badges). Playwright's `mask` option overlays a solid rectangle over a CSS
selector during snapshot comparison, so those regions are completely ignored.

Masks are declared per-page in the `PAGES` array in `baseline.spec.ts`:

```typescript
{
  name: "dashboard",
  url: "/dashboard",
  masks: [
    // Greeting changes: "Good morning, Wayne!" vs "Good afternoon, Wayne!"
    // The date subtitle below also changes daily.
    // Both live inside .page-header__title.
    ".page-header__title",
  ],
},
{
  name: "profile",
  url: `/profile/${userUId}`,
  masks: [
    // Role/status badges render conditionally based on user state.
    // This causes the page height to vary by 1-3px between runs,
    // which would otherwise fail the pixel comparison.
    ".profile-header__badges",
  ],
},
```

### When to add a new mask

Add a mask when the HTML report shows a diff in a region that:

- Contains time, dates, or live counts
- Conditionally renders based on server state (badges, banners, alerts)
- Depends on data that changes between test runs

Do **not** mask regions that should be visually stable — that defeats the
purpose of the regression test.

---

## Pixel Tolerance

```typescript
maxDiffPixels: 50;
```

Up to 50 individual pixels may differ before a test fails. This absorbs
sub-pixel antialiasing variance from font rendering without hiding real changes.
For most layout or color regressions, the diff will be thousands of pixels.

---

## Adding a New Page

1. Add an entry to `PAGES` in `baseline.spec.ts`:
   ```typescript
   { name: "my-page", url: "/my-page" },
   ```
2. Add `masks` if the page has dynamic content:
   ```typescript
   { name: "my-page", url: "/my-page", masks: [".live-count"] },
   ```
3. Generate the initial baseline:
   ```bash
   npm run test:e2e:update
   ```
4. Confirm the new PNG looks correct in `e2e/regression/baseline.spec.ts-snapshots/`.

---

## Rate Limiting (API)

The `pms-api` applies rate limiting to most routes. In **production** it enforces
30 requests per 5-minute window. In **development** (`NODE_ENV !== 'production'`),
rate limiting is skipped entirely — this prevents Playwright from hitting the
limit when navigating 10 pages in rapid succession.

If you see HTTP 429 responses in the report, confirm the API is running with
`NODE_ENV=development`.
