# Testing — BAIStudy

How this project is tested, how to run each layer, how to add a test, and —
just as importantly — **what is not covered**.

BAIStudy is a Windows desktop app with no build step: the renderer is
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
| **Storage contract** (`test/storage-contract.js`) | the storage contract exercised against the real `main.js` and `store.js` with the electron module stubbed | `npm run test:contract` | Named executable assertions; current source reports 173 passing, 0 failing, 0 pending when run on this branch. Re-run for a fresh result. |
| **ADR scenarios** (`test/unit/store-adr.test.js`) | the ADR-001 scenarios that belong to the renderer: the migration chain, the shape rules, the protected states, the browser path | `npm run test:unit` | Named after their ADR number (`T20`, `T22`, `T29`, `T30`, `T34`–`T38`) so a gap traces back to the specification. |
| **i18n parity** (`test/unit/i18n-parity.test.js`) | the English and Chinese dictionaries | `npm run test:unit` | The two key sets must be identical and no value may be empty; the counts are printed on every run. |
| **The gates themselves** (`test/unit/guard-visual-rules.test.js`, `test/unit/isolation-contract.test.js`) | the visual-rules gate and the isolation contract | `npm run test:unit` | A gate that cannot fail is not a gate: both are exercised against fixtures that must be rejected. |

### The end-to-end suites

`node test/run-suite.js --list-json` 输出完整常规清单；下表是常用 npm 快捷入口，不是 CI 白名单。MySQL 套件需外部实例及凭据，只能用 `npm run test:db` 手动运行，不进常规矩阵。

| Script | Suite | What it proves |
|---|---|---|
| `npm run test:ui` | visual smoke | views render and console errors are collected; use the current run output for the view count |
| `npm run test:modules` | kernel / nav / hub / lobby / profile / pet / micro / companion | registry and navigation behavior, current Hub cards, micro session, companion plan, language switch; compare exact IDs with `window.Luma.list()` because the historical expected-ID list may lag |
| `npm run test:micro-targets` | targeted micro learning | exact-card sessions, bounded pools and round review |
| `npm run test:programs` | programs state domain and related modules | bootcamp, challenge, credential, project, skill, flipped, blended, competency, scenario, and media-related flows |
| `npm run test:media` | real audio player | per-card progress, checkpoints, resume and storage |
| `npm run test:learning-plan` | learning-plan compatibility | historic plan state and current schedule behavior |
| `npm run test:home-study` | home-to-study entry | due-card and new-card navigation |
| `npm run test:journal-save` | journal durability | write result and close-window flush |
| `npm run test:lang-switch` | language switching | dictation and media session state survives relabel |
| `npm run test:course-import` | imported course checkpoints | question ownership and checkpoint trigger positions |
| `npm run test:studio` | personalisation | theme, wallpaper, accent, density, the five new learning modes |
| `npm run test:modes` | the five learning modes | the newer study surfaces |
| `npm run test:game` | the word garden | 18 levels, the golden score band `[1070, 1100]`, the counters |
| `node test/run-suite.js --only signal-compare` | Signal Maze baseline comparison | a kept baseline is a snapshot, a changed build differs with a shaped marker, an input change drops it, and comparing writes no progress |
| `npm run test:storage` | save safety | a save survives a restart; a damaged file is kept and restored from backup; v1→v2 migration; idempotence; a failed write is reported |
| `npm run test:banner` | the storage warning banner | the banner appears for a damaged save, outlives the toast, cannot be dismissed by accident, carries an SVG (no emoji), and is translated |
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
npm run test:e2e      # 顺序运行全部常规套件；--list-json 可查看当前清单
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
and compares the whole tree afterwards. `test/lib/isolation.js` walks both
profile **directories recursively** — not two filenames:

- `%APPDATA%\Electron\` — where `electron test/<file>.js` lands when
  nothing redirects userData. Nothing legitimate writes here (the
  packaged app uses `%APPDATA%\BAIStudy`), so **every byte and mtime**
  in this tree is compared.
- `%APPDATA%\BAIStudy\` — the real user's save and Chromium profile.
  User-data files (`luma-data*`, i.e. the live save, the backup ring,
  damage archives and pre-restore snapshots) are hashed with sha256 and
  compared byte for byte. Every other path — including `Cache`,
  `GPUCache`, `Code Cache`, `Local Storage`, `Session Storage`,
  `blob_storage`, `Network` — is compared **structurally**: the path
  appearing or disappearing is a failure, content churn is not.

Every directory and file is recorded with existence, kind, size and
mtime; `*.tmp` (atomic-write scratch) and `Singleton*` (Chromium's
single-instance lock/cookie/socket) are excluded, and symlinks are never
followed. A profile root that does not exist is recorded too, so a whole
profile appearing out of nowhere is a change.

This matters for `smoke.js` in particular: it uses IPC stubs and never
writes a save at all, so a guard that watched only `luma-data.json` could
not see it. It is now isolated as well (`app.setPath('userData', ...)`
before any window is created), and the Chromium cache tree it would build
in the shared profile is inside the guard's field of view. The static
isolation contract skips `smoke.js` because it builds its own window
instead of loading `main.js`; the **runtime** directory-level guard is
what closes that hole.

#### Failure forms this gate must catch

A green gate only proves the forms it asserts. These are the forms the
shared-profile guard enumerates, each with a comparison behind it:

| # | Failure form | Caught by |
|---|---|---|
| 1 | A whole shared profile directory is created by a stray run | root entry recorded as `exists:false` → `exists:true` |
| 2 | A Chromium subtree (`Cache` / `GPUCache` / `Local Storage`) appears | recursive walk records every directory |
| 3 | Any new file or directory appears anywhere in either profile | key present only in the after-snapshot |
| 4 | Any existing file or directory disappears | key present only in the before-snapshot |
| 5 | A user-data file is overwritten / truncated / deleted | sha256 + size + mtime, byte-level watch |
| 6 | Any file in `%APPDATA%\Electron` is rewritten (`Preferences`, `Local State`, a cache blob) | that whole profile is byte-level watched |

If a suite fails, `describe()` prints the path, the watch level, and the
before/after sha256, mtime, size and kind — the failure form is
identifiable from the log, not just "something changed". The same check
runs in CI, so a regression cannot reach the main branch.

Each suite also asserts the redirect from the inside, e.g. in
`e2e-focus.js`:

```js
check('store path is redirected into the throw-away profile',
  storePath === expectedPath, `got=${storePath}`);
```

---

## 4. Adding a test

### First: enumerate the failure forms, then write one assertion per form

This is the discipline the P0 hardening round kept re-learning the hard
way. **"The test group is green" ≠ "the invariant holds"** — a green group
only proves that the one form it exercised is fine. Several defects in
this project were exactly that shape: a gate that closed, but only on one
of the ways in, so the implementation could be missing a whole failure
class while the suite stayed green.

Before writing a gate:

1. Write down the invariant in one sentence.
2. Enumerate every distinct **failure form** — the ways that invariant
   can be broken (missing entry, wrong layer, partial write, poisoned
   archive, unavailable escape hatch, an unisolated suite, ...).
3. Give **each** form its own assertion with its own name. Do not fold
   three forms into one `if`.
4. Check reachability: an earlier guard can mask the path to a later one.
   Drive the state into the failed condition first (healthy → damage →
   act), then assert.
5. Ask "if I delete the implementation of form N, does exactly one
   assertion go red?" If none does, that form has no gate.

Examples already in this repo: A14 enumerates three archive-failure forms
(write fails, path is a directory, archive is partial/stale); the visual
rules gate has negative fixtures proving it rejects new emoji, escaped
emoji and near-miss allowlist strings; the shared-profile guard in §3
enumerates six forms in a table. A new gate should arrive with the same
table, not with a single happy-path assertion.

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

4. 常规套件只在 `test/run-suite.js` 的 `SUITES` 中登记一次。用 `node test/run-suite.js --list-json` 查看 CI 将展开的清单，用 `node test/run-suite.js --only <name>` 单独运行；不必改工作流或新增 npm 命令。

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
  a screenshot against a baseline. `smoke.js` has 45 `run(...)` calls (and
  a `--only ui` run prints 45 `shot:` lines) and collects console errors;
  it asserts nothing about pixels. If a screenshot count is quoted
  anywhere, count the `run(...)` calls — do not infer it from the highest
  label, which is `36-contrast` while the total is 45. A real
  visual-regression gate needs a committed baseline and a pixel-diff, and
  the baseline has to be captured on the same Windows build, because font
  rendering differs per machine.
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
- **安装向导。** Windows 门禁构建 NSIS 并对 `release/win-unpacked/BAIStudy.exe` 执行冒烟；这不等于验证交互式安装、升级或卸载。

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

### The A12 check is a static one — and that is a real hole

`fsync` cannot be observed from JavaScript: when the write returns, the bytes
are in the OS cache either way. The contract check therefore **reads
main.js** and asserts that the write path calls `fsync` before it renames.
That proves the call is there; it does not prove the disk honoured it, and
no test in this project can.

The behavioural half — the bytes that come back are complete — is covered
by the write checks. The durability half is not covered at all.

**When it is covered properly:** by a test that cuts the power, which
cannot be done in a CI runner. Until then this is a static guarantee with
a known hole in it, and it is registered here rather than left implicit.

### The shared-profile guard tolerates Chromium cache churn

The guard in §3 watches both profile trees recursively, but it does **not**
compare the bytes of non-user-data files under `%APPDATA%\BAIStudy`. The
user may have the real app open while the e2e suites run; its Chromium
legitimately rewrites `Cache` / `GPUCache` blobs and their mtimes on its
own. Hashing those would make the guard red on every run and, worse,
would teach everybody to ignore it — a gate that cries wolf is not a gate.

What is still a failure there: any path appearing or disappearing, and
any byte change in a `luma-data*` file. What is tolerated: size/mtime
churn of an existing Chromium-owned file whose path is unchanged.
`%APPDATA%\Electron` has no legitimate writer at all, so nothing is
tolerated there.

**When it is covered properly:** never on a machine where the user's app
is running. On a CI runner the user profile is fresh, so a stricter
policy is possible; this project deliberately keeps one policy for both
environments so local and CI results mean the same thing.

### The boot notice is in English — and it is the shell's bug, not the store's

The load-time toast is always English, because of the ORDER:

```
app.js:540   await window.Store.load();                     ← the store notifies from inside
app.js:544   window.I18N.setLang(window.Store.data.settings.lang || 'en');
app.js:551   renderSaveBanner();                            ← the banner, after the language
```

The store cannot do better: **the user's language is inside the very file
`load()` is reading**. It is not known until the load has finished, so
any message the store resolves during the load is resolved in the default
language. The store is not at fault.

**The shell is**: it renders a toast — which disappears after 2.4 seconds —
for a notice the user must not miss. The banner right below it is already
correct (it is rendered after `setLang`) and it is persistent, so the toast
is both mistranslated AND redundant.

**The rule, so the two sides do not each fix half of it:** a notice raised
during `store:load` must be rendered **after** the language is set. The
store keeps exposing the state (that is what lets the banner re-render);
the shell stops showing a toast for load-time notices. Owner: the shell.

### The fixed sleeps that are still fixed

The suites now share one diagnostic `waitFor` (`helpers/wait.js`) and the
four suites that already polled use it — the local copies were byte
identical, so the extraction was mechanical. The remaining fixed sleeps
still wait a guessed number of milliseconds; they are short and follow an
action that has already been awaited, so they are not the flake source.
The waits that depend on app state poll.

**When it is covered properly:** the next round converts the rest, one
suite at a time, starting with the longest sleeps.

### The A14 failure is injected, not staged

`A14` (a write must be refused when the damaged file cannot be archived)
cannot be staged with the filesystem: a full disk or a read-only directory
is hard to produce, and on Windows a directory cannot be made read-only in
a way that blocks writes. The contract therefore gives `main.js` a scoped
`fs` double that makes exactly one operation fail — the archive write —
and nothing else. The assertion is about the code's reaction, not about the
host's permissions.

### The lint / format gates

- `npm run lint` (ESLint) is green and **is** part of the CI gate.
- `npm run format:check` (Prettier) currently reports **57** files as
  unformatted, including files that predate this work. It is therefore
  **not** wired into the CI gate — a gate that is red on the day it is
  added blocks every pull request without protecting anything. Formatting
  the tree is a separate, reviewable change.
  **The number is current as of 2026-11-07** and can be re-measured with
  `npx prettier --list-different . | wc -l`. It moves on its own as files
  are added (lint-staged formats newly added files only, so it drifts down
  slowly), so treat it as a live figure, not a constant. An earlier QA
  count of 66 was taken before `.prettierignore` settled; both figures are
  point-in-time, and the command above is the source of truth.
  **Turning it into a gate** takes, in order: (1) P0 closed; (2) one
  dedicated formatting-only commit that changes no behaviour; (3) from
  that commit on, every added or modified file must pass `format:check`;
  (4) `format:check` becomes a blocking CI step. Until step 2 lands,
  formatting is **advisory, not enforced** — and the count above is the
  visible, auditable form of that debt.
- `npm run test:contract` (the ADR-001 storage contract) is green and
  **blocks** the build. It reports acceptance lines for work that is not
  implemented yet as `PENDING` — loudly, in the output and in the summary —
  rather than skipping them silently; only a real `FAIL` fails the build.

---

## 6. The CI gate

`.github/workflows/ci.yml`, on `windows-latest`:

| Job | What it runs | Why |
|---|---|---|
| `unit` | `npm ci` → visual rules guard → `npm run lint` → `npm run test:unit` | fast, no Electron, fails in seconds |
| `discover` | `node test/run-suite.js --list-json` | 将本次检出的常规套件名导出为 JSON；不安装依赖，不启动 Electron |
| `e2e` | `fromJSON` 展开 `discover` 的输出，每个名称交给 `--only` | 每套独占一台 Windows VM；`fail-fast: false` 让其余套件继续跑，但失败仍会使工作流失败 |
| `package-windows` | `npm run fetch:ffmpeg` → `npm run dist -- --publish never` → `node test/packaged-smoke.js` | 构建但不发布；冒烟脚本无需参数，默认检查 `release/win-unpacked/BAIStudy.exe` |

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

## 7. ADR-001 scenario coverage (T1–T44)

ADR-001 `docs/decisions/ADR-001-storage-versioned-migration.md` carries a
scenario list (T1–T44). Every scenario is mapped here to the suite that
asserts it, so nothing can quietly go unasserted.

| ADR | Scenario | Asserted in | Status |
|---|---|---|---|
| T1 | file missing → `missing` | contract, e2e-storage | ok |
| T2 | JSON array root → `corrupt` | contract | ok |
| T3 | `null` / `42` / `"abc"` root → `corrupt` | contract | ok |
| T4 | truncated JSON → `corrupt`, `invalid JSON` | contract | ok |
| T5 | empty file → `corrupt` | contract | ok |
| T6 | over 64 MiB → refused **without parsing** | contract | ok |
| T7 | corrupt primary + good `.bak1` → `recovered` | contract, e2e-storage | ok |
| T8 | corrupt primary + corrupt `.bak1` → fall through to `.bak2` | contract (§T8) | ok |
| T9 | corrupt primary + all backups corrupt → `corrupt`, archived | e2e-storage | ok |
| T10 | the **same** corrupt file loaded twice → one archive | contract (§T10 idempotent) | ok |
| T11 | a good write leaves the pre-write state in `.bak1` | contract | ok |
| T12 | four writes → the ring rotates, four distinct generations, the newest committed state among them | contract | ok |
| T13 | a failed write → primary unchanged, ring not destroyed | contract, e2e-storage | ok |
| T14 | payload is not an object / is an array / is null | contract, e2e-storage | ok |
| T15 | payload without an integer `version` | contract, e2e-storage | ok |
| T16 | payload carrying `__proto__` | contract, e2e-storage | ok |
| T17 | payload over 64 MiB | contract, e2e-storage | ok |
| T18 | `store:restore` with a path outside userData → refused | contract (§T18) | ok |
| T19 | `store:restore` with a valid backup → primary = backup, old primary archived | contract, e2e-storage | ok |
| T20 | the migration chain has no gap and ends at the current version | **store-adr.test.js** | ok |
| T21 | a version-less save is v1 and is migrated | **store-adr.test.js**, e2e-storage | ok |
| T22 | `version: "1"` / `null` → v1, **not** corrupt | **store-adr.test.js** | ok |
| T23 | `version: 999` → `future`, never written back | contract, e2e-storage, store-adr | ok |
| T24 | the migration is idempotent | e2e-storage | ok |
| T25 | a migration that would shrink the decks is refused | contract (§7g) | ok |
| T26 | migrate then write back → disk is v2, `.bak1` still holds v1 | contract (§T26) | ok |
| T27 | per-item normalisation of the slices | e2e-storage | ok |
| T28 | `programs.version` is deleted and never comes back | contract (§7g) | ok |
| T29 | the migration does not touch `data.game.version` | **store-adr.test.js** | ok |
| T30 | `decks` of the wrong type → `corrupt`, never seed-overwritten | contract, e2e-storage, **store-adr.test.js** | ok |
| T31 | a failed write → `saveState='error'`, a readable error, a toast | contract, e2e-storage, e2e-banner | ok |
| T32 | the banner does not disappear on its own (wait ≥ 3 s) | **e2e-banner** | ok |
| T33 | the banner goes away once the state is healthy again | e2e-banner, contract | ok |
| T34 | `save()` resolves true / false | **store-adr.test.js** | ok |
| T35 | ten saves in the corrupt state → primary byte-identical | contract, **store-adr.test.js** | ok |
| T36 | a recovered save can be written again | **store-adr.test.js** | ok |
| T37 | `reset()` lifts the block, writes the seed, state back to `ok` | **store-adr.test.js** | ok |
| T38 | the browser (localStorage) path migrates and judges the shape | **store-adr.test.js** | ok |
| T39 | the storage messages exist in both `en` and `zh` | contract, **i18n-parity.test.js** | ok |
| T40 | the banner icon is an SVG, no emoji in the page | **e2e-banner**, guard-visual-rules.js | ok |
| T41 | the existing e2e suites do not regress | the CI e2e matrix | ok |
| T42–T44 | the manual acceptance run (break the real file, restore, exclusive lock) | a human, with the checklist in the ADR | **manual** |

### The open items — closed

**T25 and T28 are closed.** The migration guard and the `programs.version`
deletion both landed, and the contract gate asserts them.

**The `store:reset` bridge is closed too.** ADR-001 T37 asks for a `reset()`
that works in the protected state: lift the block, archive the damage, write
the seed. The main process has the handler — `store:reset` writes with
`force`, so it may replace a damaged primary — the renderer prefers it
(`Store.reset()` calls `bridge.reset(data)` when the bridge has one), and
the preload bridge now exposes it:

```js
reset: (data) => ipcRenderer.invoke('store:reset', data),
```

While it was missing, the renderer fell back to an ordinary save, the main
process refused it with `WRITE_BLOCKED` (correctly: the damaged bytes must
not be replaced by an ordinary save), and the reset failed — the user was
left staring at the "your save is damaged" banner with no way out of it.
The contract gate now asserts both halves: the bridge exists, and a reset
in the corrupt state really does put the store back to `ok` and write the
seed over the damaged primary.

### The T12 semantics, settled

ADR-001 T12 said `three` numbered slots and `no .bak4`; the contract wanted
four generations including the newest committed state. The implementation
settled it: **`BACKUP_COUNT = 4`**, and the rotation puts the newest
committed state into `.bak1` (the mirror of the live file), the state from
before this commit into `.bak2`, and two older generations into
`.bak3` / `.bak4`. Recovery walks the slots newest-first, so the last
action survives a damaged primary — which was the point of the argument.

The ADR text was updated to match. The contract assertions were not touched.

## 8. Where the test code lives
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
