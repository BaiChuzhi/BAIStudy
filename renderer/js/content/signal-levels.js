'use strict';

/**
 * content/signal-levels.js — the curriculum behind Signal Maze.
 *
 * Each level is a target behaviour, not a diagram to copy: a reference function
 * says what the output must be for ANY input sequence, and every level ships six
 * hidden sequences generated from that reference. Passing the visible sample is
 * not enough — `tools/check-signal-levels.js` also proves each level is solvable
 * by running its stored solution against all seven cases.
 *
 * Level shape:
 *   { id, chapter, inputs, outputs, ticks, limits, budget, par,
 *     sample, ref, solution, preset?, title/brief/goal/hint/lesson {zh,en} }
 *
 * `solution`/`preset` are symbolic: ['and1','and',3,2] and ['a',0,'and1',0].
 * The module turns them into engine parts; the checker does the same in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SignalLevels = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const bits = (text) => String(text).replace(/[^01]/g, '').split('').map(Number);

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let x = s;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  const hash = (text) => {
    let h = 5381;
    for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
    return h;
  };

  const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

  /* --------------------------- reference logic --------------------------- */

  const refs = {
    pass: ({ a }) => ({ out1: a.slice() }),

    not: ({ a }) => ({ out1: a.map((v) => (v ? 0 : 1)) }),

    and: ({ a, b }) => ({ out1: a.map((v, i) => (v && b[i] ? 1 : 0)) }),

    or: ({ a, b }) => ({ out1: a.map((v, i) => (v || b[i] ? 1 : 0)) }),

    xor: ({ a, b }) => ({ out1: a.map((v, i) => (v !== b[i] ? 1 : 0)) }),

    half: ({ a, b }) => ({
      out1: a.map((v, i) => (v !== b[i] ? 1 : 0)),
      out2: a.map((v, i) => (v && b[i] ? 1 : 0)),
    }),

    delay: ({ a }) => ({ out1: a.map((_, i) => (i ? a[i - 1] : 0)) }),

    latch: ({ a, b }) => {
      let q = 0;
      const out = a.map((v, i) => {
        const next = v ? (b[i] ? 1 : 0) : q;
        q = next;
        return next;
      });
      return { out1: out };
    },

    toggle: ({ a }) => {
      let q = 0;
      return {
        out1: a.map((v) => {
          const now = q;
          if (v) q = q ? 0 : 1;
          return now;
        }),
      };
    },

    pair: ({ a }) => {
      let q = 0;
      return {
        out1: a.map((v) => {
          const now = v && q ? 1 : 0;
          q = v ? 1 : 0;
          return now;
        }),
      };
    },

    seq101: ({ a }) => {
      let q1 = 0;
      let q2 = 0;
      return {
        out1: a.map((v) => {
          const now = v && !q1 && q2 ? 1 : 0;
          q2 = q1;
          q1 = v ? 1 : 0;
          return now;
        }),
      };
    },
  };

  /* ------------------------------- levels -------------------------------- */

  const LEVELS = [
    {
      id: 'm1',
      chapter: 1,
      inputs: ['a'],
      outputs: ['out1'],
      ticks: 8,
      limits: {},
      budget: 0,
      par: { cost: 0, delay: 0 },
      sample: { a: '00110101' },
      ref: refs.pass,
      solution: { parts: [], wires: [['a', 0, 'out1', 0]] },
      title: { zh: '直通线', en: 'Straight Through' },
      brief: {
        zh: '信号从左边插口进来，从右边探针出去。这一关不用元件，先连一根线。',
        en: 'A signal enters on the left and leaves through the probe on the right. No parts yet — just wire it through.',
      },
      goal: {
        zh: '把输入 A 接到 OUT，让输出波形和输入完全一致。',
        en: 'Connect input A to OUT so the output matches the input exactly.',
      },
      hint: {
        zh: '点 A 右侧的圆点，再点 OUT 左侧的圆点。',
        en: 'Click the dot on the right of A, then the dot on the left of OUT.',
      },
      lesson: {
        zh: '电路的最小单位不是门，是“连接”。',
        en: 'The smallest unit of a circuit is not a gate — it is a connection.',
      },
    },
    {
      id: 'm2',
      chapter: 1,
      inputs: ['a'],
      outputs: ['out1'],
      ticks: 8,
      limits: { not: 1 },
      budget: 3,
      par: { cost: 1, delay: 1 },
      sample: { a: '00110011' },
      ref: refs.not,
      solution: {
        parts: [['n', 'not', 4, 2]],
        wires: [
          ['a', 0, 'n', 0],
          ['n', 0, 'out1', 0],
        ],
      },
      title: { zh: '反相器', en: 'Inverter' },
      brief: {
        zh: '非门把 1 变成 0、0 变成 1。后面搭异或、锁存器都要靠它。',
        en: 'A NOT gate turns 1 into 0 and 0 into 1. You will need it for XOR and for the latch later.',
      },
      goal: {
        zh: '用一个非门，把 A 取反后送到 OUT。',
        en: 'Use one NOT gate to invert A into OUT.',
      },
      hint: {
        zh: 'A → 非门 → OUT，两个输入口都要接上。',
        en: 'A → NOT → OUT; both ports need a wire.',
      },
      lesson: {
        zh: '取反是最便宜的“变换”，也是最容易读错的一步。',
        en: 'Inversion is the cheapest transformation — and the easiest one to misread.',
      },
    },
    {
      id: 'm3',
      chapter: 1,
      inputs: ['a', 'b'],
      outputs: ['out1'],
      ticks: 8,
      limits: { and: 1 },
      budget: 3,
      par: { cost: 2, delay: 1 },
      sample: { a: '00111100', b: '01010101' },
      ref: refs.and,
      solution: {
        parts: [['g', 'and', 4, 2]],
        wires: [
          ['a', 0, 'g', 0],
          ['b', 0, 'g', 1],
          ['g', 0, 'out1', 0],
        ],
      },
      title: { zh: '与门', en: 'Both At Once' },
      brief: {
        zh: '与门只在两个输入都是 1 时输出 1。它不是“加法”，是“同时满足”。',
        en: 'An AND gate outputs 1 only when both inputs are 1. It is not addition; it is "both at once".',
      },
      goal: {
        zh: '让 OUT 等于 A 且 B。',
        en: 'Make OUT equal A AND B.',
      },
      hint: {
        zh: 'A 接与门的上输入，B 接下输入。',
        en: 'Wire A to the gate’s first input, B to the second.',
      },
      lesson: {
        zh: '“与”对应集合的交集：两个条件同时成立。',
        en: '"AND" is the intersection of two conditions: both must hold.',
      },
    },
    {
      id: 'm4',
      chapter: 1,
      inputs: ['a', 'b'],
      outputs: ['out1'],
      ticks: 8,
      limits: { or: 1 },
      budget: 3,
      par: { cost: 2, delay: 1 },
      sample: { a: '00111100', b: '01010101' },
      ref: refs.or,
      solution: {
        parts: [['g', 'or', 4, 2]],
        wires: [
          ['a', 0, 'g', 0],
          ['b', 0, 'g', 1],
          ['g', 0, 'out1', 0],
        ],
      },
      title: { zh: '或门', en: 'Either One' },
      brief: {
        zh: '或门在任意一个输入为 1 时输出 1。注意它和“异或”的差别：两个都是 1 时，或门仍然输出 1。',
        en: 'An OR gate outputs 1 when either input is 1. Watch the difference from XOR: with both inputs 1, OR still outputs 1.',
      },
      goal: { zh: '让 OUT 等于 A 或 B。', en: 'Make OUT equal A OR B.' },
      hint: { zh: '把两个输入都接到或门上。', en: 'Wire both inputs into the OR gate.' },
      lesson: {
        zh: '“或”是并集：只要有一个条件成立就算成立。',
        en: '"OR" is the union: one condition is enough.',
      },
    },
    {
      id: 'm5',
      chapter: 1,
      inputs: ['a', 'b'],
      outputs: ['out1'],
      ticks: 8,
      limits: { and: 2, or: 1, not: 1, xor: 0 },
      budget: 9,
      par: { cost: 7, delay: 3 },
      sample: { a: '01101001', b: '00111100' },
      ref: refs.xor,
      solution: {
        parts: [
          ['and1', 'and', 3, 1],
          ['or1', 'or', 3, 3],
          ['not1', 'not', 5, 1],
          ['and2', 'and', 6, 2],
        ],
        wires: [
          ['a', 0, 'and1', 0],
          ['b', 0, 'and1', 1],
          ['a', 0, 'or1', 0],
          ['b', 0, 'or1', 1],
          ['and1', 0, 'not1', 0],
          ['or1', 0, 'and2', 0],
          ['not1', 0, 'and2', 1],
          ['and2', 0, 'out1', 0],
        ],
      },
      title: { zh: '异或，但没有异或门', en: 'XOR Without XOR' },
      brief: {
        zh: '异或的意思是“不同为 1，相同为 0”。这一关不给你异或门，只能用与、或、非把它推出来。',
        en: 'XOR means "1 when different, 0 when the same". No XOR gate here — derive it from AND, OR and NOT.',
      },
      goal: {
        zh: '用至多 2 个与门、1 个或门、1 个非门实现 A 异或 B。',
        en: 'Build A XOR B with at most 2 AND, 1 OR and 1 NOT.',
      },
      hint: {
        zh: '先问：什么时候应该亮？至少一个 1，但排除“两个都是 1”。',
        en: 'Ask when it should light: at least one 1, but exclude "both are 1".',
      },
      lesson: {
        zh: '异或 = (A 或 B) 且 非(A 且 B)。复杂门都可以由基本门组合出来。',
        en: 'XOR = (A OR B) AND NOT (A AND B). Any gate can be built from the basics.',
      },
    },
    {
      id: 'm6',
      chapter: 2,
      inputs: ['a', 'b'],
      outputs: ['out1', 'out2'],
      ticks: 8,
      limits: { and: 2, or: 1, not: 1, split: 1, xor: 0 },
      budget: 11,
      par: { cost: 8, delay: 3 },
      sample: { a: '00111100', b: '01101001' },
      ref: refs.half,
      solution: {
        parts: [
          ['and1', 'and', 3, 1],
          ['or1', 'or', 3, 3],
          ['split1', 'split', 4, 1],
          ['not1', 'not', 5, 1],
          ['and2', 'and', 6, 2],
        ],
        wires: [
          ['a', 0, 'and1', 0],
          ['b', 0, 'and1', 1],
          ['a', 0, 'or1', 0],
          ['b', 0, 'or1', 1],
          ['and1', 0, 'split1', 0],
          ['split1', 0, 'not1', 0],
          ['split1', 1, 'out2', 0],
          ['or1', 0, 'and2', 0],
          ['not1', 0, 'and2', 1],
          ['and2', 0, 'out1', 0],
        ],
      },
      labels: {
        out1: { zh: '和 S', en: 'Sum S' },
        out2: { zh: '进位 C', en: 'Carry C' },
      },
      title: { zh: '半加器', en: 'Half Adder' },
      brief: {
        zh: '两个比特相加：和位 S 是异或，进位 C 是与。两个输出都要对。',
        en: 'Adding two bits: the sum S is XOR, the carry C is AND. Both outputs must be right.',
      },
      goal: {
        zh: 'OUT1 输出和位、OUT2 输出进位。没有异或门，用上一关的结构。',
        en: 'OUT1 is the sum, OUT2 the carry. No XOR gate; reuse the structure from the last level.',
      },
      hint: {
        zh: '进位同时要送到 OUT2 和“取反”那一路，一个门输出只能接一根线——用分线器。',
        en: 'The carry feeds both OUT2 and the inversion branch. One output port takes one wire — use a splitter.',
      },
      lesson: {
        zh: '半加器是“抽象”的第一步：把一个功能封成一个可复用的结构。',
        en: 'A half adder is your first abstraction: a function wrapped into a reusable structure.',
      },
    },
    {
      id: 'm7',
      chapter: 3,
      inputs: ['a'],
      outputs: ['out1'],
      ticks: 8,
      limits: { delay: 1 },
      budget: 3,
      par: { cost: 2, delay: 1 },
      sample: { a: '11001010' },
      ref: refs.delay,
      solution: {
        parts: [['d', 'delay', 4, 2]],
        wires: [
          ['a', 0, 'd', 0],
          ['d', 0, 'out1', 0],
        ],
      },
      title: { zh: '延迟一拍', en: 'One Tick Late' },
      brief: {
        zh: '延迟器把这一拍的输入留到下一拍输出。电路第一次有了“过去”。',
        en: 'A delay part holds this tick’s input until the next tick. The circuit now has a past.',
      },
      goal: {
        zh: '让 OUT 比 A 慢一拍：第一拍输出 0，之后输出上一拍的 A。',
        en: 'Make OUT one tick behind A: 0 on the first tick, then the previous A.',
      },
      hint: {
        zh: 'A → 延迟器 → OUT。',
        en: 'A → delay → OUT.',
      },
      lesson: {
        zh: '时序电路 = 组合逻辑 + 记忆。没有记忆，就没有“上一拍”。',
        en: 'Sequential logic = combinational logic + memory. Without memory there is no "previous tick".',
      },
    },
    {
      id: 'm8',
      chapter: 3,
      inputs: ['a', 'b'],
      outputs: ['out1'],
      ticks: 8,
      limits: { dff: 1, and: 2, or: 1, not: 1, split: 1 },
      budget: 15,
      par: { cost: 13, delay: 3 },
      sample: { a: '11001100', b: '10101010' },
      ref: refs.latch,
      solution: {
        parts: [
          ['and1', 'and', 3, 1],
          ['not1', 'not', 3, 3],
          ['and2', 'and', 4, 3],
          ['or1', 'or', 5, 2],
          ['dff1', 'dff', 6, 2],
          ['split1', 'split', 7, 2],
        ],
        wires: [
          ['a', 0, 'and1', 0],
          ['b', 0, 'and1', 1],
          ['a', 0, 'not1', 0],
          ['not1', 0, 'and2', 0],
          ['dff1', 0, 'and2', 1],
          ['and1', 0, 'or1', 0],
          ['and2', 0, 'or1', 1],
          ['or1', 0, 'split1', 0],
          ['split1', 0, 'out1', 0],
          ['split1', 1, 'dff1', 0],
        ],
      },
      title: { zh: '记住它', en: 'Hold That' },
      brief: {
        zh: '当 A=1 时把 B 记下来；A=0 时保持上一次的输出。状态只在“允许”时改变，这就是锁存器。',
        en: 'When A is 1, store B; when A is 0, keep the previous output. State changes only when allowed — that is a latch.',
      },
      goal: {
        zh: '用 1 个 DFF 搭一个门控锁存器：OUT 在 A=1 时跟随 B，A=0 时保持不变。',
        en: 'Build a gated latch with one DFF: OUT follows B while A is 1, and holds when A is 0.',
      },
      hint: {
        zh: 'DFF 的 D 端 = (A 且 B) 或 (非 A 且 Q)。Q 要同时喂给输出和这个式子。',
        en: 'DFF’s D = (A AND B) OR (NOT A AND Q). Q feeds both the output and that expression.',
      },
      lesson: {
        zh: '记忆不是“存起来”这么简单：要有一个反馈回路，把输出送回输入。',
        en: 'Memory is not storage; it is a feedback loop that feeds the output back into the input.',
      },
    },
    {
      id: 'm9',
      chapter: 3,
      inputs: ['a'],
      outputs: ['out1'],
      ticks: 8,
      limits: { dff: 1, xor: 1, split: 1 },
      budget: 13,
      par: { cost: 10, delay: 1 },
      sample: { a: '10110010' },
      ref: refs.toggle,
      solution: {
        parts: [
          ['dff1', 'dff', 4, 2],
          ['split1', 'split', 5, 2],
          ['xor1', 'xor', 6, 2],
        ],
        wires: [
          ['dff1', 0, 'split1', 0],
          ['split1', 0, 'out1', 0],
          ['split1', 1, 'xor1', 0],
          ['a', 0, 'xor1', 1],
          ['xor1', 0, 'dff1', 0],
        ],
      },
      title: { zh: '来一个 1 就翻面', en: 'Toggle on One' },
      brief: {
        zh: '输出只有两种状态：0 和 1。每来一个 1，就在两者之间翻转一次。',
        en: 'The output has two states. Every 1 flips it to the other one.',
      },
      goal: {
        zh: '用 1 个 DFF 做翻转器：A=1 时下一拍翻转，A=0 时保持。',
        en: 'Build a toggle with one DFF: a 1 flips the next tick, a 0 holds.',
      },
      hint: {
        zh: 'D 端 = Q 异或 A：A=1 时 D 等于 Q 的反面。',
        en: 'D = Q XOR A: when A is 1, D is the opposite of Q.',
      },
      lesson: {
        zh: '这就是状态机：状态 = Q，转移 = D。',
        en: 'This is a state machine: state = Q, transition = D.',
      },
    },
    {
      id: 'm10',
      chapter: 4,
      inputs: ['a'],
      outputs: ['out1'],
      ticks: 8,
      limits: { dff: 1, and: 1 },
      budget: 8,
      par: { cost: 7, delay: 2 },
      sample: { a: '01101110' },
      ref: refs.pair,
      solution: {
        parts: [
          ['dff1', 'dff', 4, 2],
          ['and1', 'and', 5, 2],
        ],
        wires: [
          ['a', 0, 'dff1', 0],
          ['dff1', 0, 'and1', 0],
          ['a', 0, 'and1', 1],
          ['and1', 0, 'out1', 0],
        ],
      },
      title: { zh: '连续两个 1', en: 'Two In A Row' },
      brief: {
        zh: '只有当前是 1、上一拍也是 1 时才输出 1。需要一个 DFF 记住上一拍的输入。',
        en: 'Output 1 only when this tick is 1 and the previous tick was also 1. One DFF remembers the previous input.',
      },
      goal: {
        zh: 'OUT 在 A 连续两拍为 1 的第二拍亮起。',
        en: 'OUT lights on the second tick of any two consecutive 1s.',
      },
      hint: {
        zh: 'OUT = A 且 Q，Q 是上一拍的 A。',
        en: 'OUT = A AND Q, where Q is the previous A.',
      },
      lesson: {
        zh: '“历史”只需要一位：一个 DFF 就能让你看见上一拍。',
        en: 'History can be one bit: a single DFF lets you see the previous tick.',
      },
    },
    {
      id: 'm11',
      chapter: 4,
      inputs: ['a'],
      outputs: ['out1'],
      ticks: 10,
      limits: { dff: 2, and: 2, not: 1, split: 1 },
      budget: 19,
      par: { cost: 16, delay: 4 },
      sample: { a: '0101101010' },
      ref: refs.seq101,
      solution: {
        parts: [
          ['dff1', 'dff', 4, 1],
          ['split1', 'split', 5, 1],
          ['dff2', 'dff', 4, 3],
          ['not1', 'not', 5, 3],
          ['and1', 'and', 6, 2],
          ['and2', 'and', 7, 2],
        ],
        wires: [
          ['a', 0, 'dff1', 0],
          ['a', 0, 'and1', 0],
          ['dff1', 0, 'split1', 0],
          ['split1', 0, 'dff2', 0],
          ['split1', 1, 'not1', 0],
          ['dff2', 0, 'and2', 1],
          ['not1', 0, 'and1', 1],
          ['and1', 0, 'and2', 0],
          ['and2', 0, 'out1', 0],
        ],
      },
      title: { zh: '认出 101', en: 'Spot the 101' },
      brief: {
        zh: '序列识别是状态机的经典题：当前是 1、上一拍是 0、上上拍是 1，三个条件同时成立才输出 1。',
        en: 'Sequence detection is the classic state-machine problem: current 1, previous 0, the one before that 1 — all three at once.',
      },
      goal: {
        zh: '每当最近三拍正好是 1、0、1 时，OUT 输出 1。',
        en: 'OUT is 1 exactly on the tick that completes the pattern 1, 0, 1.',
      },
      hint: {
        zh: '两个 DFF 串起来就是 Q1（上一拍）和 Q2（上上拍）。',
        en: 'Chain two DFFs to get Q1 (previous) and Q2 (the one before).',
      },
      lesson: {
        zh: '状态机不是“记住整段历史”，而是记住“走到哪一步了”。',
        en: 'A state machine does not remember the whole history — only which step it is on.',
      },
    },
    {
      id: 'm12',
      chapter: 4,
      inputs: ['a', 'b'],
      outputs: ['out1', 'out2'],
      ticks: 8,
      limits: { and: 3, or: 2, not: 2, split: 2 },
      budget: 14,
      par: { cost: 8, delay: 3 },
      sample: { a: '00111100', b: '01101001' },
      ref: refs.half,
      preset: {
        parts: [
          ['and1', 'and', 3, 1],
          ['or1', 'or', 3, 3],
          ['split1', 'split', 4, 1],
          ['not1', 'not', 5, 1],
          ['and2', 'and', 6, 2],
        ],
        wires: [
          ['a', 0, 'and1', 0],
          ['b', 0, 'and1', 1],
          ['a', 0, 'or1', 0],
          ['b', 0, 'or1', 1],
          ['and1', 0, 'split1', 0],
          ['split1', 0, 'not1', 0],
          ['or1', 0, 'out2', 0],
          ['or1', 0, 'and2', 0],
          ['not1', 0, 'and2', 1],
          ['and2', 0, 'out1', 0],
        ],
      },
      solution: {
        parts: [
          ['and1', 'and', 3, 1],
          ['or1', 'or', 3, 3],
          ['split1', 'split', 4, 1],
          ['not1', 'not', 5, 1],
          ['and2', 'and', 6, 2],
        ],
        wires: [
          ['a', 0, 'and1', 0],
          ['b', 0, 'and1', 1],
          ['a', 0, 'or1', 0],
          ['b', 0, 'or1', 1],
          ['and1', 0, 'split1', 0],
          ['split1', 0, 'not1', 0],
          ['split1', 1, 'out2', 0],
          ['or1', 0, 'and2', 0],
          ['not1', 0, 'and2', 1],
          ['and2', 0, 'out1', 0],
        ],
      },
      labels: {
        out1: { zh: '和 S', en: 'Sum S' },
        out2: { zh: '进位 C', en: 'Carry C' },
      },
      title: { zh: '修一台坏掉的半加器', en: 'Fix the Half Adder' },
      brief: {
        zh: '这台半加器的和位是对的，进位却错了：A=0、B=1 时它也说有进位。电路已经摆好，只需要改接线。',
        en: 'The sum works but the carry is wrong: with A=0, B=1 it still reports a carry. The circuit is built — only the wiring is wrong.',
      },
      goal: {
        zh: '找出接错的那根线，让 OUT2 只在 A、B 都是 1 时为 1。',
        en: 'Find the wrong wire so OUT2 is 1 only when both A and B are 1.',
      },
      hint: {
        zh: '看看 OUT2 现在接的是谁：它应该接“两个都是 1”的那一路。',
        en: 'Look at what OUT2 is connected to. It should come from the "both are 1" branch.',
      },
      lesson: {
        zh: '调试不是重写：先定位第一个不对的拍子，再顺着它往回找。',
        en: 'Debugging is not rewriting: find the first wrong tick, then trace backwards.',
      },
    },
  ];

  const CHAPTERS = [
    {
      id: 1,
      title: { zh: '组合逻辑', en: 'Combinational logic' },
      note: { zh: '输出只看当前输入', en: 'Output depends on the current input only' },
    },
    {
      id: 2,
      title: { zh: '组合进阶', en: 'Building blocks' },
      note: { zh: '把小电路拼成功能', en: 'Compose small circuits into a function' },
    },
    {
      id: 3,
      title: { zh: '时序与记忆', en: 'Time and memory' },
      note: { zh: '电路开始有“上一拍”', en: 'The circuit gets a past' },
    },
    {
      id: 4,
      title: { zh: '状态与调试', en: 'State and debugging' },
      note: { zh: '记住历史，定位错误', en: 'Remember history, locate faults' },
    },
  ];

  const SANDBOX = {
    id: 'sandbox',
    ticks: 12,
    inputs: ['a', 'b'],
    outputs: ['out1', 'out2'],
    title: { zh: '沙盒', en: 'Sandbox' },
    brief: {
      zh: '没有题目，也没有预算。改输入波形，随便搭：计数器、密码锁、小游戏。',
      en: 'No target, no budget. Edit the input patterns and build whatever: counters, locks, tiny games.',
    },
  };

  /* ------------------------------- cases --------------------------------- */

  function makeCase(level, a, b, name) {
    const input = { a, b };
    return {
      name,
      a,
      b,
      expected: level.ref(input),
    };
  }

  function buildCases(level) {
    const sampleA = bits(level.sample.a);
    const sampleB = level.sample.b ? bits(level.sample.b) : sampleA.map(() => 0);
    const cases = [makeCase(level, sampleA, sampleB, 'sample')];
    const random = rng(hash(level.id));
    for (let i = 0; i < 6; i += 1) {
      const a = seq(level.ticks, () => (random() < 0.5 ? 1 : 0));
      const b = level.inputs.includes('b')
        ? seq(level.ticks, () => (random() < 0.5 ? 1 : 0))
        : a.map(() => 0);
      cases.push(makeCase(level, a, b, `hidden-${i + 1}`));
    }
    return cases;
  }

  const levels = LEVELS.map((level) => ({ ...level, cases: buildCases(level) }));

  const byId = (id) => levels.find((l) => l.id === id) || null;

  return { chapters: CHAPTERS, levels, sandbox: SANDBOX, byId, bits, refs };
});
