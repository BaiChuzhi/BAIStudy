'use strict';

/**
 * tools/check-signal-levels.js — prove every Signal Maze level is solvable.
 *
 * A puzzle game is only honest if its levels can actually be solved. For each
 * level this builds the stored symbolic solution with the real engine and runs
 * it against the visible sample AND all six hidden cases, then checks the
 * solution fits the budget, the part limits and the published par.
 *
 * It also verifies the debug level really is broken: its preset must fail the
 * sample, otherwise there is nothing to fix.
 *
 *   node tools/check-signal-levels.js [--verbose]
 */

const path = require('path');
const E = require(path.join(__dirname, '..', 'renderer', 'js', 'domain', 'signal-engine.js'));
const content = require(
  path.join(__dirname, '..', 'renderer', 'js', 'content', 'signal-levels.js'),
);

const verbose = process.argv.includes('--verbose');
const problems = [];
const fail = (level, message) => problems.push(`${level.id}: ${message}`);

function build(spec) {
  const circuit = E.createCircuit();
  const ids = {};
  for (const [name, type, x, y] of spec.parts || []) {
    ids[name] = E.addPart(circuit, type, x, y).id;
  }
  for (const [from, fromPort, to, toPort] of spec.wires || []) {
    E.connect(circuit, ids[from] || from, fromPort, ids[to] || to, toPort);
  }
  return circuit;
}

function run(circuit, level, testCase) {
  return E.simulate(circuit, {
    a: testCase.a,
    b: testCase.b,
    outputs: level.outputs,
  });
}

const seen = new Set();
for (const level of content.levels) {
  if (seen.has(level.id)) fail(level, 'duplicate id');
  seen.add(level.id);

  if (!level.cases || level.cases.length !== 7)
    fail(level, `expected 7 cases, got ${level.cases.length}`);
  if (level.sample.a.length !== level.ticks) fail(level, 'sample length does not match ticks');
  for (const testCase of level.cases) {
    for (const key of level.outputs) {
      if (!Array.isArray(testCase.expected[key]) || testCase.expected[key].length !== level.ticks) {
        fail(level, `case ${testCase.name} has no ${key}`);
      }
    }
  }

  if (!level.solution) {
    fail(level, 'no solution');
    continue;
  }

  const circuit = build(level.solution);
  const structure = E.validate(circuit, level);
  if (structure.length) fail(level, `structure: ${JSON.stringify(structure)}`);

  for (const testCase of level.cases) {
    const result = run(circuit, level, testCase);
    if (result.error) {
      fail(level, `case ${testCase.name} error ${result.error.code}`);
      continue;
    }
    for (const key of level.outputs) {
      const diff = E.compare(result.outputs[key], testCase.expected[key]);
      if (diff) {
        fail(
          level,
          `case ${testCase.name} ${key} tick ${diff.tick}: got ${diff.actual}, want ${diff.expected}`,
        );
      }
    }
  }

  const cost = E.cost(circuit);
  const depth = E.depth(circuit);
  if (cost > level.budget) fail(level, `solution costs ${cost}, budget ${level.budget}`);
  if (level.par && cost > level.par.cost)
    fail(level, `solution costs ${cost} > par ${level.par.cost}`);
  if (level.par && depth > level.par.delay)
    fail(level, `solution depth ${depth} > par ${level.par.delay}`);

  for (const [type, max] of Object.entries(level.limits || {})) {
    const used = circuit.parts.filter((p) => p.type === type).length;
    if (used > max) fail(level, `uses ${used} × ${type}, limit ${max}`);
  }
  const totalParts = circuit.parts.length;
  if (totalParts > 8)
    fail(level, `solution uses ${totalParts} parts, board is 10×6 but keep it readable`);

  if (level.preset) {
    const preset = build(level.preset);
    const sample = level.cases[0];
    const result = run(preset, level, sample);
    const correct = level.outputs.every(
      (key) => result.error === null && !E.compare(result.outputs[key], sample.expected[key]),
    );
    if (correct) fail(level, 'preset already passes — the "fix it" level has no bug');
  }

  if (verbose) {
    console.log(
      `${level.id.padEnd(4)} cost ${cost} depth ${depth} · ${totalParts} parts · ` +
        `${level.cases.length} cases`,
    );
  }
}

console.log(
  `\n${content.levels.length} levels · ${content.levels.reduce((n, l) => n + l.cases.length, 0)} cases · ` +
    `${content.chapters.length} chapters`,
);

if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  problems.forEach((p) => console.error('  ' + p));
  process.exit(1);
}
console.log('levels ok');
