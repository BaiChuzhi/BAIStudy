# Testing — Luma Study

How this project is tested, how to run each layer, how to add a test, and —
just as importantly — **what is not covered**.

Luma Study is a Windows desktop app with no build step: the renderer is
plain `<script>` tags and every domain module is an IIFE that publishes
itself on `window`. The test setup follows from that: there is no
bundler to lean on, so the tests load the source the same way the browser
does.

---

## 1. The test matrix

| Layer | What it covers | How to run | Assertion strength |
|---|---|---|---|
| **Unit** (`test/unit/`) | the pure domain logic: SRS scheduling, quiz weighting/shuffling, ISO week keys, store merging and migration, day keys | `npm run test:unit` | Exact. The clock is injected, so every interval is asserted to the millisecond — no tolerance windows. Distribution claims (the 2:1 weak-card weight) use a seeded LCG and a tight band. |
| **Visual rules** (`test/guard-visual-rules.js`) | the project rules: no emoji as UI icons (P0), no purple→pink gradient (P1), no AI template copy (P1) | `npm run test:guard` | Structural. Every match is reported with file and line; the gate exits 1 on any new violation. |
| **End-to-end** (`test/e2e-*.js`, `test/smoke.js`) | the real app: main process, IPC, the renderer, the focus lock, the wallpaper layers, the save layer | `npm run test:e2e` | Behavioural. Assertions check observable state (a timer value, a computed style, a golden score band), never "the element exists". |
| **Visual smoke** (`test/smoke.js`) | every view renders and the console stays clean | `npm run test:ui` | Weak by design — it collects console errors and writes screenshots. It asserts nothing about pixels. See §5. |
| **Storage contract** (`test/storage-contract.js`) | the ADR-001 storage contract, driven against the real `main.js` and the real `store.js` with the electron module stubbed | `npm run test:contract` | Executable contract: every invariant in the ADR is a named assertion. **Currently 64 pass / 4 fail — the gate is in flight, see §6.** |

### The end-to-end suites

| Script | Suite | What it proves |
|---|---|---|
| `npm run test:ui` | visual smoke | 45 views render; zero console errors |
| `npm run test:modules` | kernel / nav / hub / micro / companion | the 24-module registry, 9 nav entries, 27 hub cards, the micro session, the companion plan, the language switch |
| `npm run test:programs` | the nine phase-2 programs | bootcamp, challenge, credential, project, skill, flipped, blended, competency, scenario end to end |
| `npm run test:studio` | personalisation | theme, wallpaper, accent, density, the five new learning modes |
| `npm run test:modes` | the five learning modes | the newer study surfaces |
| `npm run test:game` | the word garden | 18 levels, the golden score band `[1070, 1100]`, the counters |
| `npm run test:storage` | save safety | a save survives a restart; a damaged file is kept and restored from backup; v1→v2 migration; idempotence; a failed write is reported |
| `npm run test:features` | wallpaper / media probe / free duration | the custom wallpaper reaches the shell, lock and welcome layers; the 7-minute duration reaches the main-process timer |
| `npm run test:focus` | the focus lock | kiosk, always-on-top, fullscreen, the countdown, a refused close, the release |

---

## 2. Running the tests

```bash
npm ci                # once
npm test              # the whole gate: guard → unit → e2e
```

Individual layers:

```bash
npm run test:guard    # seconds
npm run test:unit     # ~2 seconds
npm run test:contract # ~2 seconds (ADR-001 storage contract)
npm run test:e2e      # ~6-10 minutes (9 suites, sequential)
npm run test:ui       # one suite
```

Run a subset of the end-to-end suites:

```bash
node test/run-suite.js --only focus
node test/run-suite.js --skip ui
```

### Before you run anything: clear `ELECTRON_RUN_AS_NODE`

On some machines `ELECTRON_RUN_AS_NODE=1` is set in the environment. With
it set, `electron` runs as **plain Node** instead of as the app and the
renderer dies on `ipcMain is undefined`. It is a documented trap in this
project (`.workbuddy/memory/2026-11-06.md`).

```bash
# PowerShell
$env:ELECTRON_RUN_AS_NODE = $null
# cmd / bash
unset ELECTRON_RUN_AS_NODE
```

`node test/run-suite.js` clears it for the child processes automatically,
so the aggregate runner is safe even on a machine where it is set. The
individual `npm run test:*` scripts do not — clear it yourself.

---

## 3. Test isolation (this was a P0)

**Every end-to-end suite must run against a throw-away profile.** A test
that writes into a profile it does not own destroys a real user's save.

The pattern, used by every suite in `test/`:

```js
const path = require('path');
const fs = require('fs');
const os = require('os');
const { app } = require('electron');

// Redirect BEFORE main.js is loaded.
const USER_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-xxx-'));
app.setPath('userData', USER_DATA);

require('../main.js');
```

### Why the order matters

`main.js` takes the single-instance lock **at require time**, and Electron
keys that lock on the userData path. Redirecting afterwards still leaves
every test contending for the shared `%APPDATA%\Electron` profile — two
suites run at the same time, and the second one loses the lock, quits, and
never opens a window.

Redirecting first gives every run its own lock identity, so suites can run
concurrently and none of them can touch a shared profile.

`main.js` resolves the data file lazily (`dataFile()` is a function), so a
redirect before the `ready` event also redirects the data file.

### How it is enforced

`test/run-suite.js` fingerprints the shared profiles before a suite runs
and compares them afterwards:

- `%APPDATA%\Electron\luma-data.json` — where `electron test/<file>.js`
  lands when nothing redirects userData
- `%APPDATA%\Luma Study\luma-data.json` — the real user's save

If either file was created, deleted or modified, the suite **fails**. The
same check runs in CI, so a regression cannot reach the main branch.

Each suite also asserts the redirect from the inside, e.g. in
`e2e-focus.js`:

```js
check('store path is redirected into the throw-away profile',
  storePath === expectedPath, `got=${storePath}`);
```

---

## 4. Adding a test

### A unit test

1. Create `test/unit/<name>.test.js`.
2. Load the domain module through the helper:

   ```js
   const { test } = require('node:test');
   const assert = require('node:assert');
   const { loadDomain, toPlain } = require('./helpers/load-domain.js');

   test('srs.grade: the first "good" schedules the card one day out', () => {
     const card = { ease: 2.5, interval: 0, reps: 0, lapses: 0 };
     loadDomain(['srs.js'], { now: 1700000000000 }).window.SRS.grade(card, 'good');
     assert.strictEqual(card.interval, 1, 'a fresh card should get a one day interval');
   });
   ```

3. Run `npm run test:unit`.

The helper (`test/unit/helpers/load-domain.js`) does three things:

- **Loads the module in its own realm.** The domain files are browser
  IIFEs that publish themselves on `window`; there is no ESM export and no
  build step. `vm.createContext()` gives each test a `window` to publish
  to and keeps the Node global clean.
- **Injects the clock.** The context's own `Date.now` is replaced by a
  stub, so scheduling maths is asserted exactly. Node's `Date` is not
  touched.
- **Stubs the store bridge.** `window.luma.store` (the preload's IPC
  bridge) returns a fixture on load and records every save, so merge and
  migration behaviour can be driven without Electron.

Objects created inside the VM have that realm's prototypes, so
`assert.deepStrictEqual` would fail on a prototype mismatch. Use
`toPlain()` to bring a value back into this realm first.

`test/unit/loader.test.js` tests the loader itself — if it returned the
wrong realm, leaked globals or ignored the clock, every other test would
be green for the wrong reason.

### An end-to-end suite

1. Copy the isolation block from §3 into `test/e2e-<name>.js`.
2. Use the assertion pattern the other suites use:

   ```js
   const results = [];
   function check(name, pass, extra) {
     results.push({ name, pass: Boolean(pass) });
     console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -> ' + extra : ''}`);
   }
   ```

3. End with a summary and a non-zero exit code on failure:

   ```js
   const allPass = results.every((r) => r.pass);
   console.log(`\n--- assertions ---  ${results.filter((r) => r.pass).length} / ${results.length} passed`);
   console.log('RESULT: ' + (allPass ? 'OK' : 'FAILED'));
   app.exit(allPass ? 0 : 1);
   ```

4. Register it in `test/run-suite.js` (`SUITES`) and in `package.json`
   (`test:<name>`), and add it to the CI matrix in
   `.github/workflows/ci.yml`.

**Do not write "the element exists" assertions.** Assert the behaviour:
the value the timer shows, the computed style, the score band, the shape
of the saved data. `e2e-game.js` (golden score band) and `e2e-studio.js`
(computed styles) are the models to follow.

---

## 5. Known boundaries — what is *not* covered

This section is the honest part. The following are **not** verified by the
current suite, and no gate claims otherwise.

### Not verified at all

- **Visual regression.** `test/shots/` is git-ignored and nothing compares
  a screenshot against a baseline. `smoke.js` writes 45 PNGs and collects
  console errors; it asserts nothing about pixels. The README's "29
  screenshots" / "36 screenshots" figures are both wrong — `smoke.js` has
  45 `run(...)` calls. A real visual-regression gate needs a committed
  baseline and a pixel-diff, and the baseline has to be captured on the
  same Windows build, because font rendering differs per machine.
- **Media pause.** The WinRT media probe (`--media`) is opt-in precisely
  because a successful probe pauses the user's real playback. CI never
  passes `--media`, and on a CI runner the probe returns `UNAVAILABLE`
  anyway. The pause path is only proven on a developer's machine.
- **The real focus lock in CI.** `e2e-focus.js` asserts the kiosk and
  always-on-top *flags*, not that the OS honoured them. A CI runner has
  no interactive desktop, so the screen takeover itself cannot be
  verified there — only the state machine can.
- **Blocked-app watchdog** (`taskkill` of the user's chosen apps) — not
  covered; it would kill processes on the test machine.
- **Global shortcut swallowing.** `main.js` registers ~16 system
  shortcuts. They fail silently on a runner with no interactive desktop,
  and the suite asserts only that the lock path still works.
- **File dialogs** (`file:save-png`, `file:save-text`) — they open a real
  OS dialog, so they are not driven by the suite.
- **Accessibility.** No axe scan, no keyboard-only walkthrough, no
  contrast assertions. Nothing in the suite would catch a contrast
  regression.
- **Performance.** No load-time budget, no `Lighthouse` run, no
  concurrency test. The 50 req/s k6 script in the general QA guidance
  does not apply — this is a desktop app with no server.
- **Packaging.** `npm run dist` is never exercised by the gate; only the
  unpackaged app is.

### Covered only partially

- **The renderer.** The suites drive the real DOM through
  `webContents.executeJavaScript`, but there is no browser-level
  automation (no Playwright/Selenium), so there is no per-element
  selector and no automatic waiting — the suites poll with `waitFor`.
- **Timer-driven UI.** Electron throttles timers in an unfocused window,
  so the suites poll instead of sleeping for a fixed time. That makes
  them slower but not flaky.
- **Timezones.** The unit tests build their timestamps from local-time
  constructors, so they are timezone-independent. The end-to-end suites
  are not: they run in the runner's timezone (UTC on GitHub Actions,
  Asia/Shanghai locally). A test that asserts a local wall-clock value
  would pass on one machine and fail on the other.
- **The save layer.** `e2e-storage.js` covers restart, damage, backup,
  migration and idempotence. It does not cover a power cut mid-write, a
  full disk, or two instances writing at once.

### The lint / format gates

- `npm run lint` (ESLint) is green and **is** part of the CI gate.
- `npm run format:check` (Prettier) currently reports 66 files as
  unformatted, including files that predate this work. It is therefore
  **not** wired into the CI gate — a gate that is red on the day it is
  added blocks every pull request without protecting anything. Formatting
  the tree is a separate, reviewable change.
- `npm run test:contract` (the ADR-001 storage contract) currently fails
  4 of its 68 assertions: the `store:backups` and `store:restore` preload
  bridges do not exist yet, and the shell does not render a persistent
  banner for storage problems. The implementation is still in flight, so
  the CI step runs with `continue-on-error: true` and is labelled as such.
  **It must be flipped to a blocking step the moment the contract lands.**
  A gate that is declared but never enforced is not a gate.

---

## 6. The CI gate

`.github/workflows/ci.yml`, on `windows-latest`:

| Job | What it runs | Why |
|---|---|---|
| `unit` | `npm ci` → visual rules guard → `npm run lint` → `npm run test:unit` | fast, no Electron, fails in seconds |
| `e2e` | one job per suite (`ui`, `modules`, `programs`, `studio`, `modes`, `game`, `storage`, `features`, `focus`) | each job gets its own runner VM, so the focus lock can take over the screen without fighting the other suites; `fail-fast: false` keeps one failure from hiding the others |

### Notes on Electron on a Windows runner

- **`ELECTRON_RUN_AS_NODE` is cleared** at the workflow level
  (`env: ELECTRON_RUN_AS_NODE: ''`). If it is set, electron runs as plain
  Node and the renderer dies on `ipcMain is undefined`.
- **Windows, not Linux + xvfb.** The focus lock uses kiosk and
  always-on-top, the media probe drives Windows SMTC through
  PowerShell, and the window chrome is Win11-specific. None of that can
  be verified on a Linux runner with a virtual display.
- **The single-instance lock** is keyed on the userData path. Because every
  suite redirects userData *before* `main.js` is required, each run holds
  its own lock and the suites never contend — not even across CI jobs.
- **No GPU.** The runner has none, so Chromium falls back to software
  rendering. The suites assert DOM state, not pixels, so this does not
  affect them.
- **`npm ci` needs `package-lock.json`.** The workflow fails with a clear
  message if the lockfile is missing.

---

## 7. Where the test code lives

```
test/
  unit/                       node:test suites for the domain layer
    helpers/load-domain.js    the VM loader (realm, clock, store bridge)
    loader.test.js            tests the loader itself
    srs.test.js               the SRS scheduler
    quiz.test.js              weighting, shuffling, round building
    programs.test.js          ISO week keys, day differences, program defaults
    store.test.js             merge defaults, game migration, day keys
  guard-visual-rules.js       the project visual rules (emoji / gradient / copy)
  lib/isolation.js            the shared-profile fingerprint check
  run-suite.js                runs the e2e suites and enforces isolation
  storage-contract.js         the ADR-001 storage contract (plain Node)
  e2e-*.js, smoke.js          the end-to-end suites
  shots/                      screenshots (git-ignored)
```
