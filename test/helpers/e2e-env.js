'use strict';

/**
 * e2e-env.js — the Chromium flags every end-to-end suite needs.
 *
 * WHY THIS FILE EXISTS
 * The app window is not focused while a suite drives it, and Chromium
 * throttles timers in an unfocused or occluded window: a 1000ms timer can
 * take 1.2s or much more, and under load (several Electron instances in a
 * row) a chain of ten timed segments overruns the assertion's budget.
 *
 * The symptom is a suite that passes alone and fails in a full run — a
 * flaky gate, which is worse than no gate at all. The project memory
 * records the same trap: "background window timer throttling made a 250ms
 * interval take 1–1.2s; it was fixed by polling instead of sleeping".
 *
 * These switches turn the throttling off. They apply to the TEST run
 * only — the shipped app is untouched.
 *
 * USAGE
 * Require it at the very top of an e2e script, BEFORE `require('../main.js')`:
 * the switches have to be in place before the app becomes ready.
 */

const { app } = require('electron');

// The opening clip is eight seconds of video in front of every suite. Tests
// skip it (splash.js reads this through preload) and the one assertion that
// cares about it re-plays it on demand.
process.env.BAI_SKIP_SPLASH = '1';
// Legacy suites exercise the classic shell. The world suite tests automatic startup.
process.env.BAI_CLASSIC_START = '1';

// Timers in a background/occluded window must not be throttled: a suite
// that waits for a timer-driven UI would otherwise wait longer the busier
// the machine is, which is exactly backwards for a test.
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

// Chromium's occlusion detection on Windows can mark a window as hidden
// even when it is on screen; that would throttle the timers all the same.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

module.exports = { app };
