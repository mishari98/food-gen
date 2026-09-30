# FoodGenWeb — Playwright E2E Testing

> **Framework:** Playwright
> **Location:** `FoodGenWeb/e2e/`
> **Status:** Suite is **green** — 97 E2E tests across 11 spec files (**97 passed / 0 failed / 0 skipped**) on Chromium against the local Firebase emulator; 485 tests collect across all 5 browser projects. Unit suite: **222 passing**. See [Current Coverage](#current-coverage).
> **Note:** Tests require Firebase connectivity to execute fully. See [Prerequisites](#prerequisites) below.

---

## Table of Contents

1. [Overview](#overview)
2. [Getting Started](#getting-started)
3. [Running Tests](#running-tests)
4. [Project Structure](#project-structure)
5. [Page Object Models](#page-object-models)
6. [Test Specs](#test-specs)
7. [Implementation Roadmap](#implementation-roadmap)
8. [CI Integration](#ci-integration)

---

## Overview

Playwright is used for end-to-end testing of FoodGenWeb. It provides:

| Feature | Benefit |
|---------|---------|
| **Cross-browser** | Chromium, Firefox, WebKit — all tested |
| **Mobile emulation** | Pixel 7, iPhone 14 Pro viewports |
| **Network mocking** | Intercept Firebase API calls |
| **Auto-waiting** | No arbitrary `sleep()` calls |
| **Traces & Videos** | Debug failures with full context |
| **Page Object Model** | Clean, maintainable test code |

### Why Playwright over Cypress?

| Factor | Playwright | Cypress |
|--------|-----------|---------|
| Browser support | Chromium, Firefox, WebKit ✅ | Chromium-only ❌ |
| Vite ecosystem | Shares tooling with Vitest ✅ | Separate ecosystem |
| Multi-tab/window | Supported ✅ | Not supported ❌ |
| Firebase compatibility | API route interception ✅ | Single-origin restriction |
| Mobile emulation | Built-in device presets ✅ | Limited |

---

## Getting Started

### Prerequisites

- Node.js 18+
- `FoodGenWeb/` dependencies installed (`npm install`)
- Dev server running (`npm run dev`)
- **Firebase**: The app uses Firebase Authentication and Firestore. For tests to fully pass:
  - **Option A: Real Firebase** — The app connects to the production Firebase project by default. Tests will make real API calls.
  - **Option B: Firebase Emulator** — Run the Firebase Emulator Suite locally for isolated test data:
    ```bash
    npx firebase emulators:start --only auth,firestore
    ```
  - **Option C: Mock Firebase** — Not yet implemented; would require adding Firebase mocking in `global-setup.ts`

### Installation

Playwright is already installed as a dev dependency:

```bash
cd FoodGenWeb
npm install -D @playwright/test   # Already done
npx playwright install --with-deps chromium firefox webkit  # Already done
```

---

## Running Tests

### Quick Start (Production Firebase)

```bash
# Terminal 1: Start the dev server
cd FoodGenWeb
npm run dev

# Terminal 2: Run E2E tests (uses production Firebase)
cd FoodGenWeb
npm run test:e2e:chromium
```

### Quick Start (Firebase Emulator)

For isolated, repeatable tests without affecting production data:

```bash
# Terminal 1: Start Firebase Emulators (Auth + Firestore)
cd FoodGenWeb
firebase emulators:start --only auth,firestore

# Terminal 2: Start dev server (reads .env with emulator=true)
cd FoodGenWeb
npm run dev

# Terminal 3: Run E2E tests (connects to emulators)
cd FoodGenWeb
npx playwright test --config=e2e/playwright.config.ts --project=chromium
```

**Note:** The `.env` file is already configured with `VITE_USE_FIREBASE_EMULATOR=true`. To use production Firebase, change it to `false` or delete the `.env` file.

### All Commands

| Command | Description |
|---------|-------------|
| `npm run test:e2e` | Run all E2E tests across all 5 browser projects |
| `npm run test:e2e:ui` | Open Playwright UI mode (interactive test runner) |
| `npm run test:e2e:debug` | Run with Playwright debugger (Pause, step through) |
| `npm run test:e2e:chromium` | Run tests in Chromium only |
| `npm run test:e2e:firefox` | Run tests in Firefox only |
| `npm run test:e2e:webkit` | Run tests in WebKit (Safari) only |
| `npm run test:e2e:mobile` | Run on Pixel 7 + iPhone 14 Pro emulators |
| `npm run test:e2e:report` | View the HTML test report |

### Running Specific Tests

```bash
# Run a single test file
npx playwright test --config=e2e/playwright.config.ts e2e/specs/auth/signup.spec.ts

# Run tests matching a pattern
npx playwright test --config=e2e/playwright.config.ts --grep "TC-AUTH-001"

# Run with a specific project
npx playwright test --config=e2e/playwright.config.ts --project=chromium --grep "Generate meals"

# List all tests without running
npx playwright test --config=e2e/playwright.config.ts --list
```

### Viewing Reports

```bash
# After tests run, view the HTML report
npm run test:e2e:report
```

Test artifacts (screenshots, videos, traces) are saved to `e2e/reports/`.

---

## Project Structure

```
FoodGenWeb/e2e/
├── playwright.config.ts          # Configuration: 5 projects, timeouts, reporters
├── global-setup.ts               # Pre-test: verify app reachable, seed data
├── global-teardown.ts            # Post-test: cleanup test data
├── fixtures/
│   └── test-data.ts              # Shared test users, routes, constants
├── pages/                        # Page Object Models (POM)
│   ├── OnboardingPage.ts         # Sign up / Login / Forgot Password
│   ├── DashboardPage.ts          # Create/Join household, invites
│   ├── DayPage.ts                # Generate meals, meal cards, date nav
│   ├── WeekPage.ts               # Week plan, day rows, expand/collapse
│   ├── HistoryPage.ts            # History cards, week navigation
│   ├── SettingsPage.ts           # Household info, sign out
│   ├── AddMealPage.ts            # Form fields, ingredients, steps
│   └── HouseholdManagementPage.ts# Members, invites, requests
├── specs/                        # Test spec files (feature-organized)
│   ├── auth/
│   │   ├── signup.spec.ts
│   │   ├── login.spec.ts
│   │   └── forgot-password.spec.ts
│   ├── dashboard/
│   │   ├── create-household.spec.ts
│   │   └── join-household.spec.ts
│   └── meal-planning/
│       ├── day-page.spec.ts
│       ├── week-page.spec.ts
│       └── history-page.spec.ts
└── reports/                      # Artifacts (gitignored)
    └── html/
```

---

## Page Object Models

Each major page has a corresponding Page Object Model class that encapsulates:

- **Locators**: `get` accessors for UI elements
- **Actions**: Methods that perform interactions (click, fill, select)
- **Assertions**: `expect*` methods for common verifications

### Example: OnboardingPage

```typescript
// Get a locator
const nameInput = onboarding.nameInput;

// Perform an action
await onboarding.signUp('User', 'user@test.com', 'password123');

// Assert
await onboarding.expectRedirectedToDashboard();
```

### Example: Using Page Objects in a Test

```typescript
test('TC-AUTH-001: Sign up with valid data', async ({ page }) => {
  const onboarding = new OnboardingPage(page);
  await onboarding.goto();
  await onboarding.clickSignUpTab();
  await onboarding.signUp('Test User', 'test@example.com', 'password123');
  await onboarding.expectRedirectedToDashboard();
});
```

---

## Test Specs

Tests are organized by feature and mapped to the [Manual UI Testing Checklist](FOOD_GEN_MANUAL_UI_TESTING.md). Each test case is labeled with its TC-XXX-XXX identifier.

### Current Specs (97 per browser project; 485 collected across 5)

| Spec File | Test Cases | Status | Execution |
|-----------|-----------|--------|-----------|
| `auth/signup.spec.ts` | TC-AUTH-001 to 006 | ✅ Validated (6/6) | 🔥 Requires Firebase |
| `auth/login.spec.ts` | TC-AUTH-007 to 010 | ✅ Validated (4/4) | 🔥 Requires Firebase |
| `auth/forgot-password.spec.ts` | TC-AUTH-011 to 015 | ✅ Validated (4/4) | 🔥 Requires Firebase |
| `dashboard/create-household.spec.ts` | TC-DASH-001 to 006 | ✅ Validated (5/5) | 🔥 Requires Firebase |
| `dashboard/join-household.spec.ts` | TC-DASH-007 to 010, 019 | ✅ Validated (3/3) | 🔥 Requires Firebase |
| `meal-planning/day-page.spec.ts` | TC-DAY-001 to 038 | ✅ Validated (11/11) | 🔥 Requires Firebase |
| `meal-planning/week-page.spec.ts` | TC-WEEK-001 to 022 | ✅ Validated (12/12) | 🔥 Requires Firebase |
| `meal-planning/history-page.spec.ts` | TC-HIST-001 to 018 | ✅ Validated (11/11) | 🔥 Requires Firebase |
| `add-meal.spec.ts` | TC-ADD-001 to 030 | ✅ Validated (24/24) | ✅ Chromium vs Firebase emulator |
| `settings.spec.ts` | TC-SET-001 to 011 | ✅ Validated (7/7) | ✅ Chromium vs Firebase emulator |
| `household-management.spec.ts` | TC-MGMT-001 to 014 | ✅ Validated (10/10) | ✅ Chromium vs Firebase emulator |
| **Total** | **159 documented TC IDs** | **97 automated → 97 pass / 0 skips** | **485 collected = 97 × 5 browsers** |

> 🔥 = Requires Firebase to be connected (see [Prerequisites](#prerequisites))
> ℹ️ The former 3 auth skips (`TC-AUTH-006`, `TC-AUTH-007`, `TC-AUTH-011`) were unskipped by seeding fixed Auth accounts idempotently in `e2e/global-setup.ts` (`SEEDED_AUTH_USERS` in `e2e/fixtures/test-data.ts`) — no `test.skip()` markers remain in the suite.

### Test Naming Convention

Each test is named to match the manual checklist:

```
TC-AUTH-001: Sign up with valid data — redirects to dashboard
TC-DAY-010: Generate meals flow
TC-DASH-004: Create household redirects
```

---

## Implementation Roadmap

### Legend

| Icon | Meaning |
|------|---------|
| ✅ | Done |
| 🚧 | In Progress |
| ⬜ | Not Started |
| 🔥 | Requires Firebase |

### Phase 1 — Setup & Authentication ✅

- [x] Install Playwright + browsers (chromium, firefox, webkit)
- [x] Create `playwright.config.ts` with 5 projects
- [x] Create global setup/teardown
- [x] Create Page Object Models (8 pages)
- [x] Create test fixtures and utilities
- [x] Create auth test specs (signup, login, forgot-password)
- [x] Create dashboard test specs
- [x] Create meal planning test specs (day page)
- [x] Add npm scripts to `package.json`
- [x] Update `.gitignore`
- [x] Verify config with `--list` (485 tests discovered = 97 per browser project × 5)
- [x] Generate documentation

### Phase 2 — Week & History Pages ✅ (Validated — Chromium vs Firebase emulator)

- [x] Week page: empty state, generate week, expand/collapse
- [x] Week page: navigate weeks, regenerate day
- [x] History page: no household state, no plans state
- [x] History page: history cards, week navigation, year boundaries
- [x] History page: view day, regenerate from history
- [x] **Robust-nav + banner-removal fix applied** — shared helpers live in `e2e/fixtures/emulator.ts` (`navigateInApp()` / `removeEmulatorBanner()`); all three meal-planning specs now pass deterministically

### Phase 3 — Add Meal & Settings ✅ (Validated — Chromium vs Firebase emulator)

- [x] Add Meal page: form validation (name, slots, ingredients)
- [x] Add Meal page: add/remove ingredients and steps
- [x] Add Meal page: save meal flow
- [x] Settings page: household info display
- [x] Settings page: sign out flow (confirm/cancel)
- [x] Settings page: manage household navigation

### Phase 4 — Household Management ✅ (Validated — Chromium vs Firebase emulator)

- [x] Manage page: admin access control
- [x] Manage page: member list display
- [x] Manage page: invite member flow
- [x] Manage page: accept/reject join requests
- [x] Manage page: pending requests badge

### Phase 5 — Role-Based Access Control ⬜

- [ ] Admin: can generate meals, manage household
- [ ] Editor: can generate meals, suggest swaps
- [ ] Viewer: read-only, no action buttons
- [ ] Viewer: sees "Ask your household admin" messages

### Phase 6 — Meal Card Interactions ⬜

- [ ] View meal details modal
- [ ] Status cycling (Planned → In Progress → Completed → Skipped)
- [ ] Remove meal (confirm/cancel)
- [ ] Suggest swap flow
- [ ] Accept/reject suggestions
- [ ] Add meal manually from picker

### Phase 7 — Cross-Browser & Mobile ⬜

- [ ] Run full suite on Chromium, Firefox, WebKit
- [ ] Mobile viewport testing (Pixel 7, iPhone 14)
- [ ] Responsive design verification
- [ ] Touch interactions

### Phase 8 — CI Integration ⬜

- [ ] GitHub Actions workflow for E2E
- [ ] Firebase emulator setup for CI
- [ ] Parallel test execution
- [ ] Test artifact storage
- [ ] PR status checks

### Phase 9 — User Journey Flows ⬜

- [ ] Full signup → create household → generate day → view meal
- [ ] Login → join household → generate week → edit status
- [ ] Admin → invite member → member accepts → view plan
- [ ] Viewer role cannot generate meals
- [ ] Suggest meal swap → admin approves → plan updated
- [ ] Add custom meal → appears in meal picker

---

## Troubleshooting: Key Gotchas

The app uses **React Router `HashRouter`** and connects to the **Firebase emulator**, which together cause recurring E2E failures. The fixes below are the standard pattern and are already applied across the whole suite — gotchas 1–3 live in the shared helpers in `e2e/fixtures/emulator.ts`; gotchas 4–7 are infrastructure traps that will bite anyone who touches the config.

### 1. Full-page `page.goto()` after auth races and bounces to `/dashboard`

`page.goto('/#/settings')` (or `/day`, etc.) performs a full document reload. While the reload restores the Firebase auth session, `AuthRoute` momentarily renders `OnboardingPage`, whose `useEffect` redirects to `/dashboard`. Result: the test lands on the dashboard ("You're not part of a household yet") instead of the target page — flaky, not deterministic.

**Fix — navigate in-place (hash change, no reload) to preserve the loaded React context:**

```ts
// After sign-up + household creation, navigate WITHOUT a full reload:
await page.evaluate(() => { window.location.hash = '#/settings'; }); // or '#/day', '#/add-meal', ...
await page.expect().toHaveURL(/#\/settings/); // then assert
```

When a dashboard button already routes in-app (e.g. the admin "⚙️ Manage Household" button uses `navigate('/household/manage')`), prefer clicking it over `goto()`.

Always wait for the household to actually attach before navigating:

```ts
await dashboard.createHousehold('Test Family');
await dashboard.expectWithHouseholdState(); // fails fast if creation failed
```

### 2. The Firebase emulator banner intercepts clicks on modal buttons

The auth emulator injects a fixed, high-z-index `<p class="firebase-emulator-warning">` at the bottom of the viewport. It overlaps buttons near the bottom of modals (e.g. "Create Household" / "Save"), so a `click({ force: true })` ends up hitting the banner and the action silently never fires.

A CSS rule `.firebase-emulator-warning { display: none }` is unreliable when injected via `addInitScript` (which runs before `document.head` exists). Use a MutationObserver that **removes** the element:

```ts
await page.addInitScript(() => {
  const removeBanner = () => {
    document.querySelectorAll('.firebase-emulator-warning').forEach(el => el.remove());
  };
  let started = false;
  const start = () => {
    if (started) return true;
    if (!document || !document.documentElement) return false; // DOM not ready yet
    removeBanner();
    new MutationObserver(() => removeBanner()).observe(
      document.documentElement, { childList: true, subtree: true }
    );
    started = true;
    return true;
  };
  if (!start()) {
    const iv = setInterval(() => { if (start()) clearInterval(iv); }, 20);
  }
});
```

### 3. Prefer real Playwright actions over `page.evaluate` for React-controlled inputs

Setting `input.value` + dispatching synthetic events often does not update React state (controlled components). Use native locator actions whenever possible:

```ts
await page.getByPlaceholder('30').fill('45');                 // prepTime
await page.getByRole('button', { name: /Add Ingredient/ }).click();
await expect(page.locator('label.checkbox-label').filter({ hasText: /Breakfast/ })).toBeVisible();
```

### 4. `webServer` starts Vite in `e2e/` — every route 404s

Playwright launches `webServer.command` with **cwd = the directory containing the config file**, which here is `e2e/`. Vite then serves that folder, which has no `index.html`, so `http://localhost:5173` returns 404 and *every* spec fails at `beforeEach` - not with an assertion error but with a blank page.

**Fix — pin the server to the project root:**

```ts
// e2e/playwright.config.ts
import path from 'path';

webServer: process.env.CI ? undefined : {
  command: 'npx vite --port 5173',
  cwd: path.resolve(__dirname, '..'), // root, where index.html lives
  url: 'http://localhost:5173',
  reuseExistingServer: !process.env.CI,
}
```

### 5. `locator.count()` does not auto-wait

`expect(...).toBeVisible()` retries, but `locator.count()` and `.all()` resolve **immediately**. Asserting `count()` right after navigation samples the DOM before Firestore has streamed the members back, so the count reads `0` and the test fails while the app is fine.

**Fix — wait for the data first, then count:**

```ts
await management.expectMembersVisible(); // explicit wait for async render
expect(await management.memberItems.count()).toBeGreaterThanOrEqual(1);
```

### 6. Vitest collects the Playwright specs (`test.describe is not a function`)

Playwright specs are named `*.spec.ts`, which is inside Vitest default include globs. Running `npm run test:run` then executes Playwright specs in Vitest and explodes. Vitest is therefore scoped to `src/**` via `test.include` / `test.exclude` in `vite.config.ts`. Keep that exclude if you ever rename or move specs.

### 7. Emulators are not started by Playwright, but global setup now waits

`webServer` only manages Vite: the Auth (9099) and Firestore (8080) emulators must already be running (`npx firebase emulators:start`). `e2e/global-setup.ts` now polls both emulator health endpoints (up to 60s), then idempotently seeds fixed Auth accounts plus `referenceMeals` from `src/data/meals.json`, and when that fails it merely logs `Reference-meal seeding failed` and carries on. A cold start therefore surfaces as generate-flow tests that silently produce no meals, not as a clear startup error.

**Fix — start the emulators first and wait for them:**

```bash
npx firebase emulators:start   # wait for "All emulators ready!" before running the suite
```

> Known gap: global setup does not poll the emulator ports, so it cannot wait for them. A readiness poll (or a `webServer` entry per emulator port) would remove the cold-start flakiness that `retries` currently absorbs.

---

## Coverage Gaps — Remaining Manual-Only Test Cases

Scripted audit (`docs/FOOD_GEN_MANUAL_UI_TESTING.md` vs `test('TC-…')` in specs): **254 checklist IDs; 97 automated (97 pass); 157 manual-only**. Every spec TC also exists in the checklist.

| Group | Checklist | Automated | Manual-only |
|-------|-----------|-----------|-------------|
| AUTH | 18 | 14 | 4 (012 invalid-email reset; 016 loading state; 017 error display; 018 logged-in redirect) |
| DASH | 20 | 8 | 12 (005 empty name; 008 invalid code; 009 empty code; 011-015 display; 016-017 invites; 018/020 nav + leave) |
| DAY | 38 | 9 | 29 (suggest-swap/accept/reject flows, search, banners, date-nav edges) |
| WEEK | 22 | 11 | 11 (modal details, regen edge cases, day-detail nav) |
| HIST | 18 | 8 | 10 (plan cards, boundaries, view/regenerate variants) |
| ADD | 30 | 24 | 6 (013/018 last-row guards; 017 remove step; 027/028 auth+error alerts; 030 header save) |
| SET | 11 | 7 | 4 (004 viewer hides manage; 005 pending badge; 009 sign-out cancel; 011 no-household) |
| MGMT | 24 | 10 | 14 (001/002 access control; 009/010 join requests; 015-017 activity log; 018-021 history/regen; 022-024 leave/back) |
| NAV | 16 | 0 | 16 (entire section: nav bar, guards, hash routing) |
| ROLE | 28 | 0 | 28 (entire section: admin/editor/viewer matrix — highest-risk gap) |
| ERR | 12 | 0 | 12 (offline/slow-net/timeout, corrupt data, double-click, compat) |
| UI | 17 | 0 | 17 (responsive/desktop/mobile layout) |

Highest value next: a `role-access.spec.ts` (viewer/editor/admin matrix), then MGMT 009/010 + 015-024, then DASH 016/017 pending invites.

## CI Integration

### GitHub Actions (Planned)

```yaml
# .github/workflows/e2e.yml
name: E2E Tests
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    timeout-minutes: 30
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Install dependencies
        run: npm ci
      - name: Install Playwright
        run: npx playwright install --with-deps chromium firefox webkit
      - name: Build app
        run: npm run build
      - name: Run E2E tests
        run: npm run test:e2e:chromium
      - name: Upload report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: e2e/reports/
```

---

## Adding New Tests

1. **Create a Page Object** (if a new page): `e2e/pages/NewPage.ts`
2. **Add test data** to `e2e/fixtures/test-data.ts`
3. **Create a spec file**: `e2e/specs/feature-name/page-name.spec.ts`
4. **Run the test**: `npm run test:e2e:chromium -- --grep "your test name"`

### Best Practices

- Use `page.locator()` with text/content selectors (resilient to class changes)
- Prefer `getByRole`, `getByText`, `getByPlaceholder` when possible
- Use `data-testid` attributes for critical elements
- Follow the existing `beforeEach` pattern for auth setup
- Name tests with their `TC-XXX-XXX` identifiers
- Keep tests independent — no shared state between tests
- Use `or()` for handling multiple possible selectors