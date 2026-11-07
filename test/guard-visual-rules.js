'use strict';

/**
 * guard-visual-rules.js — enforces the project's visual rules as a CI gate.
 *
 * Zero dependencies, plain Node: this runs before every e2e so a violation
 * is caught in seconds instead of after a review round.
 *
 * The three rules come from the project brief:
 *   1. P0  — no emoji used as a UI functional icon
 *   2. P1  — no purple-to-pink gradient
 *   3. P1  — no AI template placeholder copy
 *
 * Every finding has to name the file and the line so it can be fixed
 * without hunting. The allowlist below is a register of reviewed
 * exceptions, not a convenience: each entry carries the reason it is
 * allowed, and a new entry has to be justified in a code review.
 *
 * Run: node test/guard-visual-rules.js
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SCAN_DIRS = ['renderer'];
const SCAN_FILES = ['main.js', 'preload.js'];
const EXTENSIONS = new Set([
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.vue',
  '.svelte',
  '.html',
  '.css',
  '.scss',
]);

/* ------------------------------------------------------------------ */
/* Rule 1 — emoji as UI icons (P0)                                     */
/* ------------------------------------------------------------------ */

// The ranges the project brief bans: pictographs, dingbats and the
// miscellaneous-symbols block.
const EMOJI = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;

// The same characters written as source escapes — `'\u{1F525}'` is the same
// emoji to the browser, so the scan has to see through it.
const EMOJI_ESCAPED =
  /\\(?:u\{1F[0-9A-Fa-f]{3}\}|u1F[0-9A-Fa-f]{3}|u\{?26[0-9A-Fa-f]{2}\}|u\{?27[0-9A-Fa-f]{2}\})/g;

/**
 * Reviewed exceptions. `line` is 1-based; `match` is the exact offending
 * text, so a file that grows must be re-reviewed rather than silently
 * inheriting the exemption.
 */
const EMOJI_ALLOWLIST = [
  {
    file: 'renderer/js/modules/garden/index.js',
    match: '★★★☆☆☆',
    reason: 'star rating glyphs used as text content for the level star row, not a functional icon',
    ticket: 'QA-001',
  },
];

/* ------------------------------------------------------------------ */
/* Rule 2 — purple to pink gradient (P1)                              */
/* ------------------------------------------------------------------ */

const PURPLE_PINK = [
  /from-purple\b/i,
  /to-pink\b/i,
  /purple[^\n]{0,40}pink/i,
  /pink[^\n]{0,40}purple/i,
  /#(?:7c3aed|a855f7|d946ef|c026d3|ec4899)[^\n]{0,40}#(?:7c3aed|a855f7|d946ef|c026d3|ec4899)/i,
  /#(?:ec4899|d946ef|c026d3)[^\n]{0,40}#(?:7c3aed|a855f7)/i,
];

/* ------------------------------------------------------------------ */
/* Rule 3 — AI template placeholder copy (P1)                         */
/* ------------------------------------------------------------------ */

// Only genuine placeholders are banned. Product copy that happens to start
// with "Welcome to" (the onboarding headline is "Welcome to Luma") is not
// a template and must not fail the build.
const TEMPLATE_TEXT = [
  /lorem\s+ipsum/i,
  /sign\s+up\s+today/i,
  /your\s+(app|application|product|company|site|tagline)\s+name/i,
  /welcome\s+to\s*(\{\{|\{|\[|<)/i,
  /placeholder\s+(text|copy|content)/i,
  /lorem\b/i,
  /\byour\s+text\s+here\b/i,
];

/* ------------------------------------------------------------------ */

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'shots') continue;
      walk(full, out);
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

function collectFiles() {
  const files = [];
  for (const dir of SCAN_DIRS) {
    const full = path.join(ROOT, dir);
    if (fs.existsSync(full)) walk(full, files);
  }
  for (const file of SCAN_FILES) {
    const full = path.join(ROOT, file);
    if (fs.existsSync(full)) files.push(full);
  }
  return files.sort();
}

const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

function findEmoji(line) {
  const hits = [];
  const re = new RegExp(EMOJI.source, 'gu');
  let m;
  while ((m = re.exec(line)) !== null) hits.push(m[0]);
  const esc = new RegExp(EMOJI_ESCAPED.source, 'g');
  while ((m = esc.exec(line)) !== null) hits.push(m[0]);
  return hits;
}

function main() {
  const findings = [];
  const files = collectFiles();

  for (const file of files) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    const relative = rel(file);

    lines.forEach((line, index) => {
      const lineNo = index + 1;

      // Rule 1 — emoji
      const emoji = findEmoji(line);
      if (emoji.length) {
        const allowed = EMOJI_ALLOWLIST.some(
          (a) => a.file === relative && a.match && line.includes(a.match),
        );
        if (!allowed) {
          findings.push({
            rule: 'P0 emoji-as-icon',
            file: relative,
            line: lineNo,
            detail: `found ${emoji.map((e) => JSON.stringify(e)).join(', ')} — use the project icon set instead`,
          });
        }
      }

      // Rule 2 — purple to pink
      for (const pattern of PURPLE_PINK) {
        if (pattern.test(line)) {
          findings.push({
            rule: 'P1 purple-pink-gradient',
            file: relative,
            line: lineNo,
            detail: `"${line.trim().slice(0, 90)}" matches ${pattern}`,
          });
          break;
        }
      }

      // Rule 3 — AI template copy
      for (const pattern of TEMPLATE_TEXT) {
        if (pattern.test(line)) {
          findings.push({
            rule: 'P1 ai-template-copy',
            file: relative,
            line: lineNo,
            detail: `"${line.trim().slice(0, 90)}" matches ${pattern}`,
          });
          break;
        }
      }
    });
  }

  console.log(`guard-visual-rules: scanned ${files.length} files`);
  if (EMOJI_ALLOWLIST.length) {
    console.log(
      `guard-visual-rules: ${EMOJI_ALLOWLIST.length} reviewed emoji exception(s) registered`,
    );
    for (const a of EMOJI_ALLOWLIST) {
      console.log(`  - ${a.file} (${a.ticket}): ${a.reason}`);
    }
  }

  if (!findings.length) {
    console.log('guard-visual-rules: OK — no violations');
    process.exit(0);
  }

  console.error(`guard-visual-rules: ${findings.length} violation(s)`);
  for (const f of findings) {
    console.error(`  [${f.rule}] ${f.file}:${f.line}\n      ${f.detail}`);
  }
  process.exit(1);
}

main();
