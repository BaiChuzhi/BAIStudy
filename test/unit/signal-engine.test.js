'use strict';

const test = require('node:test');
const assert = require('node:assert');
const E = require('../../renderer/js/domain/signal-engine.js');

/** Tiny builder so each test reads like the circuit it describes. */
function build(parts, wires) {
  const c = E.createCircuit();
  const ids = {};
  for (const [name, type, x, y] of parts) {
    ids[name] = E.addPart(c, type, x || 0, y || 0).id;
  }
  for (const [from, fromPort, to, toPort] of wires) {
    E.connect(c, ids[from] || from, fromPort, ids[to] || to, toPort);
  }
  return { circuit: c, ids };
}

test('a bare wire carries the input through', () => {
  const c = E.createCircuit();
  E.connect(c, 'a', 0, 'out1', 0);
  const r = E.simulate(c, { a: [0, 1, 0, 1], outputs: ['out1'] });
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs.out1, [0, 1, 0, 1]);
});

test('NOT inverts', () => {
  const { circuit } = build(
    [['n', 'not']],
    [
      ['a', 0, 'n', 0],
      ['n', 0, 'out1', 0],
    ],
  );
  const r = E.simulate(circuit, { a: [0, 1, 1, 0], outputs: ['out1'] });
  assert.deepEqual(r.outputs.out1, [1, 0, 0, 1]);
});

test('AND, OR and XOR match their truth tables', () => {
  const cases = [
    ['and', [0, 0, 0, 1]],
    ['or', [0, 1, 1, 1]],
    ['xor', [0, 1, 1, 0]],
  ];
  const a = [0, 0, 1, 1];
  const b = [0, 1, 0, 1];
  for (const [type, expected] of cases) {
    const { circuit } = build(
      [['g', type]],
      [
        ['a', 0, 'g', 0],
        ['b', 0, 'g', 1],
        ['g', 0, 'out1', 0],
      ],
    );
    const r = E.simulate(circuit, { a, b, outputs: ['out1'] });
    assert.deepEqual(r.outputs.out1, expected, type);
  }
});

test('an unconnected input reads as 0 and warns instead of crashing', () => {
  const { circuit } = build(
    [['g', 'and']],
    [
      ['a', 0, 'g', 0],
      ['g', 0, 'out1', 0],
    ],
  );
  const r = E.simulate(circuit, { a: [1, 1], outputs: ['out1'] });
  assert.equal(r.error, null);
  assert.deepEqual(r.outputs.out1, [0, 0]);
  assert.ok(r.warnings.some((w) => w.includes(':1')));
});

test('a combinational loop is reported, not looped on', () => {
  const { circuit } = build(
    [['g', 'or']],
    [
      ['a', 0, 'g', 1],
      ['g', 0, 'g', 0],
      ['g', 0, 'out1', 0],
    ],
  );
  const r = E.simulate(circuit, { a: [1, 0], outputs: ['out1'] });
  assert.ok(r.error);
  assert.equal(r.error.code, 'cycle');
});

test('delay hands over the previous tick', () => {
  const { circuit } = build(
    [['d', 'delay']],
    [
      ['a', 0, 'd', 0],
      ['d', 0, 'out1', 0],
    ],
  );
  const r = E.simulate(circuit, { a: [1, 1, 0, 1], outputs: ['out1'] });
  assert.deepEqual(r.outputs.out1, [0, 1, 1, 0]);
});

test('a dff with an inverted feedback toggles every tick', () => {
  const { circuit } = build(
    [
      ['q', 'dff'],
      ['n', 'not'],
    ],
    [
      ['q', 0, 'n', 0],
      ['n', 0, 'q', 0],
      ['q', 0, 'out1', 0],
    ],
  );
  const r = E.simulate(circuit, { a: [0, 0, 0, 0, 0], outputs: ['out1'] });
  assert.deepEqual(r.outputs.out1, [0, 1, 0, 1, 0]);
});

test('a splitter feeds two independent branches', () => {
  const { circuit } = build(
    [
      ['s', 'split'],
      ['g', 'and'],
    ],
    [
      ['a', 0, 's', 0],
      ['s', 0, 'out1', 0],
      ['s', 1, 'g', 0],
      ['b', 0, 'g', 1],
      ['g', 0, 'out2', 0],
    ],
  );
  const r = E.simulate(circuit, {
    a: [0, 1, 1, 0],
    b: [0, 0, 1, 1],
    outputs: ['out1', 'out2'],
  });
  assert.deepEqual(r.outputs.out1, [0, 1, 1, 0]);
  assert.deepEqual(r.outputs.out2, [0, 0, 1, 0]);
});

test('connecting an input twice replaces the old wire', () => {
  const { circuit, ids } = build(
    [['n', 'not']],
    [
      ['a', 0, 'n', 0],
      ['n', 0, 'out1', 0],
    ],
  );
  E.connect(circuit, 'b', 0, ids.n, 0);
  assert.equal(circuit.wires.filter((w) => w.to.id === ids.n).length, 1);
  const r = E.simulate(circuit, { a: [0, 0], b: [1, 1], outputs: ['out1'] });
  assert.deepEqual(r.outputs.out1, [0, 0]);
});

test('cost and depth measure the build', () => {
  const { circuit } = build(
    [
      ['n1', 'not'],
      ['n2', 'not'],
    ],
    [
      ['a', 0, 'n1', 0],
      ['n1', 0, 'n2', 0],
      ['n2', 0, 'out1', 0],
    ],
  );
  assert.equal(E.cost(circuit), 2);
  assert.equal(E.depth(circuit), 2);
});

test('state parts cost one tick of latency without exposing their input path', () => {
  const { circuit } = build(
    [['q', 'dff']],
    [
      ['a', 0, 'q', 0],
      ['q', 0, 'out1', 0],
    ],
  );
  assert.equal(E.depth(circuit), 1);
});

test('stars reward par cost and par delay', () => {
  const { circuit } = build(
    [['n', 'not']],
    [
      ['a', 0, 'n', 0],
      ['n', 0, 'out1', 0],
    ],
  );
  const level = { par: { cost: 1, delay: 1 } };
  assert.equal(E.starsFor(level, circuit).stars, 3);
  assert.equal(E.starsFor({ par: { cost: 0, delay: 0 } }, circuit).stars, 1);
});

test('compare finds the first diverging tick', () => {
  assert.deepEqual(E.compare([0, 1, 0], [0, 1, 1]), { tick: 2, actual: 0, expected: 1 });
  assert.equal(E.compare([0, 1], [0, 1]), null);
});

/* ----------------------------- diffOutputs ----------------------------- */

test('diffOutputs: two identical builds report no difference at all', () => {
  const diff = E.diffOutputs({ out1: [0, 1, 0] }, { out1: [0, 1, 0] }, ['out1']);
  assert.equal(diff.identical, true);
  assert.equal(diff.first, null);
  assert.deepEqual(diff.channels.out1, { ticks: [], first: null });
});

test('diffOutputs: the first difference at tick 0 is reported as the first one', () => {
  const diff = E.diffOutputs({ out1: [1, 1, 1] }, { out1: [0, 1, 1] }, ['out1']);
  assert.equal(diff.identical, false);
  assert.deepEqual(diff.first, { key: 'out1', tick: 0, left: 1, right: 0 });
  assert.deepEqual(diff.channels.out1.ticks, [0]);
});

test('diffOutputs: a difference only on the last tick is still found', () => {
  const diff = E.diffOutputs({ out1: [0, 1, 0] }, { out1: [0, 1, 1] }, ['out1']);
  assert.equal(diff.first.tick, 2);
  assert.deepEqual(diff.channels.out1.ticks, [2]);
});

test('diffOutputs: every differing tick is listed, not just the first', () => {
  const diff = E.diffOutputs({ out1: [0, 1, 0, 1] }, { out1: [1, 1, 1, 1] }, ['out1']);
  assert.deepEqual(diff.channels.out1.ticks, [0, 2]);
  assert.equal(diff.first.tick, 0);
});

test('diffOutputs: with two channels the earliest tick wins and names its channel', () => {
  const diff = E.diffOutputs(
    { out1: [0, 0, 0], out2: [0, 0, 0] },
    { out1: [0, 0, 1], out2: [0, 1, 0] },
    ['out1', 'out2'],
  );
  assert.deepEqual(diff.first, { key: 'out2', tick: 1, left: 0, right: 1 });
  assert.deepEqual(diff.channels.out1.ticks, [2]);
  assert.deepEqual(diff.channels.out2.ticks, [1]);
});

test('diffOutputs: a shorter or missing sequence reads as 0, like compare', () => {
  const short = E.diffOutputs({ out1: [1, 1] }, { out1: [1, 1, 1] }, ['out1']);
  assert.deepEqual(short.channels.out1.ticks, [2]);

  const missing = E.diffOutputs({ out1: [0, 0] }, {}, ['out1', 'out2']);
  assert.deepEqual(missing.channels.out2.ticks, []);
  assert.equal(missing.identical, true);
});

test('diffOutputs: channels are taken from the given order, or from both sides', () => {
  const union = E.diffOutputs({ out2: [1], out1: [0] }, { out2: [0], out1: [0] });
  assert.deepEqual(Object.keys(union.channels), ['out2', 'out1']);
  assert.equal(union.first.key, 'out2');

  const appended = E.diffOutputs({ out1: [0] }, { out1: [0], out2: [1] });
  assert.deepEqual(Object.keys(appended.channels), ['out1', 'out2']);

  const explicit = E.diffOutputs({ out1: [0], out2: [1] }, { out1: [0], out2: [0] }, ['out2']);
  assert.deepEqual(Object.keys(explicit.channels), ['out2']);
});

test('diffOutputs: a tie on the same tick goes to the earlier channel', () => {
  const diff = E.diffOutputs(
    { out1: [0, 0], out2: [0, 0] },
    { out1: [0, 1], out2: [0, 1] },
    ['out1', 'out2'],
  );
  assert.equal(diff.first.key, 'out1');
  assert.equal(diff.first.tick, 1);
});

/* --------------------------- compareAllowed --------------------------- */

test('compareAllowed: the visible sample and the sandbox may be compared', () => {
  assert.equal(E.compareAllowed(false, 0), true);
  assert.equal(E.compareAllowed(true, 0), true);
  assert.equal(E.compareAllowed(true, 3), true);
});

test('compareAllowed: a hidden case is refused in a level', () => {
  for (let viewCase = 1; viewCase <= 6; viewCase += 1) {
    assert.equal(E.compareAllowed(false, viewCase), false, `case ${viewCase} must stay hidden`);
  }
  assert.equal(E.compareAllowed(false, undefined), false);
  assert.equal(E.compareAllowed(false, -1), false);
});
