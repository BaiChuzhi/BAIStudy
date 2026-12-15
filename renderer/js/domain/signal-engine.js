'use strict';

/**
 * domain/signal-engine.js — the machine behind Signal Maze.
 *
 * A circuit is a list of parts on a grid plus point-to-point wires. Signals are
 * bit sequences; one tick is one clock edge. Combinational parts settle inside a
 * tick, while `dff` and `delay` break feedback by handing over the previous
 * tick's value — that is what makes memory and state machines possible (and why
 * a combinational loop is an error instead of an infinite loop).
 *
 * Shape:
 *   circuit = { seq, parts: [{ id, type, x, y }], wires: [{ from:{id,port}, to:{id,port} }] }
 *   simulate(circuit, { a, b, outputs }) -> { outputs, warnings, error }
 *
 * The engine knows nothing about levels, budgets or drawing. `tools/check-signal-levels.js`
 * runs it in Node against the level solutions, and the module runs it in the window.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SignalEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  /** ins/outs: port counts. cost: used by the budget. delay: depth contribution. */
  const TYPES = {
    and: { ins: 2, outs: 1, cost: 2, delay: 1 },
    or: { ins: 2, outs: 1, cost: 2, delay: 1 },
    not: { ins: 1, outs: 1, cost: 1, delay: 1 },
    xor: { ins: 2, outs: 1, cost: 4, delay: 1 },
    dff: { ins: 1, outs: 1, cost: 5, delay: 1, state: 'q' },
    delay: { ins: 1, outs: 1, cost: 2, delay: 1, state: 'd' },
    split: { ins: 1, outs: 2, cost: 1, delay: 0 },
  };

  /** Fixed endpoints. Inputs have one output, outputs have one input. */
  const SOURCES = { a: { outs: 1 }, b: { outs: 1 } };
  const SINKS = { out1: { ins: 1 }, out2: { ins: 1 } };

  const isSource = (id) => Object.prototype.hasOwnProperty.call(SOURCES, id);
  const isSink = (id) => Object.prototype.hasOwnProperty.call(SINKS, id);

  function createCircuit() {
    return { seq: 0, parts: [], wires: [] };
  }

  function clone(circuit) {
    return {
      seq: circuit.seq,
      parts: circuit.parts.map((p) => ({ ...p })),
      wires: circuit.wires.map((w) => ({ from: { ...w.from }, to: { ...w.to } })),
    };
  }

  function ports(circuit, id) {
    if (isSource(id)) return { ins: 0, outs: SOURCES[id].outs };
    if (isSink(id)) return { ins: SINKS[id].ins, outs: 0 };
    const part = circuit.parts.find((p) => p.id === id);
    if (!part || !TYPES[part.type]) return null;
    return { ins: TYPES[part.type].ins, outs: TYPES[part.type].outs };
  }

  function addPart(circuit, type, x, y) {
    if (!TYPES[type]) throw new Error(`unknown part type ${type}`);
    circuit.seq += 1;
    const part = { id: `p${circuit.seq}`, type, x, y };
    circuit.parts.push(part);
    return part;
  }

  function removePart(circuit, id) {
    circuit.parts = circuit.parts.filter((p) => p.id !== id);
    circuit.wires = circuit.wires.filter((w) => w.from.id !== id && w.to.id !== id);
  }

  /** One wire per input port: connecting replaces whatever was there. */
  function connect(circuit, from, fromPort, to, toPort) {
    circuit.wires = circuit.wires.filter((w) => !(w.to.id === to && w.to.port === toPort));
    circuit.wires.push({ from: { id: from, port: fromPort }, to: { id: to, port: toPort } });
  }

  function disconnect(circuit, index) {
    if (index >= 0 && index < circuit.wires.length) circuit.wires.splice(index, 1);
  }

  function wireInto(circuit, id, port) {
    return circuit.wires.find((w) => w.to.id === id && w.to.port === port) || null;
  }

  /** Structural problems, returned as codes so the UI can translate them. */
  function validate(circuit, level) {
    const errors = [];
    const seen = new Set();
    for (const part of circuit.parts) {
      if (!TYPES[part.type]) errors.push({ code: 'unknown-type', id: part.id });
      if (seen.has(part.id)) errors.push({ code: 'duplicate-id', id: part.id });
      seen.add(part.id);
    }
    for (const wire of circuit.wires) {
      const from = ports(circuit, wire.from.id);
      const to = ports(circuit, wire.to.id);
      if (!from || wire.from.port < 0 || wire.from.port >= from.outs) {
        errors.push({ code: 'bad-port', id: wire.from.id, port: wire.from.port });
      }
      if (!to || wire.to.port < 0 || wire.to.port >= to.ins) {
        errors.push({ code: 'bad-port', id: wire.to.id, port: wire.to.port });
      }
    }
    if (level && level.limits) {
      for (const [type, max] of Object.entries(level.limits)) {
        const used = circuit.parts.filter((p) => p.type === type).length;
        if (used > max) errors.push({ code: 'limit', type, used, max });
      }
    }
    return errors;
  }

  /**
   * Run one bit sequence. `outputs` names the sinks that matter for this level,
   * so an unused second output does not produce a "floating" warning.
   */
  function simulate(circuit, options) {
    const opts = options || {};
    const a = opts.a || [];
    const b = opts.b || a.map(() => 0);
    const sinks = opts.outputs || ['out1'];
    const ticks = opts.ticks || a.length;

    const state = {};
    for (const part of circuit.parts) {
      const def = TYPES[part.type];
      if (def && def.state) state[part.id] = 0;
    }

    const warnings = [];
    const warn = (message) => {
      if (!warnings.includes(message)) warnings.push(message);
    };

    const result = {};
    sinks.forEach((id) => {
      result[id] = [];
    });

    for (let tick = 0; tick < ticks; tick += 1) {
      const values = { a: a[tick] ? 1 : 0, b: b[tick] ? 1 : 0 };
      for (const part of circuit.parts) {
        if (TYPES[part.type] && TYPES[part.type].state) values[part.id] = state[part.id];
      }

      const pending = new Set(
        circuit.parts.filter((p) => TYPES[p.type] && !TYPES[p.type].state).map((p) => p.id),
      );
      const byId = new Map(circuit.parts.map((p) => [p.id, p]));

      const read = (part, index) => {
        const wire = wireInto(circuit, part.id, index);
        if (!wire) {
          warn(`${part.id}:${index} unconnected`);
          return 0;
        }
        const value = values[wire.from.id];
        return value === undefined ? undefined : value;
      };

      let progress = true;
      while (pending.size && progress) {
        progress = false;
        for (const id of Array.from(pending)) {
          const part = byId.get(id);
          const def = TYPES[part.type];
          const inputs = [];
          let ready = true;
          for (let i = 0; i < def.ins; i += 1) {
            const v = read(part, i);
            if (v === undefined) {
              ready = false;
              break;
            }
            inputs.push(v);
          }
          if (!ready) continue;

          if (part.type === 'split') {
            values[part.id] = inputs[0];
            values[`${part.id}:0`] = inputs[0];
            values[`${part.id}:1`] = inputs[0];
          } else if (part.type === 'not') {
            values[part.id] = inputs[0] ? 0 : 1;
          } else if (part.type === 'and') {
            values[part.id] = inputs[0] && inputs[1] ? 1 : 0;
          } else if (part.type === 'or') {
            values[part.id] = inputs[0] || inputs[1] ? 1 : 0;
          } else if (part.type === 'xor') {
            values[part.id] = inputs[0] !== inputs[1] ? 1 : 0;
          }
          pending.delete(id);
          progress = true;
        }
      }

      if (pending.size) {
        return {
          outputs: result,
          warnings,
          error: { code: 'cycle', ids: Array.from(pending) },
        };
      }

      for (const sink of sinks) {
        const wire = wireInto(circuit, sink, 0);
        if (!wire) {
          warn(`${sink}:0 unconnected`);
          result[sink].push(0);
        } else {
          const v = values[wire.from.id];
          result[sink].push(v === undefined ? 0 : v);
        }
      }

      // Hand the current values to the stateful parts for the next tick.
      for (const part of circuit.parts) {
        const def = TYPES[part.type];
        if (!def || !def.state) continue;
        const wire = wireInto(circuit, part.id, 0);
        const v = wire ? values[wire.from.id] : 0;
        state[part.id] = v === undefined ? 0 : v;
      }
    }

    return { outputs: result, warnings, error: null };
  }

  function cost(circuit) {
    return circuit.parts.reduce((sum, p) => sum + (TYPES[p.type] ? TYPES[p.type].cost : 0), 0);
  }

  /**
   * Longest combinational path to a sink. Stateful parts are treated as depth 0:
   * their output is available at the start of a tick, which is the whole point
   * of memory. A cycle (which only a broken build can create) returns Infinity.
   */
  function depth(circuit) {
    const byId = new Map(circuit.parts.map((p) => [p.id, p]));
    const memo = new Map();
    const visiting = new Set();

    function depthOf(id) {
      if (isSource(id)) return 0;
      if (memo.has(id)) return memo.get(id);
      if (visiting.has(id)) return Infinity;
      visiting.add(id);
      const part = byId.get(id);
      const def = part && TYPES[part.type];
      if (!def) {
        visiting.delete(id);
        return 0;
      }
      if (def.state) {
        // A state output is ready at tick start, so its D input is not on this
        // path — but the part itself still costs one tick of latency.
        memo.set(id, def.delay);
        visiting.delete(id);
        return def.delay;
      }
      let best = 0;
      for (let i = 0; i < def.ins; i += 1) {
        const wire = wireInto(circuit, id, i);
        if (!wire) continue;
        const d = depthOf(wire.from.id);
        if (d === Infinity) {
          visiting.delete(id);
          return Infinity;
        }
        best = Math.max(best, d);
      }
      const value = best + def.delay;
      memo.set(id, value);
      visiting.delete(id);
      return value;
    }

    let best = 0;
    for (const sink of Object.keys(SINKS)) {
      const wire = wireInto(circuit, sink, 0);
      if (!wire) continue;
      const d = depthOf(wire.from.id);
      if (d === Infinity) return Infinity;
      best = Math.max(best, d);
    }
    return best;
  }

  /** 1 star for passing, plus one each for hitting the cost / delay par. */
  function starsFor(level, circuit) {
    const c = cost(circuit);
    const d = depth(circuit);
    let stars = 1;
    if (level && level.par) {
      if (c <= level.par.cost) stars += 1;
      if (d <= level.par.delay) stars += 1;
    }
    return { stars, cost: c, depth: d };
  }

  function compare(actual, expected) {
    const ticks = Math.max(actual.length, expected.length);
    for (let i = 0; i < ticks; i += 1) {
      if ((actual[i] || 0) !== (expected[i] || 0)) {
        return { tick: i, actual: actual[i] || 0, expected: expected[i] || 0 };
      }
    }
    return null;
  }

  /**
   * Compare two simulation outputs channel by channel — the "what changed
   * between my two builds" question, which `compare` cannot answer because it
   * only reports the first divergence of one pair.
   *
   * A missing channel or a short sequence reads as 0, exactly like `compare`,
   * so two results of different shapes still line up tick by tick.
   *
   * `first` is the earliest differing tick across every channel (ties go to the
   * earlier channel in `keys`), because that is the moment a reader has to
   * explain first. Without `keys` the channels are the left side's keys followed
   * by any key that exists only on the right.
   *
   * @returns {{channels: Object, first: null|{key: string, tick: number, left: number, right: number}, identical: boolean}}
   */
  function diffOutputs(left, right, keys) {
    const a = left || {};
    const b = right || {};
    const order = keys || Object.keys(a).concat(Object.keys(b).filter((k) => !(k in a)));
    const channels = {};
    let first = null;

    for (const key of order) {
      const seqA = Array.isArray(a[key]) ? a[key] : [];
      const seqB = Array.isArray(b[key]) ? b[key] : [];
      const ticks = [];
      const length = Math.max(seqA.length, seqB.length);
      for (let i = 0; i < length; i += 1) {
        if ((seqA[i] || 0) !== (seqB[i] || 0)) ticks.push(i);
      }
      channels[key] = { ticks, first: ticks.length ? ticks[0] : null };
      if (ticks.length && (!first || ticks[0] < first.tick)) {
        first = {
          key,
          tick: ticks[0],
          left: seqA[ticks[0]] || 0,
          right: seqB[ticks[0]] || 0,
        };
      }
    }

    return { channels, first, identical: first === null };
  }

  /**
   * Which case may be used for a baseline comparison: the visible sample
   * (index 0) and the sandbox only. A comparison must never expose a hidden
   * case's sequence, so anything else is refused.
   */
  function compareAllowed(sandbox, viewCase) {
    return Boolean(sandbox) || viewCase === 0;
  }

  return {
    TYPES,
    SOURCES,
    SINKS,
    createCircuit,
    clone,
    ports,
    addPart,
    removePart,
    connect,
    disconnect,
    wireInto,
    validate,
    simulate,
    cost,
    depth,
    starsFor,
    compare,
    diffOutputs,
    compareAllowed,
  };
});
