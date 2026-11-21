'use strict';

/**
 * tools/check-quiz.js — make the question bank prove itself.
 *
 * A game that teaches is only as good as its snippets, and a wrong snippet
 * teaches the wrong thing with confidence. So every Python question is actually
 * executed here with its own answer filled into the blank, and stdout is
 * compared with the `expect` field. Questions that need a database, pytest or
 * a JDK are marked `runnable: false` and only get the structural checks.
 *
 *   node tools/check-quiz.js [--verbose]
 *
 * Structural checks, always:
 *   - unique ids, 3 questions per normal stage and 5 per boss
 *   - exactly one `___` per snippet
 *   - every answer is non-empty and actually fits the blank
 *   - hints and explanations exist (a wrong answer must teach something)
 */

const { spawnSync } = require('child_process');
const path = require('path');

const quiz = require(path.join(__dirname, '..', 'renderer', 'js', 'content', 'code-quiz.js'));

const verbose = process.argv.includes('--verbose');
const problems = [];
const fail = (q, message) => problems.push(`${q.id}: ${message}`);

/* ------------------------------ structure ------------------------------- */

const seen = new Set();
for (const q of quiz.questions) {
  if (seen.has(q.id)) fail(q, 'duplicate id');
  seen.add(q.id);

  const blanks = (q.code.match(/___/g) || []).length;
  if (blanks !== 1) fail(q, `expected exactly one ___, found ${blanks}`);

  if (!Array.isArray(q.answer) || !q.answer.length) fail(q, 'no answer');
  if (!q.hint || !q.explain) fail(q, 'missing hint or explanation');
  if (!q.title || !q.brief) fail(q, 'missing title or brief');

  for (const answer of q.answer) {
    if (typeof answer !== 'string' || !answer.trim()) fail(q, 'empty answer');
  }
  if (!quiz.check(q, q.answer[0])) fail(q, 'the canonical answer does not grade as right');
  if (quiz.check(q, 'this is definitely not the answer'))
    fail(q, 'a nonsense answer grades as right');
}

for (let world = 1; world <= 5; world += 1) {
  for (let stage = 1; stage <= 4; stage += 1) {
    const s = quiz.stage(world, stage);
    if (!s) {
      problems.push(`w${world}-${stage}: stage is missing`);
      continue;
    }
    const want = stage === 4 ? 6 : 4;
    if (s.questions.length !== want) {
      problems.push(`w${world}-${stage}: ${s.questions.length} questions, expected ${want}`);
    }
    if (s.boss !== (stage === 4)) problems.push(`w${world}-${stage}: boss flag is wrong`);
  }
}

/* ------------------------------- execution ------------------------------ */

const python = process.platform === 'win32' ? 'python' : 'python3';
let executed = 0;
let skipped = 0;

for (const q of quiz.questions) {
  if (q.lang !== 'python') {
    skipped += 1;
    continue;
  }
  if (q.runnable === false) {
    skipped += 1;
    continue;
  }
  if (typeof q.expect !== 'string') {
    fail(q, 'runnable but no expect field');
    continue;
  }

  const source = q.code.replace('___', q.answer[0]);
  const run = spawnSync(python, ['-c', source], {
    encoding: 'utf8',
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    timeout: 15000,
  });

  if (run.status !== 0) {
    fail(q, `crashed: ${(run.stderr || '').trim().split('\n').slice(-1)[0]}`);
    continue;
  }
  const got = (run.stdout || '').replace(/\r\n/g, '\n').trim();
  const want = q.expect.trim();
  if (got !== want) {
    fail(q, `printed ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
    continue;
  }
  executed += 1;
  if (verbose) console.log(`ok  ${q.id}  → ${JSON.stringify(got)}`);
}

/* -------------------------------- report -------------------------------- */

const bosses = quiz.questions.filter((q) => q.stage === 4).length;
const langs = quiz.questions.reduce((acc, q) => {
  acc[q.lang] = (acc[q.lang] || 0) + 1;
  return acc;
}, {});

console.log(
  `\n${quiz.questions.length} questions · ${Object.entries(langs)
    .map(([k, v]) => `${k} ${v}`)
    .join(' · ')} · ${bosses} boss questions`,
);
console.log(`executed ${executed} python snippets · skipped ${skipped} (java / sql / pytest / db)`);

if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  problems.forEach((p) => console.error('  ' + p));
  process.exit(1);
}
console.log('quiz ok');
