'use strict';

/**
 * courses/computer-organization.js — 计算机组成原理（基础 · 7 学时）
 *
 * 内容数据，不是 UI 文案：每门课一个文件，由渲染层直接消费，走
 * renderer/js/catalog.js 那条先例（数据内联在 JS 里，不进 i18n 字典）。
 *
 * 结构遵循 docs/courses-content-schema.md：
 *   - 块是扁平判别式数组，t 只取 p / h / code / list / note / table；
 *   - 行内标记只有 **强调**、==结论==、`代码` 三种，且不嵌套；
 *   - 每段代码 8–24 行，两种语言分工明确：C 讲位级与硬件语义，
 *     Python 讲计数、调度与命中率，都能独立看懂。
 *
 * 章节顺序即学习顺序：器件与门 → 组合/时序 → 数据表示 → CPU → 存储层次。
 * 文中的延迟、容量、位宽都是数量级，用来比较相对关系，不是具体型号的规格。
 */
(function (root) {
  const course = {
    id: 'computer-organization',
    title: '计算机组成原理',
    subtitle: '从晶体管一路搭到缓存',
    tagline: '把加法器、流水线和缓存一层层拆开，每个结论都自己算一遍再相信。',
    level: '基础',
    icon: 'sliders',
    accent: 'jade',
    hours: 7,
    chapters: [
      /* ------------------------------ 第 1 章 ------------------------------ */
      {
        id: 'co-gates',
        title: '从晶体管到逻辑门',
        lead: '把「开关」这种物理器件变成「真 / 假」这种数学对象，是整台机器能算数的起点。',
        blocks: [
          {
            t: 'p',
            text: '手机芯片里塞着上百亿个开关，每个开关只有导通和截止两种状态。这样一堆只能表示两种状态的器件，最后却能解码视频、做浮点运算、跑大模型。中间的翻译只有一步：把开关的两种状态解释成 0 和 1，再用一套代数规则规定它们如何组合。计算机组成原理的整个上半场，都是从这一步推出来的。',
          },
          { t: 'h', text: '为什么偏偏是二进制' },
          {
            t: 'p',
            text: '十进制要求器件区分十个稳定的电平，而且相邻电平之间要留出足够的判别余量。电压会随温度、供电和工艺偏差漂移，十级电平的间距被压得很窄，一点噪声就把 7 读成 8。二进制（binary）只要区分高、低两档，噪声容限（noise margin）大得多，==两种状态的器件最便宜，也最抗干扰==。这不是数学上的偏好，是电路成本算出来的结论。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '二进制的权重与位操作',
            code: `#include <stdio.h>

int main(void) {
    unsigned x = 0xB4u;                /* 180 = 1011 0100 */
    for (int i = 7; i >= 0; i--) {
        printf("%d", (x >> i) & 1u);   /* 从高位到低位逐位取出 */
    }
    printf(" = %u\\n", x);
    printf("bit3 = %u, 低 4 位 = %u, x>>2 = %u\\n",
           (x >> 3) & 1u, x & 0x0Fu, x >> 2);
    return 0;
}`,
          },
          {
            t: 'p',
            text: '循环从最高位往最低位走：`x >> i` 把第 i 位挪到最低位，再与 1 做按位与（AND），其余位被抹掉，剩下的就是这一位。右移相当于除以 2 的幂，左移相当于乘，与运算相当于取掩码。==位运算就是硬件在做的事，只是硬件一次并行处理 32 位或 64 位==，软件里的一层循环，在电路里是一片并排的门。',
          },
          { t: 'h', text: '晶体管只是一个开关' },
          {
            t: 'p',
            text: '金属氧化物半导体场效应管（MOSFET）在栅极上加电压，源漏之间就导通，撤掉电压就断开，本质上是一个电控开关。把一对互补的管子串起来——上面 PMOS、下面 NMOS——输入高时上面的关、下面的开，输出被拉到地；输入低时反过来，输出接到电源，这就是 CMOS 反相器（inverter）。==稳态下总有一个管子是关断的，所以 CMOS 的静态功耗几乎为零==；代价是每次翻转都要给栅极电容充放电，频率越高越费电。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '只用 NAND 搭出 NOT、AND、OR',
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
            text: '`nand(a, a)` 让两个输入相同，与非就退化成非；与门是「与非之后再取非」；或门靠德摩根定律换成「两个输入各自取反再与非」。==与非门是功能完备的（functionally complete）==，只用这一种门就能搭出任何组合逻辑，所以标准单元库里它面积最小、用得最多。',
          },
          { t: 'h', text: '化简不是审美问题' },
          {
            t: 'p',
            text: '同一个逻辑功能可以写成无数种表达式，写成什么样直接决定要几个门。门多意味着面积大、延迟长、功耗高，所以综合工具会反复套用布尔恒等式把项消掉。最常用的是德摩根定律（De Morgan’s laws）：`a & b` 整体取反，等价于 `~a | ~b`；取反可以把与变成或，也可以把或变成与，等于免费换一次门的形状。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '穷举验证德摩根定律',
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
    printf("mismatch = %d\\n", bad);   /* 8 位全枚举，结果应为 0 */
    return 0;
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '门延迟是后面所有性能讨论的单位',
            text: '先进工艺下一个反相器的延迟约十几皮秒，与门、或门略高，异或门要十几个管子、延迟翻倍。这些数字不必背，但要记住一条：==延迟沿关键路径累加==。一条路径上有多少级门，就决定了这块电路最快能跑多快，第四章的流水线和第五章的命中时间都从这条规矩推出来。',
          },
        ],
        takeaways: [
          '二进制用两个电平表示信息，噪声容限最大，是所有数字电路的共同底座。',
          '与非门功能完备，只用它就能搭出与、或、非以及任意组合逻辑。',
          '电路延迟按关键路径上的门级数累加，这个数字决定最高时钟频率。',
        ],
      },

      /* ------------------------------ 第 2 章 ------------------------------ */
      {
        id: 'co-sequential',
        title: '组合逻辑与时序逻辑',
        lead: '组合逻辑只会算，不会记；加上时钟和触发器，电路才开始有状态。',
        blocks: [
          {
            t: 'p',
            text: '会做与或非之后，第一件想做的事就是算加法。加法器是最干净的例子：它把「多位进位」这个看似串行的过程摊成一张门电路，也第一次暴露出组合逻辑的边界——算完就忘，没有任何记忆。能不能记住上一步的结果，决定了电路是计算器还是计算机。',
          },
          { t: 'h', text: '从半加器到全加器' },
          {
            t: 'p',
            text: '两个 1 位相加，结果是一位和加一位进位，这就是半加器（half adder）：和用异或（XOR），进位用与。它没法接收低一位传来的进位，所以只能算最低位。把三个输入——两个加数和一个进位输入——一起考虑，才是全加器（full adder），多路串起来才能算多位数。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '全加器的布尔表达式',
            code: `#include <stdio.h>

/* 三个输入里至少两个为 1 就产生进位 */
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
                printf("%d + %d + %d = %d%d\\n", a, b, c, co, s);
            }
        }
    }
    return 0;
}`,
          },
          {
            t: 'p',
            text: '进位那行是一次多数表决：`a & b` 覆盖两个加数都为 1，`cin & half` 覆盖「其中一个加数为 1 且进位进来」。==全加器的延迟不在和，而在进位==——和要等进位定下来，而进位又要等低一位的进位，一环扣一环。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '8 位行波进位的进位链',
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
print(ripple_add(0xFF, 0x01)[:2])   # 进位一路传到最高位`,
          },
          {
            t: 'p',
            text: '`trace` 记录每一位的出位进位，就是这条进位链（carry chain）的传播记录。全 1 加 1 时它一路为 1，说明最高位要等前面每一位都算完才能定，==行波进位的延迟与位宽成正比==。32 位加法器若真这样串，一个加法就吃掉几十级门；实际电路用超前进位（carry lookahead）并行推算各位进位，把延迟压到对数级。',
          },
          { t: 'h', text: '组合逻辑记不住东西' },
          {
            t: 'p',
            text: '累加器要「上次的结果再加这次输入」，计数器要记住自己数到几，这些都不是当前输入的函数。把输出接回输入形成反馈环路，电路就出现两个稳定状态，能存住一个位，这叫双稳态（bistable）。锁存器（latch）用电平控制何时接受输入，触发器（flip-flop）只在时钟边沿采样；后者时序好分析，也更常用。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '边沿触发的 D 触发器',
            code: `#include <stdio.h>

typedef struct {
    int q;          /* 当前输出 */
    int last_clk;   /* 上次采样到的时钟电平 */
} DFF;

/* 只在上升沿更新，其余时刻保持 */
void tick(DFF *f, int d, int clk) {
    if (!f->last_clk && clk) f->q = d;
    f->last_clk = clk;
}

int main(void) {
    DFF f = {0, 0};
    int seq[] = {1, 1, 0, 0, 1};
    for (int i = 0; i < 5; i++) {
        tick(&f, seq[i], 0);   /* 低电平：D 在变，Q 不动 */
        tick(&f, seq[i], 1);   /* 上升沿：把 D 打进 Q */
        printf("d=%d q=%d\\n", seq[i], f->q);
    }
    return 0;
}`,
          },
          {
            t: 'p',
            text: '两次 `tick` 模拟一个时钟周期：低电平期间数据在组合逻辑里传播、稳定下来，上升沿那一瞬间才被打进触发器。这条规矩把时间切成两半：==数据必须在边沿之前稳定一段时间（建立时间，setup time），并在边沿之后继续保持（保持时间，hold time）==，否则采到的值无法确定。',
          },
          {
            t: 'table',
            head: ['维度', '组合逻辑', '时序逻辑'],
            rows: [
              ['输出由什么决定', '只看当前输入', '当前输入 + 过去的状态'],
              ['是否含存储元件', '不含', '含触发器或锁存器'],
              ['时钟', '不依赖', '由时钟统一推进'],
              ['典型部件', '加法器、译码器、多路选择器', '寄存器、计数器、状态机'],
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: '亚稳态不是理论问题',
            text: '数据若恰好在时钟边沿附近变化，触发器可能停在既非 0 也非 1 的中间电平，过一段不确定的时间才随机落到一边，这叫亚稳态（metastability）。跨时钟域的信号必须过两级触发器同步，只加一级仍有概率把亚稳态传下去；这个概率随可用时间指数下降，工程上靠多打一拍把它压到可接受范围。',
          },
        ],
        takeaways: [
          '全加器的进位决定延迟，行波进位加法器的延迟随位宽线性增长。',
          '时序逻辑的输出由当前输入和历史状态共同决定，状态靠触发器在时钟边沿采样。',
          '数据必须在边沿前满足建立时间、边沿后满足保持时间，否则会出现亚稳态。',
        ],
      },

      /* ------------------------------ 第 3 章 ------------------------------ */
      {
        id: 'co-data-repr',
        title: '数据表示与运算',
        lead: '同一串 0 和 1，解释成整数、负数还是小数，结果完全不同。',
        blocks: [
          {
            t: 'p',
            text: '硬件只会做二进制加法，可现实里的数有正有负、有整有零。给每种数都配一套专用电路，芯片面积会翻好几倍，还得为每种运算单独设计数据通路。组成原理里最漂亮的一次妥协，是让负数和小数都走同一个加法器，代价是把「这串位该怎么解释」的责任从电路推给了软件。',
          },
          { t: 'h', text: '补码：让减法消失' },
          {
            t: 'p',
            text: '最直白的负数表示是符号位加绝对值（原码，sign-magnitude）：最高位当符号，其余位当数值。它有两个零，加法器还得先比较符号再决定做加法还是减法。反码（ones’ complement）把这个麻烦减半，仍然有两个零。补码（two’s complement）让负数等于按位取反再加一，==减法因此可以直接交给加法器==。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '补码就是低位的环绕',
            code: `#include <stdio.h>

int main(void) {
    for (int v = -4; v <= 3; v++) {
        unsigned char u = (unsigned char)v;   /* 只看低 8 位 */
        printf("v=%3d  低 4 位=%d%d%d%d\\n", v,
               (u >> 3) & 1, (u >> 2) & 1, (u >> 1) & 1, u & 1);
    }
    printf("-1 的低 8 位 = 0x%02X\\n", (unsigned char)-1);
    return 0;
}`,
          },
          {
            t: 'p',
            text: '`-1` 的低 8 位是 `1111 1111`：取反得全零，再加一就回到 1。反过来看，`-1` 正是 `0 - 1` 在模 256 下的答案。==n 位补码的加法本质上是模 2ⁿ 的加法==，第 n 位以外的进位直接丢弃，减法不需要单独的电路。这也解释了为什么范围是 −2ⁿ⁻¹ 到 2ⁿ⁻¹−1：零占掉一个非负位置，负数比正数多一个。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '加法、减法和溢出判断',
            code: `#include <stdio.h>
#include <stdint.h>

/* 8 位补码加法：加数与结果异号，说明符号位被进位顶翻 */
int add_overflow(int8_t a, int8_t b, int8_t *r) {
    *r = (int8_t)((uint8_t)a + (uint8_t)b);
    return ((a ^ *r) & (b ^ *r)) < 0;
}

int main(void) {
    int8_t cases[][2] = {{127, 1}, {-128, -1}, {100, -30}, {-5, 5}};
    for (int i = 0; i < 4; i++) {
        int8_t r;
        int ovf = add_overflow(cases[i][0], cases[i][1], &r);
        printf("%4d + %5d = %6d  overflow=%d\\n",
               cases[i][0], cases[i][1], r, ovf);
    }
    return 0;
}`,
          },
          {
            t: 'p',
            text: '判断式只做两次异或：`a ^ r` 与 `b ^ r` 的最高位同时为 1，说明两个加数的符号都和结果相反，也就是符号位被进位顶翻。`< 0` 直接借符号位当布尔值，省掉一次右移。==补码加法溢出后结果会静默环绕（wrap around）==，而在 C 里对有符号数这样做属于未定义行为（undefined behavior），所以要么用无符号中间量，要么每次加法后显式检查符号位。',
          },
          { t: 'h', text: '浮点：定点覆盖不了的量程' },
          {
            t: 'p',
            text: '定点数（fixed point）把小数点钉死，表示范围由位数决定。要同时覆盖 10⁻³⁸ 和 10³⁸，定点得留上百位，精度又浪费在不需要的地方。浮点数（floating point）改成科学计数法：一个尾数（significand）乘上 2 的若干次幂，小数点位置随指数滑动。IEEE 754 单精度用 1 位符号、8 位阶码、23 位尾数，==阶码用偏置（bias）127 存成无符号数，硬件可以直接按无符号整数比大小==，尾数前面还隐含一个 1，实际精度是 24 位。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '把一个 float 拆成三段',
            code: `#include <stdio.h>
#include <string.h>

int main(void) {
    float f = -12.75f;
    unsigned bits;
    memcpy(&bits, &f, sizeof bits);        /* 类型双关，别用指针强转 */

    unsigned sign = bits >> 31;
    unsigned exp = (bits >> 23) & 0xFFu;
    unsigned frac = bits & 0x7FFFFFu;
    double mant = 1.0 + frac / 8388608.0;  /* 2^23，补回隐含的 1 */

    printf("sign=%u exp=%u frac=0x%06X\\n", sign, exp, frac);
    printf("value = %s%.5f * 2^%d\\n", sign ? "-" : "", mant, (int)exp - 127);
    return 0;
}`,
          },
          {
            t: 'p',
            text: '12.75 = 1100.11₂ = 1.10011₂ × 2³，阶码存 3 + 127 = 130，尾数把 10011 后面补零。三个字段各管一件事：符号决定正负，阶码决定数量级，尾数决定有效数字。==精度由尾数位数决定，范围由阶码位数决定，两者可以独立取舍==，这既是浮点比定点灵活的原因，也是它不精确的原因。',
          },
          {
            t: 'table',
            head: ['格式', '符号位', '阶码位', '尾数位', '偏置', '十进制有效位'],
            rows: [
              ['半精度 half', '1', '5', '10', '15', '约 3 位'],
              ['单精度 float', '1', '8', '23', '127', '约 7 位'],
              ['双精度 double', '1', '11', '52', '1023', '约 16 位'],
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: '0.1 + 0.2 不等于 0.3',
            text: '0.1 在二进制里是无限循环小数，单精度只能存最接近它的那个值。累加一百万次这样的误差，能大到让数学上相等的两个量比较结果不等。比较浮点要用差值小于容差（epsilon）；涉及金额时改用整数分或十进制定点，别拿 float 存钱。',
          },
        ],
        takeaways: [
          'n 位补码的加法就是模 2ⁿ 的加法，减法由加法器直接完成，范围是 −2ⁿ⁻¹ 到 2ⁿ⁻¹−1。',
          '溢出判据是 (a ^ r) & (b ^ r) 的符号位为 1，即两个加数与结果符号都相反。',
          'IEEE 754 的阶码用偏置表示，尾数隐含前导 1，精度与范围可以分别取舍。',
        ],
      },

      /* ------------------------------ 第 4 章 ------------------------------ */
      {
        id: 'co-cpu',
        title: 'CPU：取指译码执行',
        lead: '一条 add 从内存走到 ALU 再写回，中间要调动七八个部件和一组控制信号。',
        blocks: [
          {
            t: 'p',
            text: '前面几章造出了加法器、寄存器和存储器，但它们还是散件。CPU 要做的事是按顺序取出指令、看懂它想干什么、调动相应部件执行，然后把这个循环重复几十亿次。先看一条指令怎么在单周期里走完，再看流水线如何让多条指令同时在途。',
          },
          { t: 'h', text: '一条指令的五步' },
          {
            t: 'p',
            text: '取指（fetch）从程序计数器（PC, program counter）指向的地址读出指令；译码（decode）拆出操作码和寄存器编号；执行（execute）交给 ALU；访存（memory）读写数据；写回（write-back）把结果写进寄存器。串起这五步的是一组控制信号（control signal），它们由操作码翻译而来——指令集里每加一条指令，控制器就要多认一个操作码。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '只有 load / add / store 的执行循环',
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
    printf("r3 = %d, mem[18] = %d\\n", reg[3], mem[18]);
    return 0;
}`,
          },
          {
            t: 'p',
            text: '`prog` 就是指令存储器，`pc` 是程序计数器，那几条 `if` 就是译码器。真实硬件把 32 位切成字段，R 型与 I 型的位段划分不同，译码器靠操作码区分，这里用结构体代替位段，语义一样。数据通路上还有两个关键选择：ALU 的第二个操作数来自寄存器还是立即数，写回的值来自 ALU 还是数据存储器。==控制信号本质上是在给数据通路上的每个多路选择器设定方向==，`ALUSrc` 和 `MemtoReg` 就是这两个开关。',
          },
          {
            t: 'table',
            head: ['指令', 'RegWrite', 'ALUSrc', 'MemRead', 'MemWrite', 'MemtoReg'],
            rows: [
              ['add rd, rs, rt', '1', '0', '0', '0', '0'],
              ['load rd, off(rs)', '1', '1', '1', '0', '1'],
              ['store rt, off(rs)', '0', '1', '0', '1', '—'],
              ['beq rs, rt, label', '0', '0', '0', '0', '—'],
            ],
          },
          { t: 'h', text: '流水线：把五步拆成五站' },
          {
            t: 'p',
            text: '单周期的时钟周期必须容得下最慢的那条指令。`load` 要走完取指、译码、算地址、读内存、写回，而 `add` 根本用不到访存那一段，却也得陪着等满一整个周期，==时钟周期由最慢指令的关键路径决定，快指令的时间全被浪费==。流水线（pipeline）把五步拆成五个独立的站，站与站之间插寄存器，让不同指令的不同阶段同时进行。它提升的是吞吐量（throughput），单条指令的延迟（latency）一点没变。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '五级流水的周期数与加速比',
            code: `def cycles(n_insn, stages=5, stalls=0):
  fill = stages - 1            # 装满流水线的额外拍数
  return n_insn + fill + stalls

for n in (1, 10, 100, 1000):
  single = n * 5                # 单周期：每条指令 5 拍
  pipe = cycles(n)
  print(f"n={n:5d} 单周期={single:5d} 流水线={pipe:5d} 加速比={single / pipe:.2f}")`,
          },
          { t: 'h', text: '冒险与气泡' },
          {
            t: 'p',
            text: '指令数足够多时，`n + 4` 与 `5n` 的比值逼近 5，这就是理想加速比；但装满流水线的那 4 拍是固定开销，指令少时反而更慢。现实里还会撞上三类冒险（hazard）：结构冒险是两个阶段抢同一个部件，靠复制部件解决；数据冒险是后一条指令要用前一条还没写回的结果，靠转发（forwarding）把 ALU 输出直接接回去；控制冒险是碰到分支，不知道下一条该取哪里。最棘手的是 load-use：`lw` 读出的数据要到访存段末才有，紧接着的指令在执行段初就要用，转发线来不及，只能插一个气泡（bubble）。',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'load-use 冒险要停几拍',
            code: `#include <stdio.h>

/* 数据在 lw 的第 4 拍末可用；gap 是中间隔了几条无关指令 */
int bubbles(int gap) {
    int data_ready = 4;
    int use_ex = 4 + gap;          /* 使用者的执行段起始拍 */
    int need = data_ready - use_ex + 1;
    return need > 0 ? need : 0;
}

int main(void) {
    for (int gap = 0; gap <= 3; gap++) {
        printf("gap=%d 气泡=%d 拍\\n", gap, bubbles(gap));
    }
    int n = 100, stalls = (n / 5) * bubbles(0);
    printf("100 条指令 + %d 个气泡，CPI = %.2f\\n", stalls, (n + stalls) / (double)n);
    return 0;
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '猜错分支要清空流水线',
            text: '分支指令往往要到执行段才算得出跳不跳，此时后面已经取了两条指令，猜错就得清空（flush）重取，代价 2 拍。分支预测（branch prediction）把准确率做到 95% 以上，就是为了让这 2 拍尽量不发生；但预测再准也只是概率，最坏情况下的延迟仍要按猜错来算。',
          },
        ],
        takeaways: [
          '指令周期是取指、译码、执行、访存、写回五步，控制信号由操作码翻译得到。',
          '五级流水的理想加速比接近 5，提升的是吞吐量，单条指令延迟不变。',
          'load-use 冒险转发送不到，必须插一个气泡；分支猜错要清空流水线。',
        ],
      },

      /* ------------------------------ 第 5 章 ------------------------------ */
      {
        id: 'co-memory',
        title: '存储层次与缓存',
        lead: '寄存器 1 拍、主存 200 拍，中间这 199 拍靠缓存填平。',
        blocks: [
          {
            t: 'p',
            text: '一条 `add` 只要 1 个时钟周期，一次主存访问按 CPU 时钟算却要 200 拍左右。如果每条指令都得等内存，再宽的运算单元也只能空转。存储层次（memory hierarchy）用一串「越小越快、越大越慢」的存储器把差距填平：寄存器、缓存、主存、固态盘，越往下容量越大、每字节越便宜、延迟越高。缓存是其中最要紧的一层。',
          },
          { t: 'h', text: 'SRAM 与 DRAM' },
          {
            t: 'p',
            text: 'SRAM（static RAM，静态随机存储器）用 6 个晶体管存一位，只要不断电就一直保持，读写速度与 CPU 同频，但每比特占的面积大、成本高。DRAM（dynamic RAM，动态随机存储器）用 1 个晶体管加 1 个电容存一位，电荷会漏，必须每隔几十毫秒刷新（refresh），而且读出是破坏性的，读完得立刻写回。所以缓存用 SRAM，主存用 DRAM，==存储层次的每一层都在用容量换速度==。',
          },
          {
            t: 'table',
            head: ['维度', 'SRAM', 'DRAM'],
            rows: [
              ['每比特器件', '6 个晶体管', '1 个晶体管 + 1 个电容'],
              ['刷新', '不需要', '每几十毫秒一次'],
              ['读出', '非破坏性', '破坏性，读后要写回'],
              ['访问延迟', '约 1 纳秒', '约 50–100 纳秒'],
              ['典型用途', '缓存、寄存器堆', '主存'],
            ],
          },
          { t: 'h', text: '局部性：缓存能赢的唯一理由' },
          {
            t: 'p',
            text: '缓存能起作用，靠的是程序访问内存并不随机。时间局部性（temporal locality）：刚用过的数据很可能马上再用，循环变量、函数参数都是。空间局部性（spatial locality）：用过的地址附近很可能马上被用，顺序遍历数组、顺序执行指令都属于这种。缓存把内存切成固定大小的块，一次搬一整块（缓存行，cache line，常见 64 字节），就是在兑现空间局部性；把刚搬进来的块留着，是在兑现时间局部性。',
          },
          {
            t: 'p',
            text: '有效地址被拆成三段：块内偏移（offset）选块里的第几个字节，组索引（index）选哪一组，标记（tag）确认是不是同一个块。直接映射（direct mapped）缓存里，每个主存块只能落在唯一一个位置，所以只比较一个 tag 就能判定命中，比较器和控制逻辑都最简单。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '直接映射：拆出 tag / index / offset',
            code: `#include <stdio.h>

int main(void) {
    const int line = 64;      /* 块大小 64 字节 */
    const int sets = 128;     /* 128 组 */
    unsigned addr = 0x1F3A4u;

    int offset = addr % line;
    int index = (addr / line) % sets;
    int tag = addr / line / sets;

    printf("addr=0x%05X -> tag=0x%X index=%d offset=%d\\n",
           addr, tag, index, offset);
    printf("该块首地址=0x%05X\\n", (tag * sets + index) * line);
    return 0;
}`,
          },
          {
            t: 'p',
            text: '三段其实是同一套除法的不同层级：`offset` 取低 6 位（2⁶ = 64），`index` 取接下来 7 位（2⁷ = 128），剩下的高位全归 `tag`。硬件不做除法——除以 2 的幂就是右移，取模就是按位与。==缓存真正能存的数据量 = 组数 × 块大小==，此外每一路还要存 tag、有效位（valid bit）和脏位（dirty bit），这部分开销随组数线性增长，设计时必须算进面积。',
          },
          {
            t: 'p',
            text: '直接映射的弱点是冲突（conflict）：两个经常同时使用的块如果索引相同，就会互相把对方踢出去，哪怕缓存里还有大片空位。组相联（set associative）把每组扩成 N 路，一个块能放进组内任意一路，查找时并行比较 N 个 tag；全相联（fully associative）只有一个组，任何块都能放，代价是比较器和面积随 N 上涨。写策略是另一条分岔：写直达（write-through）每次写都同步写主存，简单但流量大；写回（write-back）只在脏行被替换时才写回，==写回把多次写合并成一次主存传输，是缓存的标准选择==。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '两路组相联的查找与替换',
            code: `#include <stdio.h>

typedef struct { unsigned tag; int valid; } Way;

/* 命中返回路号，缺失返回 -1 并装入 */
int access(Way *w, int *next, unsigned tag) {
    for (int i = 0; i < 2; i++)
        if (w[i].valid && w[i].tag == tag) return i;
    int v = *next;
    *next = 1 - v;                        /* 轮流替换，保证公平 */
    w[v].tag = tag, w[v].valid = 1;
    return -1;
}

int main(void) {
    Way set[2] = {{0, 0}, {0, 0}};
    int next = 0;
    unsigned trace[] = {0x10, 0x30, 0x10, 0x50};
    for (int i = 0; i < 4; i++)
        printf("tag=0x%02X -> %s\\n", trace[i],
               access(set, &next, trace[i]) >= 0 ? "命中" : "缺失");
    return 0;
}`,
          },
          {
            t: 'code',
            lang: 'python',
            title: '按行与按列遍历的命中率差',
            code: `def hit_rate(n, order):
  line = 16                      # 一个缓存行装 16 个 int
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

print(f"按行 {hit_rate(64, 'row'):.0%}  按列 {hit_rate(64, 'col'):.0%}")`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '先把访问顺序理顺',
            text: '遍历 1024×1024 的 int 矩阵，按行访问几乎每次都在同一条缓存行里，命中率接近 100%；按列访问每读一个元素就跨 4 KB，等于每次都要新开一行。同样的循环次数，耗时可以差十倍，这不是算法复杂度的问题，是步长（stride）的问题。优化循环时先调内存访问顺序，再考虑指令级技巧。',
          },
        ],
        takeaways: [
          'SRAM 用 6 个晶体管、不需要刷新，做缓存；DRAM 用 1 管 1 容、需刷新且读出破坏性，做主存。',
          '直接映射的地址拆成 tag / index / offset，容量 = 组数 × 块大小，tag 与标志位也算面积。',
          '组相联用 N 路并行比较缓解冲突，写回策略靠脏位把多次写合并成一次主存传输。',
        ],
      },
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
