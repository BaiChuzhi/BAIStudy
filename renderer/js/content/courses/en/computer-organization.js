'use strict';

/**
 * courses/en/computer-organization.js — Computer Organisation (English edition)
 *
 * Same five chapters and the same code as the Chinese edition
 * (`courses/computer-organization.js`); the prose is translated, not rewritten.
 */

(function (root) {
  const course = {
    id: 'computer-organization-en',
    lang: 'en',
    title: 'Computer Organisation',
    subtitle: 'From transistors up to the cache',
    tagline:
      'Adders, pipelines and caches taken apart one layer at a time — every claim worked out before it is believed.',
    level: 'Foundation',
    icon: 'sliders',
    accent: 'amber',
    hours: 7,
    chapters: [
      {
        id: 'co-gates',
        title: 'From Transistors to Logic Gates',
        lead: 'Turning a physical switch into the mathematical object true/false is where a machine that computes begins.',
        blocks: [
          {
            t: 'p',
            text: 'A phone chip holds tens of billions of switches, each either conducting or not. That pile of two-state devices decodes video, does floating-point arithmetic and runs large models. The translation in between is one step: read the two states as 0 and 1, then define an algebra for combining them. The whole first half of computer organisation follows from that step.',
          },
          { t: 'h', text: 'Why binary' },
          {
            t: 'p',
            text: 'Decimal asks a device to distinguish ten stable levels and to leave enough margin between neighbours. Voltage drifts with temperature, supply and process variation, so ten levels get squeezed together and a little noise turns a 7 into an 8. Binary needs only high and low, giving a far larger noise margin: ==two-state devices are the cheapest and the most noise-tolerant==. Not a mathematical preference — a conclusion from circuit cost.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Binary weights and bit operations',
            code: `#include <stdio.h>

int main(void) {
    unsigned x = 0xB4u;                /* 180 = 1011 0100 */
    for (int i = 7; i >= 0; i--) {
        printf("%d", (x >> i) & 1u);   /* shift each bit down to position 0 */
    }
    printf(" = %u\\n", x);
    printf("bit3 = %u, low nibble = %u, x>>2 = %u\\n",
           (x >> 3) & 1u, x & 0x0Fu, x >> 2);
    return 0;
}`,
          },
          {
            t: 'p',
            text: 'The loop walks from the highest bit down: `x >> i` moves bit i to the bottom, AND with 1 wipes the rest, and what remains is that bit. Right shift divides by a power of two, left shift multiplies, AND masks. ==These are the operations the hardware performs== — except the hardware does 32 or 64 bits in parallel, so one loop in software is one bank of gates in silicon.',
          },
          { t: 'h', text: 'A transistor is just a switch' },
          {
            t: 'p',
            text: 'Apply voltage to the gate of a MOSFET and the source-drain channel conducts; remove it and the channel opens. A voltage-controlled switch. Pair complementary devices — PMOS above, NMOS below — and a high input turns the top one off and the bottom one on, pulling the output to ground; a low input does the opposite and connects the output to the supply. That is a CMOS inverter. ==In steady state one transistor is always off, so static power is nearly zero==; the cost is charging and discharging gate capacitance on every transition, which grows with frequency.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'NOT, AND and OR built only from NAND',
            code: `#include <stdio.h>

static int nand(int a, int b) { return !(a && b); }

int main(void) {
    int v[2] = {0, 1};
    printf("a b | not | and | or\\n");
    for (int i = 0; i < 2; i++) {
        for (int j = 0; j < 2; j++) {
            int a = v[i], b = v[j];
            int notA = nand(a, a);
            int andAB = nand(nand(a, b), nand(a, b));
            int orAB = nand(nand(a, a), nand(b, b));
            printf("%d %d |  %d  |  %d  | %d\\n", a, b, notA, andAB, orAB);
        }
    }
    return 0;
}`,
          },
          {
            t: 'p',
            text: '`nand(a, a)` feeds the same value twice and the NAND degenerates to NOT; AND is "NAND then invert"; OR comes from De Morgan: invert both inputs and NAND. ==NAND is functionally complete==, so a single gate type builds any combinational circuit — which is why it is the smallest cell in a standard-cell library and the most used.',
          },
          { t: 'h', text: 'Simplification is not an aesthetic issue' },
          {
            t: 'p',
            text: 'One logic function has infinitely many expressions, and the form decides how many gates are needed. More gates mean more area, longer delay and more power, so synthesis tools keep applying Boolean identities to cancel terms. The workhorse is De Morgan’s law: inverting `a & b` as a whole equals `~a | ~b` — inversion turns AND into OR and OR into AND, effectively changing the gate shape for free.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Exhaustively checking De Morgan',
            code: `#include <stdio.h>

int main(void) {
    int bad = 0;
    for (int a = 0; a < 256; a++) {
        for (int b = 0; b < 256; b++) {
            int lhs = ~(a & b) & 0xFF;
            int rhs = (~a | ~b) & 0xFF;
            if (lhs != rhs) bad++;
        }
    }
    printf("mismatch = %d\\n", bad);   /* exhaustive over 8 bits: expect 0 */
    return 0;
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Gate delay is the unit of every later chapter',
            text: 'In a modern process an inverter delays about ten-something picoseconds, AND/OR slightly more, XOR roughly double because it needs a dozen transistors. No need to memorise the numbers, but remember one rule: ==delay accumulates along the critical path==. How many gate levels a path has sets how fast that circuit can run — chapter 4 pipelines and chapter 5 hit times both follow from it.',
          },
        ],
        takeaways: [
          'Binary uses two voltage levels with the widest noise margin, the common floor of all digital circuits.',
          'NAND is functionally complete: AND, OR, NOT and any combinational logic can be built from it alone.',
          'Circuit delay adds up gate by gate along the critical path, and that number caps the clock frequency.',
        ],
      },
      {
        id: 'co-sequential',
        title: 'Combinational and Sequential Logic',
        lead: 'Combinational logic computes but cannot remember; add a clock and a flip-flop and the circuit gains state.',
        blocks: [
          {
            t: 'p',
            text: 'Once AND, OR and NOT exist, the first thing to want is addition. The adder is the cleanest example: it flattens the seemingly serial process of carrying into one sheet of gates, and it exposes the boundary of combinational logic — it computes and forgets. Whether a circuit can remember the previous result decides whether it is a calculator or a computer.',
          },
          { t: 'h', text: 'From half adder to full adder' },
          {
            t: 'p',
            text: 'Adding two single bits gives a sum bit and a carry bit: that is a half adder, sum via XOR and carry via AND. It cannot accept a carry from the bit below, so it only works for the least significant bit. Considering three inputs — two addends and a carry-in — gives a full adder, and chaining those adds multi-bit numbers.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'The Boolean form of a full adder',
            code: `#include <stdio.h>

/* at least two of the three inputs are 1 -> carry out */
static int full_adder(int a, int b, int cin, int *cout) {
    int half = a ^ b;
    *cout = (a & b) | (cin & half);
    return half ^ cin;
}

int main(void) {
    for (int a = 0; a < 2; a++) {
        for (int b = 0; b < 2; b++) {
            for (int c = 0; c < 2; c++) {
                int co, s = full_adder(a, b, c, &co);
                printf("%d + %d + %d = %d%d\n", a, b, c, co, s);
            }
        }
    }
    return 0;
}`,
          },
          {
            t: 'p',
            text: 'The carry line is a majority vote: `a & b` covers both addends being 1, `cin & half` covers exactly one addend plus a carry-in. ==A full adder’s delay sits in the carry, not the sum== — the sum must wait for the carry to settle, and that carry waits for the one below, link by link.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'The carry chain of an 8-bit ripple adder',
            code: `def ripple_add(a, b, bits=8):
  carry, out, trace = 0, 0, []
  for i in range(bits):
    ai, bi = (a >> i) & 1, (b >> i) & 1
    s = ai ^ bi ^ carry
    carry = (ai & bi) | (carry & (ai ^ bi))
    out |= s << i
    trace.append(carry)
  return out & 0xFF, carry, trace

sum8, cout, trace = ripple_add(0b1011_0110, 0b0100_1101)
print(sum8, cout, trace)
print(ripple_add(0xFF, 0x01)[:2])   # the carry ripples to the top bit`,
          },
          {
            t: 'p',
            text: '`trace` records the carry out of every bit — the propagation history of the carry chain. Adding 1 to all ones makes it 1 the whole way, showing that the top bit waits for every lower bit: ==ripple-carry delay grows linearly with width==. A 32-bit adder wired that way would spend dozens of gate levels on one addition; real circuits use carry lookahead to compute carries in parallel and bring delay down to logarithmic.',
          },
          { t: 'h', text: 'Combinational logic cannot hold anything' },
          {
            t: 'p',
            text: 'An accumulator needs "the previous result plus this input"; a counter needs to know where it got to. Neither is a function of the current inputs. Feed the output back into the input and the circuit gains two stable states, holding one bit: bistable. A latch is level-controlled, letting input through while enabled; a flip-flop samples only on a clock edge. The latter analyses more cleanly and is the common choice.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'A rising-edge triggered D flip-flop',
            code: `#include <stdio.h>

typedef struct {
    int q;          /* current output */
    int last_clk;   /* clock level seen last time */
} DFF;

/* update only on a rising edge, hold otherwise */
void tick(DFF *f, int d, int clk) {
    if (!f->last_clk && clk) f->q = d;
    f->last_clk = clk;
}

int main(void) {
    DFF f = {0, 0};
    int seq[] = {1, 1, 0, 0, 1};
    for (int i = 0; i < 5; i++) {
        tick(&f, seq[i], 0);   /* low: D moves, Q holds */
        tick(&f, seq[i], 1);   /* rising edge: D is latched into Q */
        printf("d=%d q=%d\n", seq[i], f->q);
    }
    return 0;
}`,
          },
          {
            t: 'p',
            text: 'Two `tick` calls model one clock period: while the clock is low, data propagates and settles through the combinational logic, and the rising edge latches it. That rule splits time in two: ==data must be stable for a while before the edge (setup time) and stay stable after it (hold time)==, otherwise the sampled value is undefined.',
          },
          {
            t: 'table',
            head: ['Dimension', 'Combinational', 'Sequential'],
            rows: [
              ['Output depends on', 'Current inputs only', 'Current inputs and past state'],
              ['Contains storage', 'No', 'Flip-flops or latches'],
              ['Clock', 'Independent', 'Advanced by a common clock'],
              [
                'Typical parts',
                'Adders, decoders, multiplexers',
                'Registers, counters, state machines',
              ],
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Metastability is not theoretical',
            text: 'If data changes right at the clock edge, a flip-flop may sit at a level that is neither 0 nor 1 for an unpredictable time before falling randomly to one side — metastability. Signals crossing clock domains must pass through two flip-flops; one is not enough, because the failure probability, though exponentially small with time, is non-zero. Two stages turn it into an acceptable rate.',
          },
        ],
        takeaways: [
          'In a full adder the carry decides the delay, and ripple carry grows linearly with width.',
          'Sequential outputs depend on current inputs and past state, held by flip-flops sampling on a clock edge.',
          'Data must meet setup before the edge and hold after it, or the sampled value becomes metastable.',
        ],
      },
      {
        id: 'co-data-repr',
        title: 'Data Representation and Arithmetic',
        lead: 'The same 0s and 1s read as an integer, a negative number or a fraction give completely different answers.',
        blocks: [
          {
            t: 'p',
            text: 'Hardware only adds in binary, yet real numbers come signed and fractional. Giving each kind its own circuit would multiply the die area and force a separate datapath per operation. The most elegant compromise in computer organisation lets negatives and fractions share one adder, moving the question "how should these bits be read" from the circuit into software.',
          },
          { t: 'h', text: 'Two’s complement: making subtraction disappear' },
          {
            t: 'p',
            text: 'The most obvious negative representation is sign-magnitude: top bit as sign, the rest as magnitude. It has two zeros, and the adder must compare signs before deciding whether to add or subtract. Ones’ complement halves that trouble but still has two zeros. Two’s complement makes a negative equal to invert-then-add-one, so ==subtraction can go straight to the adder==.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Two’s complement is wraparound at the low end',
            code: `#include <stdio.h>

int main(void) {
    for (int v = -4; v <= 3; v++) {
        unsigned char u = (unsigned char)v;   /* only the low 8 bits */
        printf("v=%3d  low 4 bits=%d%d%d%d\n", v,
               (u >> 3) & 1, (u >> 2) & 1, (u >> 1) & 1, u & 1);
    }
    printf("-1 low 8 bits = 0x%02X\n", (unsigned char)-1);
    return 0;
}`,
          },
          {
            t: 'p',
            text: 'The low eight bits of `-1` are `1111 1111`: invert to all zeros, add one, and you are back at 1. Equivalently, `-1` is what `0 - 1` gives modulo 256. ==Adding n-bit two’s complement numbers is addition modulo 2ⁿ==, the carry out of bit n is simply dropped, and subtraction needs no separate circuit. It also explains the range −2ⁿ⁻¹ … 2ⁿ⁻¹−1: zero occupies one non-negative slot, so negatives outnumber positives by one.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Addition, subtraction and overflow detection',
            code: `#include <stdio.h>
#include <stdint.h>

/* 8-bit two's complement add: both operands disagree with the result in sign */
int add_overflow(int8_t a, int8_t b, int8_t *r) {
    *r = (int8_t)((uint8_t)a + (uint8_t)b);
    return ((a ^ *r) & (b ^ *r)) < 0;
}

int main(void) {
    int8_t cases[][2] = {{127, 1}, {-128, -1}, {100, -30}, {-5, 5}};
    for (int i = 0; i < 4; i++) {
        int8_t r;
        int ovf = add_overflow(cases[i][0], cases[i][1], &r);
        printf("%4d + %5d = %6d  overflow=%d\n",
               cases[i][0], cases[i][1], r, ovf);
    }
    return 0;
}`,
          },
          {
            t: 'p',
            text: 'The test is two XORs: if the top bits of `a ^ r` and `b ^ r` are both 1, both operands differ in sign from the result, which means the sign bit was flipped by the carry. `< 0` borrows the sign bit as a boolean and saves a shift. ==Two’s complement addition silently wraps on overflow==, and in C doing that to a signed value is undefined behaviour, so either compute through unsigned intermediates or check the sign bit after every addition.',
          },
          { t: 'h', text: 'Floating point: the range fixed point cannot cover' },
          {
            t: 'p',
            text: 'Fixed point pins the radix point in place, so the range follows from the bit count. Covering both 10⁻³⁸ and 10³⁸ would need a hundred-odd bits, most of them wasted on precision nobody asked for. Floating point switches to scientific notation: a significand times a power of two, the point sliding with the exponent. IEEE 754 single precision uses 1 sign bit, 8 exponent bits and 23 fraction bits; ==the exponent is stored with a bias of 127 so hardware can compare it as an unsigned integer==, and the leading 1 is implicit, giving 24 bits of precision.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Splitting a float into its three fields',
            code: `#include <stdio.h>
#include <string.h>

int main(void) {
    float f = -12.75f;
    unsigned bits;
    memcpy(&bits, &f, sizeof bits);        /* type punning; do not cast pointers */

    unsigned sign = bits >> 31;
    unsigned exp = (bits >> 23) & 0xFFu;
    unsigned frac = bits & 0x7FFFFFu;
    double mant = 1.0 + frac / 8388608.0;  /* 2^23, restoring the implicit 1 */

    printf("sign=%u exp=%u frac=0x%06X\n", sign, exp, frac);
    printf("value = %s%.5f * 2^%d\n", sign ? "-" : "", mant, (int)exp - 127);
    return 0;
}`,
          },
          {
            t: 'p',
            text: '12.75 = 1100.11₂ = 1.10011₂ × 2³, so the exponent stores 3 + 127 = 130 and the fraction pads 10011 with zeros. Each field owns one thing: sign decides direction, exponent the magnitude, fraction the significant digits. ==Precision comes from the fraction width, range from the exponent width, and the two can be traded independently== — which is both why floating point is flexible and why it is inexact.',
          },
          {
            t: 'table',
            head: ['Format', 'Sign', 'Exponent', 'Fraction', 'Bias', 'Decimal digits'],
            rows: [
              ['half', '1', '5', '10', '15', '≈ 3'],
              ['float', '1', '8', '23', '127', '≈ 7'],
              ['double', '1', '11', '52', '1023', '≈ 16'],
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: '0.1 + 0.2 is not 0.3',
            text: '0.1 is a repeating fraction in binary, so single precision stores the nearest representable value. Sum a million of those errors and two quantities that are equal in mathematics compare unequal. Compare floats with a tolerance (epsilon); for money use integer cents or decimal fixed point — never a float.',
          },
        ],
        takeaways: [
          'n-bit two’s complement addition is addition modulo 2ⁿ; the adder handles subtraction, and the range is −2ⁿ⁻¹ … 2ⁿ⁻¹−1.',
          'Overflow is when the sign bits of (a ^ r) and (b ^ r) are both 1 — operands and result disagree in sign.',
          'IEEE 754 stores a biased exponent and an implicit leading 1, trading precision against range.',
        ],
      },
      {
        id: 'co-cpu',
        title: 'The CPU: Fetch, Decode, Execute',
        lead: 'One add travels from memory through the ALU and back, marshalling seven or eight units and a set of control signals on the way.',
        blocks: [
          {
            t: 'p',
            text: 'The previous chapters built an adder, registers and memory, but they are still loose parts. The CPU fetches instructions in order, works out what each one wants, steers the right units, and repeats billions of times. First how one instruction completes in a single cycle, then how a pipeline keeps several in flight.',
          },
          { t: 'h', text: 'The five steps of an instruction' },
          {
            t: 'p',
            text: 'Fetch reads the instruction at the address in the program counter (PC); decode splits out the opcode and register numbers; execute hands the work to the ALU; memory reads or writes data; write-back stores the result in a register. A set of control signals strings the five together, and they are translated from the opcode — every instruction added to the ISA means one more opcode the controller must recognise.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'An execution loop for load / add / store only',
            code: `#include <stdio.h>
enum { OP_LOAD, OP_ADD, OP_STORE, OP_HALT };
typedef struct { int op, rd, rs, rt, imm; } Insn;

int main(void) {
    Insn prog[] = {
        {OP_LOAD, 1, 0, 0, 10},   /* r1 = mem[10] */
        {OP_LOAD, 2, 0, 0, 14},   /* r2 = mem[14] */
        {OP_ADD,  3, 1, 2, 0},    /* r3 = r1 + r2 */
        {OP_STORE, 0, 3, 0, 18},  /* mem[18] = r3 */
        {OP_HALT, 0, 0, 0, 0},
    };
    int reg[4] = {0}, mem[32] = {0};
    mem[10] = 7, mem[14] = 35;
    for (int pc = 0; prog[pc].op != OP_HALT; pc++) {
        Insn in = prog[pc];
        if (in.op == OP_LOAD) reg[in.rd] = mem[in.imm];
        else if (in.op == OP_ADD) reg[in.rd] = reg[in.rs] + reg[in.rt];
        else if (in.op == OP_STORE) mem[in.imm] = reg[in.rs];
    }
    printf("r3 = %d, mem[18] = %d\n", reg[3], mem[18]);
    return 0;
}`,
          },
          {
            t: 'p',
            text: '`prog` is the instruction memory, `pc` the program counter, those `if`s the decoder. Real hardware slices 32 bits into fields — R-type and I-type split them differently, and the opcode decides which — but the meaning is the same. Two choices dominate the datapath: whether the ALU’s second operand comes from a register or an immediate, and whether write-back takes the ALU result or the loaded word. ==Control signals are really setting the direction of every multiplexer in the datapath==: `ALUSrc` and `MemtoReg` are exactly those two switches.',
          },
          {
            t: 'table',
            head: ['Instruction', 'RegWrite', 'ALUSrc', 'MemRead', 'MemWrite', 'MemtoReg'],
            rows: [
              ['add rd, rs, rt', '1', '0', '0', '0', '0'],
              ['load rd, off(rs)', '1', '1', '1', '0', '1'],
              ['store rt, off(rs)', '0', '1', '0', '1', '—'],
              ['beq rs, rt, label', '0', '0', '0', '0', '—'],
            ],
          },
          { t: 'h', text: 'Pipelining: five stations for five steps' },
          {
            t: 'p',
            text: 'A single-cycle clock must fit the slowest instruction. `load` walks fetch, decode, address, memory and write-back, while `add` never touches memory yet waits out the whole period: ==the clock is set by the slowest path and fast instructions waste the difference==. A pipeline splits the five steps into five stations with registers between them, so different stages of different instructions run at once. It raises throughput; the latency of one instruction does not change at all.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Cycles and speedup for a five-stage pipeline',
            code: `def cycles(n_insn, stages=5, stalls=0):
  fill = stages - 1            # extra cycles to fill the pipeline
  return n_insn + fill + stalls

for n in (1, 10, 100, 1000):
  single = n * 5                # single cycle: 5 ticks per instruction
  pipe = cycles(n)
  print(f"n={n:5d} single={single:5d} pipeline={pipe:5d} speedup={single / pipe:.2f}")`,
          },
          { t: 'h', text: 'Hazards and bubbles' },
          {
            t: 'p',
            text: 'With enough instructions the ratio of `5n` to `n + 4` approaches 5 — the ideal speedup — but the four fill cycles are fixed cost, so short programs get slower. Reality adds three kinds of hazard. Structural: two stages want the same unit, solved by duplicating it. Data: the next instruction needs a result not yet written back, solved by forwarding the ALU output straight across. Control: a branch leaves the next address unknown. The nastiest is load-use: the loaded word arrives at the end of the memory stage, and the very next instruction needs it at the start of execute — too late even for forwarding, so one bubble is inserted.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'How many bubbles a load-use hazard costs',
            code: `#include <stdio.h>

/* data is ready at the end of lw's 4th cycle; gap = unrelated instructions between */
int bubbles(int gap) {
    int data_ready = 4;
    int use_ex = 4 + gap;          /* the consumer's execute stage starts here */
    int need = data_ready - use_ex + 1;
    return need > 0 ? need : 0;
}

int main(void) {
    for (int gap = 0; gap <= 3; gap++) {
        printf("gap=%d bubbles=%d cycles\n", gap, bubbles(gap));
    }
    int n = 100, stalls = (n / 5) * bubbles(0);
    printf("100 instructions + %d bubbles, CPI = %.2f\n", stalls, (n + stalls) / (double)n);
    return 0;
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'A mispredicted branch flushes the pipeline',
            text: 'Whether a branch is taken is often known only in the execute stage, by which time two more instructions have been fetched. Guess wrong and they must be flushed and refetched: two cycles lost. Branch prediction pushes accuracy above 95% precisely to avoid that, but a prediction is still a probability — worst-case latency must be budgeted as a misprediction.',
          },
        ],
        takeaways: [
          'The instruction cycle is fetch, decode, execute, memory, write-back, with control signals translated from the opcode.',
          'A five-stage pipeline approaches a speedup of 5, raising throughput while per-instruction latency stays the same.',
          'Load-use hazards cannot be forwarded and need a bubble; a mispredicted branch flushes the pipeline.',
        ],
      },
      {
        id: 'co-memory',
        title: 'The Memory Hierarchy and Caches',
        lead: 'Registers take one cycle, main memory two hundred; the 199 in between are what a cache exists to fill.',
        blocks: [
          {
            t: 'p',
            text: 'An `add` needs one clock cycle; a main-memory access costs about 200 CPU cycles. If every instruction waited on memory, the widest arithmetic unit would idle. The memory hierarchy fills that gap with a ladder of stores — registers, cache, main memory, SSD — each level larger, cheaper per byte and slower than the one above. The cache is the level that matters most.',
          },
          { t: 'h', text: 'SRAM and DRAM' },
          {
            t: 'p',
            text: 'SRAM stores a bit in six transistors and holds it as long as power is on, running at CPU speed but costing a lot of area per bit. DRAM stores a bit as one transistor plus one capacitor; the charge leaks, so it must be refreshed every few tens of milliseconds, and reading is destructive — the value has to be written back. Caches are SRAM, main memory is DRAM: ==every level of the hierarchy trades capacity for speed==.',
          },
          {
            t: 'table',
            head: ['Dimension', 'SRAM', 'DRAM'],
            rows: [
              ['Devices per bit', '6 transistors', '1 transistor + 1 capacitor'],
              ['Refresh', 'Not needed', 'Every few tens of ms'],
              ['Read', 'Non-destructive', 'Destructive, needs write-back'],
              ['Access latency', '≈ 1 ns', '≈ 50–100 ns'],
              ['Typical use', 'Caches, register files', 'Main memory'],
            ],
          },
          { t: 'h', text: 'Locality: the only reason a cache works' },
          {
            t: 'p',
            text: 'Caches work because memory access is not random. Temporal locality: data used just now is likely to be used again soon — loop variables, function arguments. Spatial locality: addresses near one already used are likely next — walking an array in order, executing instructions in sequence. The cache chops memory into fixed-size blocks and moves a whole block at a time (a cache line, usually 64 bytes), which cashes in spatial locality; keeping the block around cashes in temporal locality.',
          },
          {
            t: 'p',
            text: 'An effective address splits into three fields: the offset picks the byte within the block, the index picks the set, and the tag confirms which block it is. In a direct-mapped cache every memory block can sit in exactly one place, so comparing a single tag decides a hit — the simplest comparator and control logic of all.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Direct mapping: extracting tag / index / offset',
            code: `#include <stdio.h>

int main(void) {
    const int line = 64;      /* 64-byte blocks */
    const int sets = 128;     /* 128 sets */
    unsigned addr = 0x1F3A4u;

    int offset = addr % line;
    int index = (addr / line) % sets;
    int tag = addr / line / sets;

    printf("addr=0x%05X -> tag=0x%X index=%d offset=%d\n",
           addr, tag, index, offset);
    printf("block base = 0x%05X\n", (tag * sets + index) * line);
    return 0;
}`,
          },
          {
            t: 'p',
            text: 'The three fields are just levels of one division: the offset takes the low 6 bits (2⁶ = 64), the index the next 7 (2⁷ = 128), and everything above is the tag. Hardware never divides — dividing by a power of two is a shift, modulo is an AND. ==The data a cache actually holds is sets × block size==, and every way also stores a tag, a valid bit and a dirty bit; that overhead grows linearly with the number of sets and has to be counted in the area budget.',
          },
          {
            t: 'p',
            text: 'The weakness of direct mapping is conflict: two blocks used together that share an index evict each other even while much of the cache is empty. Set associativity widens each set to N ways, so a block may go in any way of its set and lookups compare N tags in parallel; fully associative has a single set where anything fits, at the cost of comparators and area growing with N. The write policy is the other fork: write-through sends every write to memory, simple but traffic-heavy; write-back holds the dirty line until eviction, and ==write-back merges many writes into one memory transfer, which is why it is the default==.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Lookup and replacement in a two-way set',
            code: `#include <stdio.h>

typedef struct { unsigned tag; int valid; } Way;

/* hit returns the way index; a miss returns -1 and installs the line */
int access(Way *w, int *next, unsigned tag) {
    for (int i = 0; i < 2; i++)
        if (w[i].valid && w[i].tag == tag) return i;
    int v = *next;
    *next = 1 - v;                        /* alternate, so neither way starves */
    w[v].tag = tag, w[v].valid = 1;
    return -1;
}

int main(void) {
    Way set[2] = {{0, 0}, {0, 0}};
    int next = 0;
    unsigned trace[] = {0x10, 0x30, 0x10, 0x50};
    for (int i = 0; i < 4; i++)
        printf("tag=0x%02X -> %s\n", trace[i],
               access(set, &next, trace[i]) >= 0 ? "hit" : "miss");
    return 0;
}`,
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Hit rate: row order versus column order',
            code: `def hit_rate(n, order):
  line = 16                      # one cache line holds 16 ints
  seen, hit = set(), 0
  for i in range(n):
    for j in range(n):
      addr = i * n + j if order == 'row' else j * n + i
      blk = addr // line
      if blk in seen:
        hit += 1
      else:
        seen.add(blk)
  return hit / (n * n)

print(f"row {hit_rate(64, 'row'):.0%}  column {hit_rate(64, 'col'):.0%}")`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Fix the access order first',
            text: 'Walking a 1024×1024 int matrix by rows keeps consecutive elements in the same line — a hit rate near 100%. Walking by columns jumps 4 KB per element, so nearly every access opens a fresh line. Same loop count, ten times the runtime: not an algorithmic complexity problem but a stride problem. Reorder memory access before reaching for instruction-level tricks.',
          },
        ],
        takeaways: [
          'SRAM (6 transistors, no refresh) builds caches; DRAM (1 transistor + 1 capacitor, refreshed, destructive reads) builds main memory.',
          'Direct mapping splits the address into tag / index / offset; capacity is sets × block size, and tags and flags cost area too.',
          'Set associativity eases conflicts with N parallel tag comparisons; write-back merges many writes into one memory transfer.',
        ],
      },
      // __CHAPTERS__
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
