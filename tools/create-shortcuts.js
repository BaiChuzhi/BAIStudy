'use strict';

/**
 * create-shortcuts.js — creates real Windows .lnk shortcuts (Desktop + Start Menu)
 * for the app, with the app icon.
 * Uses Electron's shell.writeShortcutLink(), which needs no COM / registry access.
 * Run: npx electron tools/create-shortcuts.js
 *
 * ---------------------------------------------------------------------------
 * WHY THIS NO LONGER POINTS AT "Start BAIStudy.bat"
 * ---------------------------------------------------------------------------
 * A .lnk whose target is a batch file always goes through cmd.exe, so the user
 * saw a black console window flash on every launch (and it stayed open if the
 * app crashed). This script now resolves the target in priority order:
 *
 *   1. release/win-unpacked/BAIStudy.exe  — the packaged build
 *   2. node_modules/electron/dist/electron.exe — the dev runtime
 *   3. Start BAIStudy.bat                 — last-resort fallback
 *
 * Both electron.exe and the packaged exe are GUI-subsystem executables, so no
 * console window is created at all.
 */

const { app, shell } = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs');

const appRoot = path.resolve(__dirname, '..');
const icon = path.join(appRoot, 'assets', 'img', 'icon.ico');

/**
 * Resolve what the shortcut should launch.
 * @returns {{target: string, args: string, kind: string}}
 */
function resolveTarget() {
  const packaged = path.join(appRoot, 'release', 'win-unpacked', 'BAIStudy.exe');
  if (fs.existsSync(packaged)) {
    return { target: packaged, args: '', kind: 'packaged' };
  }

  const runtime = path.join(appRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
  if (fs.existsSync(runtime)) {
    // electron.exe is the GUI runtime; the app directory is passed as an
    // argument exactly like `electron .` would.
    return { target: runtime, args: `"${appRoot}"`, kind: 'dev' };
  }

  return { target: path.join(appRoot, 'Start BAIStudy.bat'), args: '', kind: 'fallback' };
}

app.whenReady().then(() => {
  if (process.platform !== 'win32') {
    console.log('Windows only.');
    app.quit();
    return;
  }

  const { target, args, kind } = resolveTarget();
  if (!fs.existsSync(target)) {
    console.error('launcher missing:', target);
    app.exit(1);
    return;
  }

  const details = {
    target,
    args,
    cwd: appRoot,
    description: 'BAIStudy - simple learning, happy learning',
    icon,
    iconIndex: 0,
  };

  const targets = [path.join(os.homedir(), 'Desktop', 'BAIStudy.lnk')];
  try {
    targets.push(path.join(app.getPath('programs'), 'BAIStudy.lnk'));
  } catch (err) {
    if (process.env.APPDATA) {
      targets.push(
        path.join(
          process.env.APPDATA,
          'Microsoft',
          'Windows',
          'Start Menu',
          'Programs',
          'BAIStudy.lnk',
        ),
      );
    }
  }

  for (const file of targets) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const ok = shell.writeShortcutLink(file, 'create', details);
      console.log(ok ? 'created:' : 'failed:', file, '(' + kind + ')');
    } catch (err) {
      console.error('error:', file, err && err.message);
    }
  }
  app.quit();
});
