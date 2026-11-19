# PropertyDesk Web App (pms-ui)

> **A product by [WeTalkingTechLabs](https://wetalkingtechlabs.com)**

The Next.js frontend for PropertyDesk, a multi-tenant property management SaaS. One app serves three audiences:

- **Staff portal:** property managers and their teams. Properties, units, leases, payments, service requests, inspections, reports, users.
- **Tenant portal:** lease, payments, service requests, guest passes, profile.
- **Vendor portal:** assigned jobs, invoices, payouts, team members.

---

## Table of Contents

- [How the Frontend and API Fit Together](#how-the-frontend-and-api-fit-together)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [Project Layout](#project-layout)
- [Conventions](#conventions)
- [Testing](#testing)
- [Deployment](#deployment)
- [Git Hooks & Dependency Security](#git-hooks--dependency-security)

---

## How the Frontend and API Fit Together

PropertyDesk is two repos:

| Repo                   | What it is                           | Local URL                      | Hosted on |
| ---------------------- | ------------------------------------ | ------------------------------ | --------- |
| **pms-ui** (this repo) | Next.js web app                      | `http://localhost:3000`        | Vercel    |
| **pms-api**            | Express REST API + background worker | `http://localhost:5001/api/v1` | Railway   |

- All data comes from pms-api. **The app does nothing useful without it running**; set it up first (see pms-api's README).
- Requests go to `NEXT_PUBLIC_API_BASE_URL` through the axios wrapper in `src/configs/axios.ts`.
- Auth is HttpOnly cookies set by the API: login, token refresh on 401 and logout are handled for you. Both apps must run on `localhost` (or the same LAN IP) for cookies to work, and the API's `FRONTEND_URL` must include this app's origin.
- Tenant isolation: every route and API call carries the client id `cuid`, e.g. `/properties/[cuid]` → `/api/v1/properties/:cuid/...`.
- Live updates (notifications, payment and lease changes) arrive over Server-Sent Events from the API.
- In production, `vercel.json` proxies `/api/*` to the Railway API.

---

## Tech Stack

| Area         | Technology                                                      |
| ------------ | --------------------------------------------------------------- |
| Framework    | Next.js 15 (App Router), React 19, TypeScript (strict)          |
| UI           | Ant Design 5, SCSS (`src/sass`), Boxicons                       |
| Server state | TanStack React Query                                            |
| Client state | Zustand                                                         |
| Forms        | Mantine Form + Zod 4 (`zod4Resolver`)                           |
| HTTP         | axios (wrapped in `src/configs/axios.ts`)                       |
| i18n         | next-intl (en, fr, en-nig)                                      |
| Errors       | Sentry                                                          |
| Tests        | Jest + Testing Library + axios-mock-adapter; Playwright for E2E |

---

## Quick Start

### Prerequisites

- **Node.js 22** and npm
- **pms-api running locally** on port 5001, with MongoDB and Redis (see pms-api's README)

### First run

```bash
npm install            # also installs the git hooks
cp .env.example .env   # the defaults point at a local pms-api
npm run dev            # http://localhost:3000 (Turbopack, hot reload)
```

Open **http://localhost:3000/register** and create an account. pms-api's worker sends the activation email (to your Mailtrap inbox locally); follow its link, then log in. You land on `/dashboard/<your cuid>`.

To try the tenant or vendor portals, invite a user from **Users → Add users** and accept the invite from its email.

### Testing on a phone on the same Wi-Fi

```bash
npm run start:lan        # production build served on your LAN IP (macOS, en0)
npm run start:lan:https  # same over HTTPS, needed for service workers, push and passkeys
```

Add `http(s)://<your-LAN-IP>:3000` to pms-api's `FRONTEND_URL` as well.

### Common problems

| Symptom                                | Fix                                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Every request fails / "Network Error"  | pms-api isn't running, or `NEXT_PUBLIC_API_BASE_URL` is wrong                                   |
| CORS errors in the console             | Add this app's origin to pms-api's `FRONTEND_URL`                                               |
| Logged in, then immediately logged out | The two apps are on different hosts (e.g. `127.0.0.1` vs `localhost`), so the cookie isn't sent |
| A changed `.env` value has no effect   | `NEXT_PUBLIC_*` values are read at start-up; restart `npm run dev`                              |

---

## Environment Variables

All of them are listed and commented in [`.env.example`](./.env.example).

| Variable                                                     | Required | Purpose                                                |
| ------------------------------------------------------------ | -------- | ------------------------------------------------------ |
| `NEXT_PUBLIC_API_BASE_URL`                                   | yes      | pms-api base URL (`http://localhost:5001` locally)     |
| `NEXT_PUBLIC_CLIENT_BASE_URL`                                | yes      | This app's own URL, used in links                      |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`                            | no       | Address autocomplete and maps                          |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`                               | no       | Web push (must match pms-api)                          |
| `NEXT_PUBLIC_ENABLE_ERROR_LOGGING`, `NEXT_PUBLIC_SENTRY_DSN` | no       | Sentry error reporting                                 |
| `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN`          | no       | Source-map upload during `next build` (CI/Vercel only) |

`NEXT_PUBLIC_*` values end up in the browser bundle. Never put secrets in them.

---

## Scripts

| Command                                   | What it does                                                  |
| ----------------------------------------- | ------------------------------------------------------------- |
| `npm run dev`                             | Dev server with Turbopack on :3000                            |
| `npm run build` / `npm start`             | Production build / serve it                                   |
| `npm test`                                | Unit and component tests (Jest); no API needed                |
| `npm run test:watch`                      | Jest in watch mode                                            |
| `npm run test:e2e`                        | Playwright E2E (starts the dev server; needs pms-api running) |
| `npm run typewatch`                       | Type-check in watch mode                                      |
| `npm run lint` / `npm run lint:fix`       | ESLint                                                        |
| `npm run format` / `npm run format:check` | Prettier                                                      |
| `npm run fix`                             | `lint:fix` + `format`                                         |

---

## Project Layout

```
src/
├── app/
│   ├── (auth)/                 # login, register, activation, password reset, invites
│   └── (protectedRoutes)/      # everything behind login
│       ├── properties/[cuid]/  # each feature: page.tsx + view/ + hooks/ + components/
│       ├── leases/[cuid]/
│       ├── payments/[cuid]/
│       ├── service_requests/[cuid]/
│       ├── (tenantPortal)/tenants/[cuid]/[uid]/
│       └── (vendorPortal)/vendors/[cuid]/[uid]/
├── components/     # shared UI (FormElements, Table, Banner, Compliance, …)
├── hooks/          # app-wide hooks only (permissions, current user, …)
├── services/       # one API client class per domain (propertyService, leaseService, …)
├── interfaces/     # TypeScript types
├── validations/    # Zod schemas
├── store/          # Zustand stores (auth, notifications, …)
├── utils/          # helpers, constants and query keys, currency and date formatting
├── i18n/messages/  # en.json, fr.json, en-nig.json
├── sass/           # SCSS: abstract/ (variables, mixins), components/, pages/
└── tests/          # Jest tests, mirroring src/
e2e/                # Playwright tests (see e2e/README.md)
```

Hooks used by one feature live in that feature's folder, not in `src/hooks/`.

---

## Conventions

The ones that trip people up most:

- **API calls go through services and React Query.** Components use `useQuery` / `useMutation`; they never call a service or axios directly. Query keys live in `src/utils/constants.ts`.
- **Errors are shown as toasts** with `openNotification()`. In `onError`, use `error?.response?.data?.message || error?.message || "fallback"`.
- **Mutations to idempotent API routes must pass a `formId`** in the axios config (e.g. `verify-property-${pid}`), or the API rejects them.
- **Money is in cents** between the API and the app; use `src/utils/currencyMapper.ts` (`dollarsToCents`, `formatCurrency`). **Dates:** use `src/utils/dateFormatter.ts` so calendar days don't shift across time zones.
- **No hard-coded colours.** SCSS colours come from `src/sass/abstract/_variables.scss` through `themeColor()` / `hslaGen()`, so dark mode and white-label brands work.
- **All user-facing text goes through next-intl**: add keys to both `en.json` and `fr.json`.
- **Imports** use the path aliases (`@components`, `@hooks`, `@services`, `@utils`, …), sorted by line length (ESLint fixes the order).
- **Strict TypeScript.** Avoid `any` (except `onError` handlers).

---

## Testing

```bash
npm test                     # all Jest tests
npm test -- -t "lease form"  # tests whose name matches
npm run test:e2e             # Playwright; see e2e/README.md for login setup and baselines
```

Jest tests mock the API with `axios-mock-adapter`, so they run without pms-api. See [`src/tests/README.md`](./src/tests/README.md) and [`e2e/README.md`](./e2e/README.md).

---

## Deployment

- **Vercel** builds and deploys every push: `main` goes to production, other branches get preview URLs.
- **Vercel skips lint and the type check during the build** (`next.config.ts`) to stay within its memory limit, so CI is what catches those errors.
- **CI** (`.github/workflows/ci.yml`) runs on every PR to `main`: lint, format check, type check, unit tests and a build. Merge only when it's green.

---

## Git Hooks & Dependency Security

Husky hooks run on every commit and push (installed by `npm install`):

- **pre-commit:** ESLint + Prettier check.
- **pre-push:** blocks pushes to `main` → security audit → type check → unit tests → production build.

The security audit (`.husky/audit-prod.js`) blocks a push when a production dependency has a high or critical advisory. Advisories with no fix and no exploit path can be allowed for a limited time in `.audit-allowlist.json`. Dependencies are pinned to exact versions (`.npmrc`: `save-exact`, `min-release-age=3d`), and CI installs with `npm ci`.

Details, what to do when the audit blocks you, and the current allowlist: [`.husky/README.md`](./.husky/README.md). pms-api uses the same setup.

---

**PropertyDesk**, built by [WeTalkingTechLabs](https://wetalkingtechlabs.com) · Last updated: 2026-11-19
