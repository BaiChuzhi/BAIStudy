'use strict';

/**
 * courses/data-structures.js — 数据结构（基础 · 8 学时）
 *
 * 内容数据，不是 UI 文案：每门课一个文件，由渲染层直接消费，走
 * renderer/js/catalog.js 那条先例（数据内联在 JS 里，不进 i18n 字典）。
 *
 * 结构遵循 docs/courses-content-schema.md：
 *   - 块是扁平判别式数组，t 只取 p / h / code / list / note / table；
 *   - 行内标记只有 **强调**、==结论==、`代码` 三种，且不嵌套；
 *   - 每段代码 8–24 行，三种语言轮换（js / python / c），都必须能独立看懂。
 *
 * 章节顺序即学习顺序：线性结构 → 受限线性 → 散列 → 树 → 堆 → 图。
 * 复杂度结论一律带前提（平摊 / 期望 / 最坏），不带前提的说法没有意义。
 */
(function (root) {
  const course = {
    id: 'data-structures',
    title: '数据结构',
    subtitle: '把数据组织成可计算的结构',
    tagline: '从数组的连续内存讲到图的最短路，每个结论都配一段能跑通的代码。',
    level: '基础',
    icon: 'layers',
    accent: 'indigo',
    hours: 8,
    chapters: [
      /* ------------------------------ 第 1 章 ------------------------------ */
      {
        id: 'ds-array-list',
        title: '数组、链表与复杂度',
        lead: '同一批数据，换一种摆放方式，插入和查找的代价就差出一个量级。',
        blocks: [
          {
            t: 'p',
            text: '假设要存 100 万条记录，并且频繁按编号取第 k 条。直觉上链表插入便宜，应该用链表；真写下去会发现，按下标取数的代价决定了整个模块的形状。数组靠一次地址加法就跳到位，链表只能从头一步步数。先把这两种最基础的布局拆开看，再说明 O 记号到底在度量什么。',
          },
          { t: 'h', text: '连续内存上的地址算术' },
          {
            t: 'p',
            text: '数组（array）把元素排在一块连续内存里，第 i 个元素的地址是 `起始地址 + i × 元素大小`。这条式子意味着取任意下标只做一次乘加，与数组长度无关，所以按下标访问是常数时间。代价也来自同一块内存：在中间插入一个元素，后面所有元素都得往后挪一格，最坏 O(n)。',
          },
          {
            t: 'code',
            lang: 'js',
            title: '动态数组：满了就搬家',
            code: `class DynArray {
  constructor() {
    this.data = new Array(2);
    this.size = 0;
  }
  push(v) {
    if (this.size === this.data.length) this.grow();
    this.data[this.size++] = v;
  }
  grow() {
    const next = new Array(this.data.length * 2);
    for (let i = 0; i < this.size; i++) next[i] = this.data[i];
    this.data = next;
  }
}`,
          },
          {
            t: 'p',
            text: '容量用完时另开一块更大的内存，把旧元素搬过去，这就是动态数组（dynamic array）。单次 push 碰到扩容要搬 n 个元素，看似很贵，但把 n 次 push 的搬移总量加起来不超过 2n，平均到每次只有常数次。这种「个别操作很贵、整体平均便宜」的账叫==平摊复杂度（amortized complexity）==。',
          },
          { t: 'h', text: '链表：用指针换掉连续' },
          {
            t: 'p',
            text: '链表（linked list）把每个元素放进独立分配的节点，节点里除了值还存一个指向下一个节点的指针。内存不再需要连续，插入和删除只改两三个指针，不用搬数据；代价是失去地址算术，找第 k 个节点只能顺着指针走 k 步。每个节点还多出一个指针的开销，缓存局部性也差：节点散落在堆上，遍历时 CPU 很难预取。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '单链表原地反转',
            code: `typedef struct Node {
    int val;
    struct Node *next;
} Node;

Node *reverse(Node *head) {
    Node *prev = NULL;
    while (head) {
        Node *next = head->next;  /* 先存后继，断链后就找不回来了 */
        head->next = prev;
        prev = head;
        head = next;
    }
    return prev;
}`,
          },
          {
            t: 'p',
            text: '反转靠三个指针：`prev` 记住已经翻好的那一段，`head` 是当前节点，`next` 暂存后继。循环里把 `head->next` 改指 `prev`，断链之前必须已经存好 `next`，两行顺序写反就会丢掉后半条链。走完整条链，`prev` 停在原来的尾节点，它就是新头。',
          },
          {
            t: 'table',
            head: ['操作', '数组', '链表'],
            rows: [
              ['按下标访问', 'O(1)', 'O(n)'],
              ['尾部插入', 'O(1) 平摊', 'O(1)，需尾指针'],
              ['中间插入/删除', 'O(n)', 'O(1)，已知前驱'],
              ['查找某个值', 'O(n)', 'O(n)'],
              ['额外内存', '可能留空位', '每节点一个指针'],
            ],
          },
          {
            t: 'p',
            text: '平时说的「这个算法是 O(n)」，度量的是输入规模 n 变大时步数的==增长量级（order of growth）==，不是秒数。定义是：存在常数 c 和 n₀，使得 n > n₀ 时步数不超过 c·f(n)，就记作 O(f(n))。常数被吸收，所以 `3n + 100` 与 `n` 同阶，而 `n²/2` 终究比 `n log n` 长得快。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '验证倍增扩容的搬移总量',
            code: `def total_copies(n):
  copies, cap = 0, 1
  for i in range(n):
    if i == cap:          # 容量用完，扩到两倍并搬移
      copies += cap
      cap *= 2
  return copies

for n in (8, 16, 1024):
  print(n, total_copies(n), '上限 2n =', 2 * n)`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '最坏与平摊要分开说',
            text: '说「哈希表插入 O(1)」要补一句期望，说「动态数组 push O(1)」要补一句平摊。某一次 push 仍可能搬 n 个元素，对延迟敏感的回调（音频、渲染帧）要提前 reserve 容量，避开这次尖峰。省掉前提的复杂度结论，在代码评审里一定会被追问。',
          },
        ],
        takeaways: [
          '按下标访问数组是 O(1)，因为地址由 base + i × size 直接算出；链表做不到，必须走指针。',
          '倍增扩容的动态数组，n 次 push 的总搬移量小于 2n，单次 push 的平摊代价是 O(1)。',
          'O 记号比较增长量级，常数与低阶项被丢弃，3n + 100 与 n 同阶。',
        ],
      },

      /* ------------------------------ 第 2 章 ------------------------------ */
      {
        id: 'ds-stack-queue',
        title: '栈与队列',
        lead: '两个只有两三个方法的接口，撑起了表达式解析、撤销栈和几乎所有调度器。',
        blocks: [
          {
            t: 'p',
            text: '有一类问题只关心「最近」：编辑器的撤销、浏览器的后退、表达式里的括号配对、函数返回地址。它们的共同点是后发生的先处理。另一类只关心「先来先走」：打印任务、消息缓冲、BFS 的待访问节点。栈和队列把这两种顺序固定下来，接口很小，但顺序一旦定错，整个算法就错了。',
          },
          { t: 'h', text: '栈：只在一端动手' },
          {
            t: 'p',
            text: '栈（stack）只允许在一端插入和删除，这一端叫栈顶。==后进先出（LIFO, last in first out）==是它唯一的规则。用数组实现时，push 就是追加、pop 就是删末尾，两个操作都是 O(1)，不需要搬移；用链表实现则在头部插入删除，同样是 O(1)。',
          },
          {
            t: 'code',
            lang: 'js',
            title: '括号匹配：拿数组当栈',
            code: `const PAIRS = { ')': '(', ']': '[', '}': '{' };

function isBalanced(s) {
  const stack = [];
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
    } else if (PAIRS[ch]) {
      if (stack.pop() !== PAIRS[ch]) return false;
    }
  }
  return stack.length === 0;
}`,
          },
          {
            t: 'p',
            text: '三种失败情形都要覆盖：右括号来了但栈空，说明右括号多了；弹出的左括号类型不符，说明嵌套交叉（`([)]`）；扫完字符串栈非空，说明左括号多了。最后一项最容易漏——`"(("` 少了右括号，前两项都发现不了，只看循环体就会误判成合法。',
          },
          { t: 'h', text: '队列与环形缓冲区' },
          {
            t: 'p',
            text: '队列（queue）在尾部加入、在头部取出，==先进先出（FIFO）==。若用数组实现时每次都从下标 0 删除，后面所有元素要前移，出队变成 O(n)，队列一长就崩。解决办法是让头尾指针各自向前走，走到数组末尾就绕回开头，这块数组叫环形缓冲区（ring buffer）。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '固定容量的环形队列',
            code: `#define CAP 8
typedef struct {
    int buf[CAP];
    int head, tail, count;
} Ring;

int ring_push(Ring *q, int v) {
    if (q->count == CAP) return 0;       /* 满 */
    q->buf[q->tail] = v;
    q->tail = (q->tail + 1) % CAP;
    q->count++;
    return 1;
}

int ring_pop(Ring *q, int *out) {
    if (q->count == 0) return 0;         /* 空 */
    *out = q->buf[q->head];
    q->head = (q->head + 1) % CAP;
    q->count--;
    return 1;
}`,
          },
          {
            t: 'p',
            text: '取模让下标在末尾回到 0，队列看起来是无限延伸的，实际只在一个固定数组里打转。这里有个坑：头指针和尾指针相同时，既可能表示空也可能表示满，所以要么额外记 `count`，要么故意留一个空位。上面用 `count`，判断最直接，代价是多一个整数字段。',
          },
          { t: 'h', text: '单调队列：只留下还有机会赢的' },
          {
            t: 'p',
            text: '滑动窗口最大值最能说明队列的价值：数组长 n、窗口长 k，朴素做法每个窗口扫一遍是 O(nk)。观察是——一个数如果比它右边新来的数小，那么在新数离开窗口之前它都不可能成为最大值，可以永久丢掉。这个「从尾部淘汰更小候选」的动作正好用双端队列（deque）做，队列里下标对应的值保持==单调不增==。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '单调队列求滑动窗口最大值',
            code: `from collections import deque

def max_sliding_window(nums, k):
  dq, out = deque(), []      # dq 存下标，对应值从大到小
  for i, v in enumerate(nums):
    while dq and nums[dq[-1]] <= v:
      dq.pop()               # 比新来的小，永远赢不了，丢掉
    dq.append(i)
    if dq[0] <= i - k:
      dq.popleft()           # 队首滑出窗口
    if i >= k - 1:
      out.append(nums[dq[0]])
  return out

print(max_sliding_window([1, 3, -1, -3, 5, 3, 6, 7], 3))`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '每个下标只进出一次',
            text: '内层 while 看似嵌套，但每个下标最多入队一次、出队一次，整个循环是 O(n)。这种「元素进出各一次」的计数方式，是判断线性复杂度的常用手法，和上一章动态数组的平摊分析是同一个思路。',
          },
        ],
        takeaways: [
          '栈的 push/pop 都在同一端且为 O(1)；括号匹配要覆盖右括号多余、类型不符、左括号多余三种情形。',
          '数组队列从头删除会让出队退化成 O(n)，环形缓冲区用取模把它变回 O(1)。',
          '滑动窗口最大值用单调队列做到 O(n)，依据是更小且更靠左的候选永远不可能胜出。',
        ],
      },

      /* ------------------------------ 第 3 章 ------------------------------ */
      {
        id: 'ds-hash-table',
        title: '哈希表',
        lead: '把键直接算成一个位置，让查找从比较若干次变成期望一次。',
        blocks: [
          {
            t: 'p',
            text: '在 100 万条记录里按用户名查人，数组要扫一遍，平衡树要 log₂10⁶ ≈ 20 次比较。哈希表（hash table）把这两步都绕开：先用散列函数把键算成一个整数，再用它直接定位到桶。代价是元素之间没有顺序，范围查询和有序遍历都做不了——它换来的只有速度。',
          },
          { t: 'h', text: '散列函数' },
          {
            t: 'p',
            text: '散列函数（hash function）把任意键映射到固定范围内的整数。对字符串，常见写法是每个字符的编码累加、每步乘一个质数（Java 的 String.hashCode 用 31），得到 32 位整数再对桶数取模。要求只有两条：算得快，并且把键均匀摊到各个桶上；分布均匀时每个桶里的元素数接近 n/m。取下标前必须先处理负数——JS 的取模对负数返回负值，直接当数组下标会越界。',
          },
          {
            t: 'code',
            lang: 'js',
            title: '字符串散列与取桶',
            code: `function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0; // | 0 截成 32 位，溢出回绕
  }
  return h;
}

function bucketOf(str, capacity) {
  return Math.abs(hash(str)) % capacity;
}

console.log(bucketOf('linked-list', 16), bucketOf('hash-table', 16));`,
          },
          { t: 'h', text: '冲突处理' },
          {
            t: 'p',
            text: '桶数有限、键无限，两个不同的键算到同一个桶叫冲突（collision），无法避免，只能处理。两条路线：==链地址法（separate chaining）==让每个桶挂一条链表（元素多了可转红黑树），冲突的依次挂上去；==开放寻址法（open addressing）==不额外分配节点，冲突时按固定顺序探测表内下一个空位，直到找到空位或确认键不存在。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '开放寻址：线性探测插入',
            code: `#define CAP 16

typedef struct {
    int key, used;
} Slot;

int insert(Slot *t, int key) {
    int start = ((unsigned)key * 2654435761u) % CAP;  /* 乘法散列 */
    for (int probe = 0; probe < CAP; probe++) {
        int j = (start + probe) % CAP;                /* 线性探测 */
        if (!t[j].used) {
            t[j].key = key;
            t[j].used = 1;
            return j;
        }
    }
    return -1;                                        /* 表满 */
}`,
          },
          {
            t: 'p',
            text: '线性探测的查找必须沿和插入完全相同的探测序列走，碰到空位才能停下来说「不存在」；删除若直接清空，会把后面的元素挡在空位之后，查找提前终止就漏了。所以开放寻址的删除要写墓碑（tombstone）：查找时跳过，插入时可以复用。另一个后果是元素聚成连续块，探测长度变长，这是它比链地址法更容易被负载因子拖垮的原因。',
          },
          {
            t: 'table',
            head: ['维度', '链地址法', '开放寻址法'],
            rows: [
              ['冲突元素放哪', '桶后挂链表', '探测表内下一个空位'],
              ['内存形态', '每元素一个指针，动态分配', '全在表内，缓存友好'],
              ['删除', '直接摘链', '需要墓碑标记'],
              ['负载因子上限', '可以大于 1', '必须小于 1，通常 ≤ 0.75'],
              ['最坏情况', '全部冲突退化为 O(n)', '聚集后探测变长'],
            ],
          },
          { t: 'h', text: '负载因子与扩容' },
          {
            t: 'p',
            text: '负载因子（load factor）是已存元素数除以桶数，记作 α。α 越大冲突越多：开放寻址在 α 接近 1 时探测长度急剧上升，链地址法的平均查找长度也随 α 增长。所以实现里都设了阈值（Java 的 HashMap 是 0.75），一超过就扩容——桶数翻倍，然后==把所有元素重新散列到新表==，因为桶数变了，原来的下标全部失效。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '带扩容的最小哈希表',
            code: `class TinyMap:
  def __init__(self):
    self.cap = 8
    self.slots = [None] * self.cap
    self.n = 0

  def put(self, key, value):
    if (self.n + 1) / self.cap > 0.75:
      self._resize()
    i = abs(hash(key)) % self.cap
    while self.slots[i] and self.slots[i][0] != key:
      i = (i + 1) % self.cap
    if not self.slots[i]:
      self.n += 1
    self.slots[i] = (key, value)

  def _resize(self):
    old, self.cap, fresh = self.slots, self.cap * 2, [None] * (self.cap * 2)
    self.slots, self.n = fresh, 0
    for item in old:
      if item:
        self.put(*item)`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '扩容时的内存峰值',
            text: '扩容是一次性 O(n) 操作，平摊到每次插入仍是 O(1)。但老表和两倍大的新表会同时存在，内存峰值接近三倍表大小；在内存吃紧的进程里，更稳的做法是预分配足够大的桶数，或者用渐进式 rehash。',
          },
        ],
        takeaways: [
          '哈希表的期望 O(1) 依赖散列均匀；α 超过 0.75 后冲突显著变多，必须扩容。',
          '开放寻址删除要写墓碑，否则查找会在空位处提前终止，漏掉真实存在的键。',
          '扩容后桶数改变，所有元素的下标都要重算，不能直接搬表。',
        ],
      },

      /* ------------------------------ 第 4 章 ------------------------------ */
      {
        id: 'ds-tree-bst',
        title: '树与二叉搜索树',
        lead: '利用大小关系把候选集合一次次减半，但前提是树没有长歪。',
        blocks: [
          {
            t: 'p',
            text: '链表查找 O(n)，因为只能一个个走。如果数据本身有大小关系（学号、时间戳、字典序），就能把「往哪边走」变成一次比较：比当前节点小往左，大往右。每比较一次候选集合减半，查找从线性降到对数。二叉搜索树就是把这一想法固化成一条结构约束。',
          },
          { t: 'h', text: '先把树的词汇定清楚' },
          {
            t: 'p',
            text: '树（tree）由节点和父子关系组成，没有环。根节点（root）没有父节点，叶节点（leaf）没有子节点；节点的高度是它到最远叶子的边数，树高取根的高度；节点的深度是从根到它的边数。二叉树限制每个节点最多两个子节点，且左右不能交换——这不是排版习惯，BST 的语义完全依赖左右之分。',
          },
          { t: 'h', text: '二叉搜索树' },
          {
            t: 'p',
            text: 'BST 要求对任意节点，左子树里所有键都小于它，右子树里所有键都大于它。这条约束递归地保证了整棵树的中序遍历是升序。查找、插入、删除都沿一条从根到叶的路径走，代价是树高 h：理想情况 h = log₂n，最坏情况 h = n。',
          },
          {
            t: 'code',
            lang: 'js',
            title: '递归插入与查找',
            code: `function insert(node, key) {
  if (!node) return { key, left: null, right: null };
  if (key < node.key) node.left = insert(node.left, key);
  else if (key > node.key) node.right = insert(node.right, key);
  return node;
}

function find(node, key) {
  while (node) {
    if (key === node.key) return node;
    node = key < node.key ? node.left : node.right;
  }
  return null;
}`,
          },
          {
            t: 'p',
            text: '递归插入返回「这一层的子树根」，所以 `node.left = insert(node.left, key)` 既能往空位挂新节点，也能把没变化的旧子树原样传回。查找改成循环更省栈空间，走的比较路径完全相同：每次只看一边，整棵另一边被排除，这就是平均 O(log n) 的来源。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '迭代查找，无递归开销',
            code: `typedef struct Tree {
    int key;
    struct Tree *left, *right;
} Tree;

Tree *find(Tree *root, int key) {
    while (root && root->key != key) {
        root = key < root->key ? root->left : root->right;
    }
    return root;   /* NULL 表示不存在 */
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '有序插入会长成链表',
            text: '按升序依次插入会得到一条一直向右的链，树高等于 n，查找退化成 O(n)，和链表毫无区别。这不是实现 bug：BST 的形状完全由插入顺序决定，随机顺序才期望 log n。所以真实系统不会用裸 BST 存可能有序的数据。',
          },
          { t: 'h', text: '遍历：访问根的顺序' },
          {
            t: 'p',
            text: '深度优先有三种顺序，区别只在「什么时候访问根」：前序先根再左再右，中序先左再根再右，后序先左再右再根。中序对 BST 就是升序输出，这是验证 BST 性质最直接的方法。广度优先（层序）用队列，一层层往外扩。递归写法遇到深树会爆栈，所以中序通常用显式栈写。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '用显式栈做中序遍历',
            code: `def inorder(root):
  out, stack = [], []
  cur = root
  while cur or stack:
    while cur:                # 一路向左，沿途压栈
      stack.append(cur)
      cur = cur.left
    cur = stack.pop()
    out.append(cur.key)       # 左子树走完才访问根
    cur = cur.right           # 再转向右子树
  return out`,
          },
          {
            t: 'p',
            text: '退化问题只能靠平衡解决。AVL 树每次插入后旋转，保证左右子树高度差不超过 1，查找严格 O(log n)，代价是插入删除的旋转次数多。红黑树（red-black tree）放松到「最长路径不超过最短路径的两倍」，高度上界是 2·log₂(n+1)，查找仍是 O(log n)，而插入删除平均只需常数次旋转，所以标准库更偏爱它（C++ 的 `std::map`、Java 的 TreeMap）。',
          },
        ],
        takeaways: [
          'BST 的查找代价是树高 h：随机插入时期望 O(log n)，有序插入退化成 O(n)。',
          '中序遍历 BST 得到升序序列，可以直接用来验证 BST 是否合法。',
          '红黑树把树高上界锁在 2·log₂(n+1)，用更少的旋转换来对数级查找。',
        ],
      },

      /* ------------------------------ 第 5 章 ------------------------------ */
      {
        id: 'ds-heap',
        title: '堆与优先队列',
        lead: '不追求整体有序，只保证随时能拿到最值。',
        blocks: [
          {
            t: 'p',
            text: '很多场景反复只需要「当前最小（或最大）的那个」：调度器取最早截止的任务、Dijkstra 取距离最小的节点、合并 k 个有序文件。每次排序一遍是 O(n log n)，太贵；维护一个有序数组，插入又是 O(n)。堆（heap）把两者折中：插入和取最值都是 O(log n)，且不要求整体有序。',
          },
          { t: 'h', text: '完全二叉树可以直接放进数组' },
          {
            t: 'p',
            text: '二叉堆是一棵完全二叉树（complete binary tree）：除最后一层外都填满，最后一层从左往右连续填。这个形状不需要指针，直接放数组：下标 i 的左子节点是 `2i+1`，右子节点是 `2i+2`，父节点是 `(i-1)/2` 取整。因为形状连续，数组不留空洞，层序就是数组序。',
          },
          {
            t: 'code',
            lang: 'js',
            title: '最小堆的 push：上浮',
            code: `class MinHeap {
  constructor() {
    this.a = [];
  }
  push(v) {
    this.a.push(v);
    let i = this.a.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.a[parent] <= this.a[i]) break;
      [this.a[parent], this.a[i]] = [this.a[i], this.a[parent]];
      i = parent;
    }
  }
}`,
          },
          {
            t: 'p',
            text: '新元素先放到数组末尾，这保持了完全二叉树的形状，然后一路和父节点比较，比父节点小就交换，直到父节点不大于它或到达根。这条路径长度等于树高 log n，所以插入是 O(log n)。这个动作叫上浮（sift-up），也叫 swim；堆只保证父不大于子，所以兄弟之间没有任何顺序关系。',
          },
          { t: 'h', text: '下沉与建堆' },
          {
            t: 'p',
            text: '取走堆顶后把末尾元素挪到根部，形状仍然完整，但根可能比子节点大。此时做下沉（sift-down）：每次和较小的那个子节点交换，直到不大于任何子节点。为什么挑较小的子节点？因为换到较大的一边会立刻违反「父不大于子」，等于白换一次。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '下沉与原地建堆',
            code: `void sift_down(int *a, int n, int i) {
    for (;;) {
        int l = 2 * i + 1, r = l + 1, m = i;
        if (l < n && a[l] < a[m]) m = l;
        if (r < n && a[r] < a[m]) m = r;
        if (m == i) return;
        int t = a[i]; a[i] = a[m]; a[m] = t;
        i = m;
    }
}

void heapify(int *a, int n) {
    for (int i = n / 2 - 1; i >= 0; i--) sift_down(a, n, i);
}`,
          },
          {
            t: 'p',
            text: '建堆不从空堆一个个 push，而是从最后一个非叶节点 `n/2 - 1` 开始往回，对每个节点下沉一次。代价看似 O(n log n)，实际是 O(n)：高度为 h 的节点约有 n/2^(h+1) 个，每个最多下沉 h 层，求和 Σ h/2^h 收敛到常数 2，总代价约 2n。==建堆是 O(n)，不是 O(n log n)==。',
          },
          { t: 'h', text: 'Top-K' },
          {
            t: 'p',
            text: '从 100 万条数据里取最大的 10 个，全排序要 O(n log n)。改成维护一个大小为 k 的最小堆：新元素比堆顶小就直接丢，比堆顶大就替换堆顶并下沉。堆里始终是「目前见过的最大的 k 个」，堆顶是其中最小的那个，也就是准入门槛。整体 O(n log k)，k = 10 时基本是线性。',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Top-K：大小为 k 的最小堆',
            code: `import heapq

def top_k(nums, k):
  heap = []                     # 维护大小为 k 的最小堆
  for v in nums:
    heapq.heappush(heap, v)
    if len(heap) > k:
      heapq.heappop(heap)       # 弹掉当前第 k+1 大的
  return sorted(heap, reverse=True)

print(top_k([5, 1, 9, 3, 7, 2, 8], 3))`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '堆顶永远是最容易被淘汰的',
            text: '求最大 k 个用最小堆，求最小 k 个用最大堆（Python 里把值取负再塞进 heapq）。方向记反是 Top-K 最常见的错误：堆顶必须是「当前候选里最该被踢掉的那个」，否则新元素进来时无法 O(1) 判断该不该换。',
          },
        ],
        takeaways: [
          '堆用数组存完全二叉树，父子下标关系是 2i+1 / 2i+2 / (i-1)/2，不需要指针。',
          '建堆从 n/2-1 开始逐个下沉，总代价 O(n)；逐个插入建堆才是 O(n log n)。',
          'Top-K 用大小为 k 的堆做到 O(n log k)，求最大 k 个必须用最小堆。',
        ],
      },

      /* ------------------------------ 第 6 章 ------------------------------ */
      {
        id: 'ds-graph',
        title: '图与最短路',
        lead: '关系不是一条线时，需要新的表示法和新的复杂度维度。',
        blocks: [
          {
            t: 'p',
            text: '前面几章都假设元素排成一条线。但路口与道路、课程与先修、好友关系本质是多对多，一条链表达不了。图（graph）用顶点（vertex）和边（edge）描述这种关系，代价是复杂度多了一个维度：图的规模由顶点数 V 和边数 E 共同决定，只说 O(n) 是不够的。',
          },
          { t: 'h', text: '两种表示法' },
          {
            t: 'p',
            text: '邻接矩阵（adjacency matrix）开一个 V×V 二维数组，`m[i][j]` 表示 i 到 j 有没有边、权重多少，查两点是否相邻是 O(1)，但空间固定 O(V²)。邻接表（adjacency list）给每个顶点挂一个邻居列表，空间 O(V+E)，遍历某点的邻居是 O(度数)。社交网络这类稀疏图（sparse graph）E 远小于 V²，必须用邻接表；稠密图或频繁查任意两点关系时才用矩阵。',
          },
          {
            t: 'code',
            lang: 'js',
            title: '带权图的邻接表',
            code: `function buildGraph(edges) {
  const adj = new Map();
  const add = (u, v, w) => {
    if (!adj.has(u)) adj.set(u, []);
    adj.get(u).push({ to: v, w });
  };
  for (const [u, v, w] of edges) {
    add(u, v, w);
    // 无向图再加一行 add(v, u, w)
  }
  return adj;
}

buildGraph([['A', 'B', 4], ['A', 'C', 1], ['C', 'B', 2]]);`,
          },
          {
            t: 'p',
            text: '用 Map 而不是普通对象，因为顶点不一定是字符串或数字，可能是任意对象；`add` 里先判空再 push，省掉每处调用前的初始化。有向图只加一个方向，无向图要把两个方向都加——漏掉反向边是调试图算法时最常见的低级错误，症状通常是「有些点永远访问不到」。',
          },
          { t: 'h', text: 'BFS 与 DFS' },
          {
            t: 'p',
            text: '广度优先搜索（BFS）用队列：先访问距离为 1 的所有点，再访问距离为 2 的，所以它在无权图上直接给出最短路径（边数最少）。深度优先搜索（DFS）用栈或递归，一条路走到黑再回退，适合判连通、找环、拓扑排序。两者都必须标记已访问——图有环，不标记就会无限绕圈。',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'BFS 求无权图最短边数',
            code: `from collections import deque

def bfs(adj, start):
  dist = {start: 0}
  q = deque([start])
  while q:
    u = q.popleft()
    for v in adj.get(u, []):
      if v in dist:          # 已访问过就跳过
        continue
      dist[v] = dist[u] + 1
      q.append(v)            # 入队前就标记，不等出队
  return dist`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'visited 要在入队时标记',
            text: '等出队再标记，同一个点会被多个邻居重复入队，队列可能膨胀到 O(E)，在有大量重复边的图上明显变慢，甚至耗尽内存。DFS 同理：压栈时就标记，而不是弹出时。',
          },
          { t: 'h', text: 'Dijkstra 与松弛' },
          {
            t: 'p',
            text: '带权最短路要区分权重正负。Dijkstra 只适用于==非负权==：每次从优先队列取出当前距离最小的未确定顶点，然后松弛（relax）它的所有出边——若经 u 到 v 比已知更近，就更新 v 的距离。正确性依赖一个前提：距离最小的那个点不可能再被绕远路改进，而非负权正好保证绕路只会更长。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '优先队列版 Dijkstra',
            code: `import heapq

def dijkstra(adj, src):
  dist = {src: 0}
  pq = [(0, src)]
  while pq:
    d, u = heapq.heappop(pq)
    if d > dist.get(u, float('inf')):
      continue                          # 过期条目，跳过
    for v, w in adj.get(u, []):
      nd = d + w
      if nd < dist.get(v, float('inf')):     # 松弛
        dist[v] = nd
        heapq.heappush(pq, (nd, v))
  return dist`,
          },
          {
            t: 'p',
            text: '用二叉堆实现时，每条边最多触发一次入队，总入队 O(E)，每次 O(log V)，所以复杂度是 O((V+E)·log V)。「过期条目跳过」这行不能省：同一个顶点可能带着不同距离多次入队，弹出旧的那份时必须丢掉，否则会用它去松弛邻居，算出偏大的结果。图里有负权边时 Dijkstra 直接失效，要换 Bellman-Ford（O(V·E)）。',
          },
        ],
        takeaways: [
          'BFS 在无权图上给出边数最少的最短路径，DFS 适合连通性与环检测，两者都必须在入队/压栈时标记已访问。',
          'Dijkstra 只对非负权成立，复杂度 O((V+E)·log V)，顶点可能多次入队，需要跳过过期条目。',
          '稀疏图用邻接表占 O(V+E) 空间，只有稠密图或频繁查边才值得用邻接矩阵的 O(V²)。',
        ],
      },
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
