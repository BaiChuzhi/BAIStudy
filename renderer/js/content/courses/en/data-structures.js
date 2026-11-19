'use strict';

/**
 * courses/en/data-structures.js — Data Structures (English edition)
 *
 * Same six chapters, same code, same exercises as the Chinese edition
 * (`courses/data-structures.js`); the prose is translated rather than
 * rewritten, so the two editions never disagree about a fact.
 *
 * `lang: 'en'` is what the courses shelf reads: switching the app language
 * swaps the shelf, it does not mix the two editions on one page.
 */

(function (root) {
  const course = {
    id: 'data-structures-en',
    lang: 'en',
    title: 'Data Structures',
    subtitle: 'Organising data so it can be computed on',
    tagline:
      'From contiguous arrays to shortest paths on a graph — every claim comes with code you can run.',
    level: 'Foundation',
    icon: 'layers',
    accent: 'indigo',
    hours: 8,
    chapters: [
      {
        id: 'ds-array-list',
        title: 'Arrays, Linked Lists and Complexity',
        lead: 'The same data, laid out differently, can differ by an order of magnitude in insert and lookup cost.',
        blocks: [
          {
            t: 'p',
            text: 'Say you have a million records and you constantly need the k-th one by index. Your instinct says linked lists have cheap inserts, so use a linked list; once you write it you find that indexed access decides the shape of the whole module. An array jumps there with one address addition; a linked list walks from the head. Start with these two layouts, then look at what the O notation is actually measuring.',
          },
          { t: 'h', text: 'Address arithmetic on contiguous memory' },
          {
            t: 'p',
            text: 'An array places its elements in one contiguous block, so the address of element i is `base + i × element size`. One multiply-add, independent of length: indexed access is constant time. The same block is the cost — inserting in the middle shifts everything after it, O(n) worst case.',
          },
          {
            t: 'code',
            lang: 'js',
            title: 'Dynamic array: when it fills up, move house',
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
            text: 'When capacity runs out, allocate a larger block and copy the elements over — that is a dynamic array. A single push that triggers growth copies n elements, which looks expensive, but across n pushes the total movement stays under 2n: a constant per push on average. ==Amortized complexity== is the name for that accounting: a few expensive operations, cheap on average.',
          },
          { t: 'h', text: 'Linked lists: trade contiguity for pointers' },
          {
            t: 'p',
            text: 'A linked list puts each element in its own node, which stores a pointer to the next node besides the value. Memory no longer has to be contiguous; inserting or deleting rewrites two or three pointers instead of moving data. The price is losing address arithmetic — reaching the k-th node means walking k links — plus one pointer per node and poor cache locality: nodes are scattered across the heap, so the CPU cannot prefetch while you traverse.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Reversing a singly linked list in place',
            code: `typedef struct Node {
    int val;
    struct Node *next;
} Node;

Node *reverse(Node *head) {
    Node *prev = NULL;
    while (head) {
        Node *next = head->next;  /* save the successor before breaking the link */
        head->next = prev;
        prev = head;
        head = next;
    }
    return prev;
}`,
          },
          {
            t: 'p',
            text: 'Three pointers do the work: `prev` holds the part already reversed, `head` is the current node, `next` stashes the successor. Inside the loop `head->next` is repointed to `prev`, so `next` must be saved first — swap those two lines and you lose the rest of the list. When the walk ends, `prev` sits on the old tail, which is the new head.',
          },
          {
            t: 'table',
            head: ['Operation', 'Array', 'Linked list'],
            rows: [
              ['Access by index', 'O(1)', 'O(n)'],
              ['Append at tail', 'O(1) amortized', 'O(1) with a tail pointer'],
              ['Insert/delete in the middle', 'O(n)', 'O(1) given the predecessor'],
              ['Find a value', 'O(n)', 'O(n)'],
              ['Extra memory', 'May keep empty slots', 'One pointer per node'],
            ],
          },
          {
            t: 'p',
            text: 'When people say "this algorithm is O(n)" they mean the ==order of growth== of the step count as the input size n grows — not seconds. Formally: there exist constants c and n₀ such that for n > n₀ the step count stays under c·f(n), written O(f(n)). Constants are absorbed, so `3n + 100` and `n` share an order, while `n²/2` eventually outgrows `n log n`.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Checking the total movement of doubling growth',
            code: `def total_copies(n):
  copies, cap = 0, 1
  for i in range(n):
    if i == cap:          # capacity exhausted: double and copy
      copies += cap
      cap *= 2
  return copies

for n in (8, 16, 1024):
  print(n, total_copies(n), 'bound 2n =', 2 * n)`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Worst case and amortized are different claims',
            text: 'Saying "hash insert is O(1)" needs the word expected; saying "dynamic array push is O(1)" needs the word amortized. A single push may still copy n elements, so latency-sensitive callbacks (audio, render frames) should reserve capacity up front and skip that spike. A complexity claim without its premise will be challenged in review.',
          },
        ],
        takeaways: [
          'Indexed access on an array is O(1) because the address is base + i × size; a linked list must walk pointers.',
          'Doubling growth moves fewer than 2n elements across n pushes, so a push is O(1) amortized.',
          'O notation compares growth rates; constants and lower-order terms are dropped, so 3n + 100 and n share an order.',
        ],
      },
      {
        id: 'ds-stack-queue',
        title: 'Stacks and Queues',
        lead: 'Two interfaces with two or three methods each hold up expression parsing, undo stacks and nearly every scheduler.',
        blocks: [
          {
            t: 'p',
            text: 'One family of problems only cares about "most recent": editor undo, browser back, bracket matching, function return addresses. What happens later is handled first. Another family only cares about first-come-first-served: print jobs, message buffers, the frontier of BFS. Stacks and queues pin those two orders down; the interfaces are tiny, but pick the wrong order and the whole algorithm is wrong.',
          },
          { t: 'h', text: 'Stack: work on one end only' },
          {
            t: 'p',
            text: 'A stack allows insertion and removal at one end only — the top. ==LIFO (last in, first out)== is its only rule. On an array, push is append and pop is remove-last, both O(1) with no shifting; on a linked list you insert and remove at the head, also O(1).',
          },
          {
            t: 'code',
            lang: 'js',
            title: 'Bracket matching with an array as the stack',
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
            text: 'Three failure modes must all be covered: a closing bracket arrives while the stack is empty (too many closers); the popped opener does not match (crossed nesting, as in `([)]`); the string ends with a non-empty stack (too many openers). The last one is the easiest to miss — `"(("` has no mismatched pair and no surplus closer, so a check that only looks inside the loop calls it balanced.',
          },
          { t: 'h', text: 'Queues and ring buffers' },
          {
            t: 'p',
            text: 'A queue appends at the tail and removes from the head: ==FIFO (first in, first out)==. Implemented on an array by deleting index 0 every time, every remaining element shifts and dequeue becomes O(n) — fatal once the queue gets long. The fix is to let head and tail each move forward and wrap around the end of the array: a ring buffer.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'A fixed-capacity ring queue',
            code: `#define CAP 8
typedef struct {
    int buf[CAP];
    int head, tail, count;
} Ring;

int ring_push(Ring *q, int v) {
    if (q->count == CAP) return 0;       /* full */
    q->buf[q->tail] = v;
    q->tail = (q->tail + 1) % CAP;
    q->count++;
    return 1;
}

int ring_pop(Ring *q, int *out) {
    if (q->count == 0) return 0;         /* empty */
    *out = q->buf[q->head];
    q->head = (q->head + 1) % CAP;
    q->count--;
    return 1;
}`,
          },
          {
            t: 'p',
            text: 'The modulo wraps the index back to 0, so the queue looks unbounded while it actually turns inside one fixed array. There is a trap: when head equals tail the queue may be empty or full, so either keep a separate `count` (as above, clearest to test, one extra integer) or deliberately leave one slot unused.',
          },
          { t: 'h', text: 'Monotonic queue: keep only the contenders' },
          {
            t: 'p',
            text: 'Sliding-window maximum shows why a queue is worth it: with array length n and window k, rescanning each window is O(nk). The observation — if a value is smaller than a newer value to its right, it can never be the maximum before that newer value leaves the window, so it can be dropped for good. Discarding smaller candidates from the tail is exactly what a deque does; the values behind the stored indices stay ==monotonically non-increasing==.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Sliding-window maximum with a monotonic deque',
            code: `from collections import deque

def max_sliding_window(nums, k):
  dq, out = deque(), []      # dq holds indices, values non-increasing
  for i, v in enumerate(nums):
    while dq and nums[dq[-1]] <= v:
      dq.pop()               # smaller than the newcomer: never wins, drop it
    dq.append(i)
    if dq[0] <= i - k:
      dq.popleft()           # the head slid out of the window
    if i >= k - 1:
      out.append(nums[dq[0]])
  return out

print(max_sliding_window([1, 3, -1, -3, 5, 3, 6, 7], 3))`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Each index enters and leaves once',
            text: 'The inner while looks nested, but every index is pushed once and popped once, so the loop is O(n). Counting "each element in and out once" is the usual way to spot linear complexity — the same reasoning as the amortized analysis of dynamic arrays in the previous chapter.',
          },
        ],
        takeaways: [
          'Stack push/pop act on the same end and are O(1); bracket matching must cover surplus closers, mismatched types and surplus openers.',
          'Deleting from the head of an array-based queue degrades dequeue to O(n); a ring buffer restores O(1) with modulo arithmetic.',
          'A monotonic deque solves sliding-window maximum in O(n), because a smaller, earlier candidate can never win.',
        ],
      },
      {
        id: 'ds-hash-table',
        title: 'Hash Tables',
        lead: 'Turn the key straight into a position and lookup drops from a sequence of comparisons to an expected one.',
        blocks: [
          {
            t: 'p',
            text: 'Finding a user by name among a million records: an array scans, a balanced tree needs log₂10⁶ ≈ 20 comparisons. A hash table sidesteps both by hashing the key to an integer and using that to locate a bucket directly. The price is order — no range queries, no ordered traversal. All it buys is speed.',
          },
          { t: 'h', text: 'Hash functions' },
          {
            t: 'p',
            text: "A hash function maps any key into a fixed range of integers. For strings the usual shape accumulates each character code, multiplying by a prime each step (Java uses 31), then reduces a 32-bit integer modulo the bucket count. Two requirements only: it must be fast, and it must spread keys evenly — when it does, each bucket holds about n/m elements. Take the absolute value before indexing: JavaScript's `%` yields negative results for negative numbers, and a negative index is out of bounds.",
          },
          {
            t: 'code',
            lang: 'js',
            title: 'Hashing a string and choosing a bucket',
            code: `function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0; // | 0 truncates to 32 bits, overflow wraps
  }
  return h;
}

function bucketOf(str, capacity) {
  return Math.abs(hash(str)) % capacity;
}

console.log(bucketOf('linked-list', 16), bucketOf('hash-table', 16));`,
          },
          { t: 'h', text: 'Collisions' },
          {
            t: 'p',
            text: 'Finitely many buckets, infinitely many keys: two keys landing in the same bucket is a collision. Unavoidable, so handle it. Two routes: ==separate chaining== hangs a list off each bucket (upgraded to a tree when it grows), and ==open addressing== allocates no nodes — on collision it probes the table in a fixed order until it finds an empty slot or proves the key absent.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Open addressing: linear-probe insert',
            code: `#define CAP 16

typedef struct {
    int key, used;
} Slot;

int insert(Slot *t, int key) {
    int start = ((unsigned)key * 2654435761u) % CAP;  /* multiplicative hash */
    for (int probe = 0; probe < CAP; probe++) {
        int j = (start + probe) % CAP;                /* linear probing */
        if (!t[j].used) {
            t[j].key = key;
            t[j].used = 1;
            return j;
        }
    }
    return -1;                                        /* table full */
}`,
          },
          {
            t: 'p',
            text: 'Lookup must follow exactly the probe sequence used on insert; only an empty slot lets it stop and say "absent". Deleting by clearing a slot would block later elements, so a lookup would terminate early and miss real keys — open addressing needs a tombstone: skipped by lookups, reusable by inserts. The other consequence is clustering: runs of occupied slots lengthen probes, which is why this scheme collapses under a high load factor faster than chaining.',
          },
          {
            t: 'table',
            head: ['Dimension', 'Separate chaining', 'Open addressing'],
            rows: [
              [
                'Where collided entries live',
                'A list behind the bucket',
                'The next free slot in the table',
              ],
              [
                'Memory shape',
                'One pointer per entry, allocated dynamically',
                'All inside the table, cache friendly',
              ],
              ['Delete', 'Unlink the node', 'Needs a tombstone'],
              ['Load factor ceiling', 'Can exceed 1', 'Must stay below 1, typically ≤ 0.75'],
              ['Worst case', 'Everything collides, O(n)', 'Clustering lengthens probes'],
            ],
          },
          { t: 'h', text: 'Load factor and resizing' },
          {
            t: 'p',
            text: "The load factor (α) is entries divided by buckets. Larger α means more collisions: open addressing degrades sharply near 1, and chaining's average probe length also grows with α. Implementations therefore set a threshold (Java's HashMap uses 0.75) and resize when it is crossed — double the buckets, then ==rehash every entry into the new table==, because changing the bucket count invalidates every index.",
          },
          {
            t: 'code',
            lang: 'python',
            title: 'A minimal hash map with resizing',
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
            title: 'The memory peak during a resize',
            text: 'A resize is one O(n) operation, O(1) amortized per insert. But the old table and the doubled new one coexist, so the peak is close to three times the table size. Under memory pressure, pre-size the buckets or use an incremental rehash instead.',
          },
        ],
        takeaways: [
          'Expected O(1) depends on an even hash; past α ≈ 0.75 collisions climb and a resize is mandatory.',
          'Deletion in open addressing needs tombstones, or lookups stop early and miss keys that exist.',
          'After a resize every index is recomputed — entries cannot simply be copied across.',
        ],
      },
      {
        id: 'ds-tree-bst',
        title: 'Trees and Binary Search Trees',
        lead: 'Use the ordering between values to halve the candidate set again and again — provided the tree does not grow crooked.',
        blocks: [
          {
            t: 'p',
            text: 'A linked list looks up in O(n) because it walks one node at a time. If the data carries an order (student ids, timestamps, dictionary order), the choice of direction becomes a single comparison: smaller goes left, larger goes right. Each comparison halves the candidates, taking lookup from linear to logarithmic. A binary search tree is that idea hardened into a structural constraint.',
          },
          { t: 'h', text: 'Getting the vocabulary straight' },
          {
            t: 'p',
            text: 'A tree is nodes plus parent-child edges, with no cycles. The root has no parent; leaves have no children. The height of a node is the number of edges to its furthest leaf, the height of the tree is the root height; depth counts edges from the root down. A binary tree allows at most two children per node, and left differs from right — that is not typography, the semantics of a BST depend on it entirely.',
          },
          { t: 'h', text: 'Binary search trees' },
          {
            t: 'p',
            text: 'A BST requires that for every node, all keys in the left subtree are smaller and all in the right subtree are larger. That constraint recursively guarantees the in-order traversal is ascending. Search, insert and delete each follow one root-to-leaf path, costing the height h: h = log₂n ideally, h = n in the worst case.',
          },
          {
            t: 'code',
            lang: 'js',
            title: 'Recursive insert and search',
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
            text: 'The recursive insert returns the subtree root for this level, so `node.left = insert(node.left, key)` both hangs a new node on an empty slot and passes an unchanged subtree straight back. Search turns into a loop to save stack: the comparison path is identical — look at one side, discard the other — which is where the average O(log n) comes from.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Iterative search, no recursion overhead',
            code: `typedef struct Tree {
    int key;
    struct Tree *left, *right;
} Tree;

Tree *find(Tree *root, int key) {
    while (root && root->key != key) {
        root = key < root->key ? root->left : root->right;
    }
    return root;   /* NULL means absent */
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Sorted insertion builds a linked list',
            text: 'Inserting ascending keys produces a chain leaning right, height n, and search degrades to O(n) — indistinguishable from a list. Not a bug: the shape is entirely determined by insertion order, and only random order gives log n expected. Real systems never store possibly-sorted data in a bare BST.',
          },
          { t: 'h', text: 'Traversal: when the root is visited' },
          {
            t: 'p',
            text: 'Depth-first comes in three orders, differing only in when the root is visited: pre-order (root, left, right), in-order (left, root, right), post-order (left, right, root). In-order on a BST prints ascending keys, the most direct way to validate the BST property. Breadth-first (level order) uses a queue and expands one layer at a time. Recursion overflows on deep trees, so in-order is normally written with an explicit stack.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'In-order traversal with an explicit stack',
            code: `def inorder(root):
  out, stack = [], []
  cur = root
  while cur or stack:
    while cur:                # go left, pushing along the way
      stack.append(cur)
      cur = cur.left
    cur = stack.pop()
    out.append(cur.key)       # visit the root after the left subtree
    cur = cur.right           # then turn to the right subtree
  return out`,
          },
          {
            t: 'p',
            text: 'Only balancing fixes the degenerate case. AVL trees rotate after every insert to keep subtree heights within one, giving strict O(log n) lookup at the cost of many rotations. Red-black trees relax the bound to "the longest path is at most twice the shortest", height ≤ 2·log₂(n+1): still O(log n) lookup, but inserts and deletes need only a constant number of rotations, which is why standard libraries prefer them (C++ `std::map`, Java `TreeMap`).',
          },
        ],
        takeaways: [
          'BST lookup costs the height h: O(log n) expected for random inserts, O(n) when keys arrive sorted.',
          'In-order traversal of a BST yields ascending keys — a direct validity check.',
          'Red-black trees cap height at 2·log₂(n+1), trading fewer rotations for logarithmic lookup.',
        ],
      },
      {
        id: 'ds-heap',
        title: 'Heaps and Priority Queues',
        lead: 'Give up on total order; guarantee only that the extreme value is always at hand.',
        blocks: [
          {
            t: 'p',
            text: 'Many workloads repeatedly need just one thing: whichever item is currently smallest (or largest) — a scheduler taking the earliest deadline, Dijkstra taking the nearest node, merging k sorted files. Sorting every time is O(n log n), too expensive; keeping a sorted array makes insertion O(n). A heap splits the difference: insert and take-min are both O(log n), with no total order required.',
          },
          { t: 'h', text: 'A complete binary tree fits an array directly' },
          {
            t: 'p',
            text: 'A binary heap is a complete binary tree: every level full except the last, which fills left to right. That shape needs no pointers — store it in an array, where node i has children `2i+1` and `2i+2` and parent `(i-1)/2` floored. Because the shape is contiguous there are no holes, so level order is array order.',
          },
          {
            t: 'code',
            lang: 'js',
            title: 'Min-heap push: sift up',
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
            text: 'The new element goes to the end, preserving the complete shape, then climbs while it is smaller than its parent, stopping when the parent is no larger or the root is reached. That path is the height, log n, so insertion is O(log n). The move is called sift-up (or swim). A heap only guarantees parent ≤ child, so siblings have no order at all.',
          },
          { t: 'h', text: 'Sift-down and heapify' },
          {
            t: 'p',
            text: 'Removing the top moves the last element to the root: the shape stays complete, but the root may be larger than its children. Sift-down fixes it by swapping with the smaller child until it is no larger than both. Why the smaller one? Swapping with the larger immediately violates parent ≤ child and buys nothing.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Sift-down and in-place heapify',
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
            text: 'Building a heap does not push n times from empty; it starts at the last non-leaf, `n/2 - 1`, and sifts each node down once. That looks like O(n log n) but is O(n): about n/2^(h+1) nodes have height h and each sinks at most h levels, and Σ h/2^h converges to 2, so the total is about 2n. ==Heap construction is O(n), not O(n log n)==.',
          },
          { t: 'h', text: 'Top-K' },
          {
            t: 'p',
            text: 'To take the largest 10 of a million items, full sorting is O(n log n). Instead keep a min-heap of size k: an item smaller than the top is dropped, a larger one replaces the top and sinks. The heap always holds the k largest seen so far, and its top is the smallest of them — the admission threshold. Total O(n log k), effectively linear for k = 10.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Top-K with a size-k min-heap',
            code: `import heapq

def top_k(nums, k):
  heap = []                     # min-heap of size k
  for v in nums:
    heapq.heappush(heap, v)
    if len(heap) > k:
      heapq.heappop(heap)       # drop the current (k+1)-th largest
  return sorted(heap, reverse=True)

print(top_k([5, 1, 9, 3, 7, 2, 8], 3))`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'The top is whatever is easiest to evict',
            text: 'For the k largest use a min-heap; for the k smallest use a max-heap (negate values before pushing into heapq). Reversing the direction is the classic Top-K mistake: the top must be the candidate that deserves eviction, otherwise a new item cannot be judged in O(1).',
          },
        ],
        takeaways: [
          'A heap stores a complete tree in an array: children 2i+1 / 2i+2, parent (i-1)/2 — no pointers.',
          'Heapify sifts down from n/2-1 for a total of O(n); inserting one by one would be O(n log n).',
          'Top-K is O(n log k) with a size-k heap, and the k largest require a min-heap.',
        ],
      },
      {
        id: 'ds-graph',
        title: 'Graphs and Shortest Paths',
        lead: 'When relationships are not a line, you need a new representation and a second dimension of complexity.',
        blocks: [
          {
            t: 'p',
            text: 'Every chapter so far assumed elements in a line. Intersections and roads, courses and prerequisites, friendships — these are many-to-many and a chain cannot express them. A graph describes such relationships with vertices and edges, at the cost of an extra complexity dimension: size is determined by both V and E, so "O(n)" alone says nothing.',
          },
          { t: 'h', text: 'Two representations' },
          {
            t: 'p',
            text: 'An adjacency matrix is a V×V grid where `m[i][j]` holds whether an edge exists and its weight: adjacency check is O(1), but space is always O(V²). An adjacency list attaches a neighbour list to each vertex: space O(V+E), and iterating neighbours costs O(degree). Sparse graphs (social networks) have E far below V² and demand adjacency lists; dense graphs, or frequent "is there an edge between any two" queries, justify a matrix.',
          },
          {
            t: 'code',
            lang: 'js',
            title: 'Adjacency list for a weighted graph',
            code: `function buildGraph(edges) {
  const adj = new Map();
  const add = (u, v, w) => {
    if (!adj.has(u)) adj.set(u, []);
    adj.get(u).push({ to: v, w });
  };
  for (const [u, v, w] of edges) {
    add(u, v, w);
    // for an undirected graph also add(v, u, w)
  }
  return adj;
}

buildGraph([['A', 'B', 4], ['A', 'C', 1], ['C', 'B', 2]]);`,
          },
          {
            t: 'p',
            text: 'Use a Map rather than a plain object: vertices need not be strings or numbers, they can be any object. The `add` helper initialises before pushing, which removes the setup at every call site. Directed graphs add one direction; undirected graphs add both — forgetting the reverse edge is the most common low-level bug in graph code, and it shows up as "some vertices are never reached".',
          },
          { t: 'h', text: 'BFS and DFS' },
          {
            t: 'p',
            text: 'Breadth-first search uses a queue: visit everything at distance 1, then distance 2, which is why it yields shortest paths by edge count on unweighted graphs. Depth-first search uses a stack or recursion, following one path to the end before backtracking — good for connectivity, cycle detection and topological order. Both must mark visited vertices: graphs contain cycles, and an unmarked walk never terminates.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'BFS: fewest edges in an unweighted graph',
            code: `from collections import deque

def bfs(adj, start):
  dist = {start: 0}
  q = deque([start])
  while q:
    u = q.popleft()
    for v in adj.get(u, []):
      if v in dist:          # already visited: skip
        continue
      dist[v] = dist[u] + 1
      q.append(v)            # mark on enqueue, not on dequeue
  return dist`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Mark when enqueueing',
            text: 'Marking on dequeue lets several neighbours enqueue the same vertex, so the queue can grow to O(E) and blow up on graphs with many duplicate edges. Same for DFS: mark when pushing, not when popping.',
          },
          { t: 'h', text: 'Dijkstra and relaxation' },
          {
            t: 'p',
            text: 'Weighted shortest paths must distinguish positive from negative weights. Dijkstra works only for ==non-negative weights==: repeatedly pop the unsettled vertex with the smallest distance, then relax its outgoing edges — if going through u reaches v more cheaply, update v. Correctness rests on one premise: the closest unsettled vertex can never be improved by a detour, and non-negative weights guarantee a detour is only longer.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Dijkstra with a priority queue',
            code: `import heapq

def dijkstra(adj, src):
  dist = {src: 0}
  pq = [(0, src)]
  while pq:
    d, u = heapq.heappop(pq)
    if d > dist.get(u, float('inf')):
      continue                          # stale entry, skip
    for v, w in adj.get(u, []):
      nd = d + w
      if nd < dist.get(v, float('inf')):     # relax
        dist[v] = nd
        heapq.heappush(pq, (nd, v))
  return dist`,
          },
          {
            t: 'p',
            text: 'With a binary heap each edge causes at most one push, O(E) pushes total at O(log V) each: O((V+E)·log V). The stale-entry check cannot be removed — a vertex may be enqueued several times with different distances, and popping an outdated copy must be discarded, otherwise it relaxes neighbours with a distance that is too large. Negative edges break Dijkstra outright; switch to Bellman-Ford at O(V·E).',
          },
        ],
        takeaways: [
          'BFS gives the fewest-edge path on unweighted graphs and DFS suits connectivity and cycle detection; both must mark visited on enqueue/push.',
          'Dijkstra requires non-negative weights, runs in O((V+E)·log V), and must skip stale queue entries.',
          'Sparse graphs use adjacency lists at O(V+E); only dense graphs or frequent edge queries justify the O(V²) matrix.',
        ],
      },
      // __CHAPTERS__
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
