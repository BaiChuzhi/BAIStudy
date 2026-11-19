'use strict';

/**
 * courses/en/operating-systems.js — Operating Systems (English edition)
 *
 * Same six chapters and the same code as the Chinese edition
 * (`courses/operating-systems.js`); the prose is translated, not rewritten.
 */

(function (root) {
  const course = {
    id: 'operating-systems-en',
    lang: 'en',
    title: 'Operating Systems',
    subtitle: 'Slicing hardware into non-interfering illusions',
    tagline:
      'Processes, scheduling, virtual memory and the page fault behind them — the mechanics behind every “it just works”.',
    level: 'Advanced',
    icon: 'gear',
    accent: 'jade',
    hours: 8,
    chapters: [
      {
        id: 'os-process-thread',
        title: 'Processes and Threads',
        lead: 'Once a program runs, the kernel hands it a block of memory nobody else can touch and a CPU that can be taken away at any moment.',
        blocks: [
          {
            t: 'p',
            text: 'Double-click an executable and the first thing that happens is not the first line of code: the kernel assembles a runtime — an address space of its own, a table of open files, a process id. The package is a process. Double-clicking the same program twice gives two processes, each with its own variables and stack; wanting several things at once inside one process is what needs threads. Get these two layers straight and scheduling and synchronisation have somewhere to attach.',
          },
          { t: 'h', text: 'The address space is a manufactured illusion' },
          {
            t: 'p',
            text: 'Every process believes it owns one continuous stretch of memory, from 0 up to some limit. The kernel assembles that fiction from page tables: addresses written by the process are virtual, translated to physical frames by hardware on each access. ==Two processes can map the same virtual address to completely different physical pages, so neither can see the other’s data==. Sharing is not a default capability; it happens only when the kernel deliberately installs the same entry in both tables.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'fork returns twice: the fork in the road',
            code: `#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    pid_t pid = fork();              /* returns twice: child pid in the parent, 0 in the child */
    if (pid == 0) {
        printf("child  pid=%d ppid=%d\\n", getpid(), getppid());
        _exit(7);                    /* skip stdio buffers, end only this process */
    }
    int status = 0;
    waitpid(pid, &status, 0);        /* block until the child exits, then reap it */
    printf("parent pid=%d child=%d exit=%d\\n",
           getpid(), pid, WEXITSTATUS(status));
    return 0;
}`,
          },
          {
            t: 'p',
            text: '`fork` duplicates a process almost exactly: the text segment is read-only and shared outright, data and stack share physical pages copy-on-write until one side writes. ==The parent gets the child pid and the child gets 0 — the only way to tell them apart==. The child calls `_exit` rather than `exit` to skip the stdio buffers inherited from the parent, otherwise the same output prints twice. A parent that never `wait`s leaves the child’s table entry behind: a zombie.',
          },
          { t: 'h', text: 'The cost of a context switch' },
          {
            t: 'p',
            text: 'A few cores, dozens of runnable processes: the kernel takes turns. Switching from A to B does three things — save A’s registers, stack pointer and program counter into its process control block, load B’s page-table base register, restore B’s state. The first two are a few hundred instructions. The third is the expensive one: swapping page tables invalidates every cached translation in the TLB, so for a while every access walks the table again, and the data caches are cold too.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Shorter slices, higher switching overhead',
            code: `def utilization(quantum_ms, save_us=3, warmup_us=8):
  """Fixed cost of one switch: saving state, then rebuilding TLB and caches."""
  quantum = quantum_ms * 1000
  overhead = save_us + warmup_us
  return quantum / (quantum + overhead)

for q in (1, 2, 5, 10, 50):
  u = utilization(q)
  print(f"quantum {q:3d} ms -> utilisation {u:.2%}, wasted {1 - u:.2%}")`,
          },
          {
            t: 'p',
            text: 'At a 1 ms slice, ten-odd microseconds of switching eats about 1% of the CPU; at 50 ms it is a few parts in ten thousand — but an interactive request may then wait up to 50 ms for its turn. ==The switch itself is not slow; what is slow is leaving caches and the TLB cold==. It also explains why switching costs more inside a virtual machine: one more translation layer means one more set of TLB entries to invalidate.',
          },
          { t: 'h', text: 'Threads share one address space' },
          {
            t: 'p',
            text: 'Processes exchange data through pipes, shared memory or sockets because the kernel stands in between to isolate them. But when two jobs should share the same data anyway — one thread receiving packets, another parsing them — routing through the kernel again is pure waste. Threads exist for that: several streams of execution inside one process, sharing text, data, heap and the open-file table, each with its own stack, registers and thread control block.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Two threads updating one global',
            code: `#include <pthread.h>
#include <stdio.h>

static int shared = 0;               /* data segment: both threads see one copy */

static void *worker(void *arg) {
    (void)arg;
    for (int i = 0; i < 100000; i++) shared++;   /* not atomic: updates are lost */
    return NULL;
}

int main(void) {
    pthread_t t[2];
    for (long i = 0; i < 2; i++) pthread_create(&t[i], NULL, worker, (void *)i);
    for (int i = 0; i < 2; i++) pthread_join(t[i], NULL);
    printf("shared = %d (expected 200000)\\n", shared);
    return 0;
}`,
          },
          {
            t: 'p',
            text: '`shared` is static and lives in the data segment; both threads reach the same physical memory through the same page table, so the increment really does hit one number. `pthread_create` copies only the execution state (stack and registers), not the address space. ==Creating and switching threads is an order of magnitude cheaper than processes== because there is no page-table swap; the price is that one thread corrupting a pointer takes the whole process down. `shared++` compiles to read, add, write: when the two threads interleave, the later write overwrites the earlier one, so the output is always below 200000 — not an intermittent fault but the guaranteed result of having no synchronisation.',
          },
        ],
        takeaways: [
          'A process owns an address space and an open-file table; threads share the address space and hold only stacks and registers.',
          'A context switch saves state and changes page tables; the real cost is leaving caches and the TLB cold.',
          'fork returns the child pid in the parent and 0 in the child — the only way to tell them apart, and the parent must wait to reap.',
        ],
      },
      {
        id: 'os-scheduling',
        title: 'Scheduling',
        lead: 'A dozen processes queue for one core; who runs next and for how long decides whether the machine feels fast or stuck.',
        blocks: [
          {
            t: 'p',
            text: 'Scheduling has no global optimum. Batch jobs want throughput, interactive jobs want response time, real-time jobs want no missed deadlines. Every algorithm trades those off, and a “good scheduler” is only one whose trade-off matches the workload. Work through the two simplest algorithms, then see how production systems compromise.',
          },
          { t: 'h', text: 'First come first served, and shortest job first' },
          {
            t: 'p',
            text: 'FCFS queues by arrival and needs nothing but a queue. Its problem is the convoy effect: a 100 ms compile sits at the front and ten 1 ms interactive jobs wait behind it, so one long job drags the average waiting time through the floor. Shortest job first picks the smallest expected runtime instead; under non-preemption it provably minimises average waiting time — provided you already know how long each job needs.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Average wait under FCFS and SJF for one job set',
            code: `def fcfs(jobs):
  t, waits = 0, []
  for name, need in jobs:                 # arrival order, first come first served
    waits.append(t)
    t += need
  return sum(waits) / len(waits), t

def sjf(jobs):
  t, waits = 0, []
  for name, need in sorted(jobs, key=lambda j: j[1]):   # shortest goes first
    waits.append(t)
    t += need
  return sum(waits) / len(waits), t

jobs = [("compile", 100), ("editor", 1), ("terminal", 2), ("browser", 3)]
for name, fn in (("FCFS", fcfs), ("SJF", sjf)):
  avg, total = fn(jobs)
  print(f"{name}: avg wait {avg:6.2f} ms, makespan {total} ms")`,
          },
          {
            t: 'p',
            text: 'For the same four jobs FCFS averages (0+100+101+103)/4 = 76 ms and SJF (0+1+3+6)/4 = 2.5 ms — a factor of thirty. Note the 100 ms compile is pushed to last and its own wait rises from 0 to 6 ms: ==scheduling optimises an average, so something always gets worse==. No real system can know runtimes in advance; Linux predicts from past behaviour instead of asking the process.',
          },
          { t: 'h', text: 'Round robin: buying responsiveness with a slice' },
          {
            t: 'p',
            text: 'Interactive systems cannot afford SJF’s reordering — a keystroke must wake its process within a hundred milliseconds. Round robin gives every process a fixed quantum and sends it to the back of the queue when the quantum expires: everyone gets a turn. The quantum is the only knob: smaller means faster response and more switching overhead, larger drifts towards FCFS. ==Choosing the quantum is choosing a ratio between response time and throughput==; general-purpose systems sit around 10 ms.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'The execution trace of round robin',
            code: `from collections import deque

def round_robin(jobs, quantum):
  q = deque([name, need] for name, need in jobs)
  now, log = 0, []
  while q:
    name, left = q.popleft()
    run = min(quantum, left)             # yield early if the job finishes first
    now += run
    left -= run
    log.append((now, name, left))
    if left:
      q.append([name, left])             # not done: back to the tail
  return log

for done, name, left in round_robin([("A", 5), ("B", 2), ("C", 1)], 2):
  print(f"t={done:2d} slice end {name}, {left} ms left")`,
          },
          {
            t: 'p',
            text: 'With a 2 ms quantum the 1 ms C and the 2 ms B both finish in the first pass while the 5 ms A needs three. That shows the property of round robin: completion times are not necessarily better, but the time until a job is first served is bounded, so response time is controllable. If all jobs are the same length, round robin averages the same completion time as FCFS — and the switching overhead is paid for nothing.',
          },
          { t: 'h', text: 'Multi-level feedback queues' },
          {
            t: 'p',
            text: 'Real processes neither know their runtime nor look alike: some compute continuously, others compute briefly and wait on I/O. A multi-level feedback queue keeps several priority queues; new processes enter the top one, drop a level when they exhaust a full quantum, and stay put when they yield early. Short and I/O-bound jobs float up naturally, CPU-bound jobs sink to the bottom where the quanta are long.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Three levels: exhaust the quantum and drop',
            code: `def mlfq(jobs, quanta=(1, 2, 4)):
  qs = [[[n, w] for n, w in jobs]] + [[] for _ in quanta[1:]]
  now = 0
  while any(qs):
    for lvl, q in enumerate(qs):
      if not q:
        continue
      name, left = q.pop(0)
      run = min(quanta[lvl], left)
      now += run
      print(f"t={now:2d} {name} ran {run} ms at L{lvl}, {left - run} left")
      if left > run:
        qs[min(lvl + 1, len(qs) - 1)].append([name, left - run])
      break                              # one job per round, highest level first

mlfq([("compile", 5), ("terminal", 1), ("network", 2)])`,
          },
          {
            t: 'p',
            text: 'The 1 ms terminal finishes in the first round, the 2 ms network uses 1 ms at L0 and drops to L1, and the 5 ms compile sinks all the way to L2 before finishing its last 2 ms. Two rules do the work: exhausting a whole quantum means CPU-bound, so demote; yielding early means waiting on I/O, so stay. ==MLFQ predicts the future from history, replacing prior knowledge with observation== — at the cost of taking several quanta to correct after a workload changes shape. That is also its known weakness: a CPU hog can yield just before the quantum expires and camp in the top queue indefinitely.',
          },
        ],
        takeaways: [
          'Average waiting time is minimised by non-preemptive SJF, which needs known runtimes and can starve long jobs.',
          'Round robin bounds response time with a fixed quantum; smaller quanta improve response and raise overhead.',
          'MLFQ classifies processes by “exhaust the quantum → demote, yield early → stay”, needing no prior information.',
        ],
      },
      {
        id: 'os-sync-deadlock',
        title: 'Synchronisation and Deadlock',
        lead: 'Two threads update one counter and a little is lost; add a lock and now nothing moves at all.',
        blocks: [
          {
            t: 'p',
            text: 'The `shared++` in chapter 1 lost updates because it can be descheduled between read, add and write. Any stretch of code that touches shared state and must not interleave is a critical section. Synchronisation exists to make critical sections mutually exclusive, and every primitive bottoms out in one hardware instruction.',
          },
          { t: 'h', text: 'A mutex stands on one atomic instruction' },
          {
            t: 'p',
            text: 'The direct approach is to take a lock on entry and release it on exit. A mutex has two states: locking when someone else holds it puts the caller to sleep, unlocking wakes one waiter. It must be built on a hardware atomic instruction — compare-and-swap, or `xchg` — because otherwise “check whether the lock is free” and “set it to held” is itself a critical section and the problem goes in circles.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'An increment bracketed by lock and unlock',
            code: `#include <pthread.h>
#include <stdio.h>

static long shared = 0;
static pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER;

static void *worker(void *arg) {
    (void)arg;
    for (int i = 0; i < 1000000; i++) {
        pthread_mutex_lock(&mu);
        shared++;                    /* critical section: read/add/write may not interleave */
        pthread_mutex_unlock(&mu);
    }
    return NULL;
}
int main(void) {
    pthread_t a, b;
    pthread_create(&a, NULL, worker, NULL);
    pthread_create(&b, NULL, worker, NULL);
    pthread_join(a, NULL);
    pthread_join(b, NULL);
    printf("shared = %ld\n", shared);  /* always 2000000 */
    return 0;
}`,
          },
          {
            t: 'p',
            text: 'Two threads each increment a million times; bracketed by the lock they run strictly one after the other and the total is always 2000000. The price is zero concurrency — the other thread just sleeps. ==A lock protects a data invariant, not lines of code==: what must hold is “the balance and the ledger move together”, so draw the boundary around the invariant and move everything that can be moved out of the critical section.',
          },
          { t: 'h', text: 'Condition variables turn waiting into sleeping' },
          {
            t: 'p',
            text: '“Wait until the queue is non-empty” cannot be done with a lock alone: you take the lock, find it empty, release and immediately retry — busy waiting that burns CPU and lets another thread jump in between release and retry. A condition variable turns “wait for the condition” into sleep: `pthread_cond_wait` atomically releases the lock and sleeps, and on wake-up reacquires it before returning. Atomically is the whole point — otherwise the wake-up between checking and sleeping is lost.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Producer and consumer over a bounded buffer',
            code: `#include <pthread.h>

#define CAP 8
static int buf[CAP], head, tail, count;
static pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t not_full = PTHREAD_COND_INITIALIZER;
static pthread_cond_t not_empty = PTHREAD_COND_INITIALIZER;

static void put(int v) {
    pthread_mutex_lock(&mu);
    while (count == CAP) pthread_cond_wait(&not_full, &mu);
    buf[tail] = v, tail = (tail + 1) % CAP, count++;
    pthread_cond_signal(&not_empty);
    pthread_mutex_unlock(&mu);
}

static int get(int *v) {
    pthread_mutex_lock(&mu);
    while (count == 0) pthread_cond_wait(&not_empty, &mu);
    *v = buf[head], head = (head + 1) % CAP, count--;
    pthread_cond_signal(&not_full);
    pthread_mutex_unlock(&mu);
    return 0;
}`,
          },
          {
            t: 'p',
            text: 'Neither `while` may become an `if`. Returning from `pthread_cond_wait` does not mean the condition holds: the wait may be interrupted (a spurious wake-up), or another consumer may have taken the single item first. ==Re-check the condition on wake-up==; a loop is both the cheapest and the safest form. `signal` wakes one waiter, and with the loop in place, waking the wrong one is harmless.',
          },
          { t: 'h', text: 'Deadlock and the banker’s algorithm' },
          {
            t: 'p',
            text: 'Thread A holds lock 1 and waits for lock 2; B holds lock 2 and waits for lock 1. Neither releases, and the system stops. Deadlock requires four conditions at once: mutual exclusion, hold and wait, no preemption, circular wait. ==Break any one and deadlock becomes impossible==; in practice the usual target is the fourth — impose a global order on locks and acquire them in that order. The four conditions only say “possible”; whether it actually deadlocks now depends on remaining resources. The banker’s algorithm has each process declare a maximum demand, tentatively grants before each request, and looks for an order in which every process can finish (a safe sequence): found, grant it; not found, make the requester wait.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Finding a safe sequence',
            code: `def safe(avail, alloc, need):
  work, done, order = avail[:], [False] * len(alloc), []
  while len(order) < len(alloc):
    for i, finished in enumerate(done):
      if not finished and all(n <= w for n, w in zip(need[i], work)):
        work = [w + a for w, a in zip(work, alloc[i])]   # assume it finishes and returns all
        done[i] = True
        order.append(i)
        break
    else:
      return None                       # a full pass with no progress: unsafe
  return order

avail = [3, 3, 2]
alloc = [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]]
need  = [[7, 4, 3], [1, 2, 2], [6, 0, 0], [0, 1, 1], [4, 3, 1]]
print(safe(avail, alloc, need))`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Nobody ships the banker’s algorithm',
            text: 'The safe sequence here is P1, P3, P0, P2, P4: at each step some process needs no more than what is available, so assume it finishes and returns everything, then look again. But the algorithm demands that every process declare its maximum demand in advance, which real programs rarely can, and each request scans the whole table. Industry prefers lock ordering plus `trylock` with timeout and backoff; deadlock detection by cycle-finding in a resource graph pays off only in databases.',
          },
        ],
        takeaways: [
          'A mutex must rest on an atomic instruction such as CAS, and it protects an invariant rather than a stretch of code.',
          'pthread_cond_wait may return with the condition still false, so re-check in a while loop, never an if.',
          'Deadlock needs mutual exclusion, hold-and-wait, no preemption and circular wait; break any one of them.',
        ],
      },
      {
        id: 'os-virtual-memory',
        title: 'Virtual Memory',
        lead: 'A dozen gigabytes of RAM, yet every process believes it owns a whole address space and can run bigger than memory.',
        blocks: [
          {
            t: 'p',
            text: 'Chapter 1 said the address space is a fiction assembled from page tables. This chapter opens it up: how addresses translate, where translations are cached, who fills in when a page is not resident, and who gets evicted when memory fills. Virtual memory solves four problems at once — isolation, on-demand allocation, sharing, and running a program larger than physical memory.',
          },
          { t: 'h', text: 'Why page tables must be hierarchical' },
          {
            t: 'p',
            text: 'Split the address space into pages (4 KB typically) and physical memory into frames of the same size. A page table records virtual-to-physical page mappings, one per process. The trouble is size: a 32-bit address with 4 KB pages has a million virtual pages, four bytes each — 4 MB per process, swapped wholesale on every context switch. A multi-level table pages the table itself, so unused regions are never allocated at all.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Splitting a 39-bit virtual address into four fields',
            code: `#include <stdio.h>

#define PTE_PER_TABLE 512
#define PAGE_OFFSET 12

/* x86-64 four-level tables: 9 bits each for L1/L2/L3, 12 bits of offset */
static void split(unsigned long va) {
    printf("va=0x%09lX  L1=%3lu L2=%3lu L3=%3lu off=%4lu\n",
           va,
           (va >> 30) & (PTE_PER_TABLE - 1),
           (va >> 21) & (PTE_PER_TABLE - 1),
           (va >> 12) & (PTE_PER_TABLE - 1),
           va & ((1UL << PAGE_OFFSET) - 1));
}

int main(void) {
    split(0x7FFC12345000UL);
    split(0x000000400000UL);
    return 0;
}`,
          },
          {
            t: 'p',
            text: 'Each level points to a table at the next level; following them down yields the frame number, and adding the offset gives the physical address. One translation reads memory four times: three table levels plus the data. The gain is in sparsity — a process using only text and stack leaves large stretches of the middle levels non-existent, so the real footprint is far below the 4 MB a flat table would take. ==Hierarchy exists not to save arithmetic but to omit table entries that would never be used==.',
          },
          { t: 'h', text: 'The TLB and page faults' },
          {
            t: 'p',
            text: 'Reading memory four times per access makes data access itself look cheap, so the CPU keeps a small, fast associative cache of recent translations: the translation lookaside buffer, usually tens to hundreds of entries. Programs have locality, so hit rates above 99% are normal. A TLB miss triggers a page walk in hardware or the kernel; a context switch that changes page tables must flush the TLB or tag entries with an address-space identifier.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'How the TLB hit rate moves effective access time',
            code: `def eat(hit_rate, tlb_ns=1, mem_ns=100, levels=4):
  hit = tlb_ns + mem_ns                       # hit: TLB lookup, then the data
  miss = tlb_ns + levels * mem_ns + mem_ns    # miss: walk the tables, then the data
  return hit_rate * hit + (1 - hit_rate) * miss

for hr in (0.90, 0.98, 0.99, 0.995):
  print(f"TLB hit {hr:5.3f} -> effective access {eat(hr):6.1f} ns")
print(f"no TLB (walk every time): {eat(0):.1f} ns")`,
          },
          {
            t: 'p',
            text: 'A hit costs 101 ns, a complete miss 501 ns. At 99% the average is 105 ns, almost ideal; at 90% it climbs to 141 ns, close to half again as slow. A page fault is a different event: the entry exists but the page is not resident, hardware raises an exception, the kernel allocates a frame, reads the page back from swap, updates the table and re-executes the instruction. ==Hardware traps, the kernel handles it, and the process never notices== — at the price of one disk I/O.',
          },
          { t: 'h', text: 'Replacement policies' },
          {
            t: 'p',
            text: 'When memory fills, something must go. Optimal replacement evicts the page whose next use is furthest away — it needs the future, so it serves as a baseline only. FIFO is simplest but suffers Belady’s anomaly: more frames can mean more faults. LRU exploits temporal locality and approaches OPT, though exact LRU stamps every access. The clock algorithm approximates it with one reference bit: sweep, clear set bits and keep the page, evict the first clear one.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Fault counts under LRU',
            code: `from collections import OrderedDict

def lru_faults(refs, frames):
  box, faults = OrderedDict(), 0
  for page in refs:
    if page in box:
      box.move_to_end(page)            # hit: move to the most-recently-used end
      continue
    faults += 1
    if len(box) == frames:
      box.popitem(last=False)          # evict the least recently used
    box[page] = None
  return faults

refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2]
print("3 frames:", lru_faults(refs, 3), " 4 frames:", lru_faults(refs, 4))`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Thrashing: no policy fixes too little memory',
            text: 'This reference string faults 9 times with 3 frames and 6 times with 4. LRU has the stack property — more frames can only reduce faults — while FIFO, lacking it, shows Belady’s anomaly. The real trouble is thrashing: give a process fewer frames than its working set and every eviction is soon needed again, fault rate explodes and CPU utilisation falls. The scheduler then sees an idle CPU, admits another process, shrinks everyone’s share and makes it worse. The only fixes are lowering concurrency or adding memory.',
          },
        ],
        takeaways: [
          'A 39-bit address walks four levels per translation; a TLB hit collapses that to one.',
          'A page fault traps in hardware, the kernel fills the page and the instruction re-executes — costing one disk I/O.',
          'LRU has the stack property and cannot hit Belady’s anomaly; too few frames than the working set means thrashing.',
        ],
      },
      {
        id: 'os-filesystem',
        title: 'File Systems',
        lead: 'Disks know block numbers; users want paths, appends and no data loss when the power goes.',
        blocks: [
          {
            t: 'p',
            text: 'A disk understands only “which block”, in 4 KB sectors. Users see a directory tree, names, an appended line, a rename. The layer between does three things: map names to data blocks, gather scattered blocks into variable-length files, and keep metadata from ending up half-old and half-new at power loss. The first two are data-structure problems; the third is the hard part of file-system design.',
          },
          { t: 'h', text: 'inodes and directories' },
          {
            t: 'p',
            text: 'A file’s blocks may lie anywhere on disk, so something must record which blocks this file uses. Unix gathers size, permissions, timestamps and the block list into a fixed-size structure called an inode, one per file, identified by number. A directory is not a special container, just a table from names to inode numbers. ==Path resolution walks those tables level by level==, which is why `mv` within one partition is instant: two directory entries change and no data block moves.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Direct blocks, indirect blocks and the size ceiling',
            code: `#include <stdio.h>

#define BLOCK 4096
#define PTRS (BLOCK / 4)          /* one pointer block holds 1024 four-byte block numbers */
#define DIRECT 12

static double max_bytes(void) {
    double single = PTRS;                 /* single indirect: PTRS blocks */
    double dbl = single * PTRS;
    double triple = dbl * PTRS;
    return (DIRECT + single + dbl + triple) * BLOCK;
}

int main(void) {
    printf("pointers per block %d\n", PTRS);
    printf("12 direct blocks = %d KB\n", DIRECT * BLOCK / 1024);
    printf("max file = %.1f TiB\n", max_bytes() / (1024.0 * 1024 * 1024 * 1024));
    return 0;
}`,
          },
          {
            t: 'p',
            text: 'Twelve direct blocks cover 48 KB, plenty for small files; beyond that comes single indirect, a pointer block holding 1024 block numbers, pushing the ceiling past 4 MB; double and triple indirect stack up to roughly 4 TiB. ==A fixed-size inode buys O(1) lookup, at the cost of extra pointer reads for large files==. Those pointer blocks are cached, so sequential reads touch only a few while random reads miss every time.',
          },
          { t: 'h', text: 'Journaling and crash consistency' },
          {
            t: 'p',
            text: 'Creating a file changes three places: allocate the inode, write the directory entry, update the bitmap. Three writes are not one atomic operation and power can fail between any of them. If the entry lands but the inode was never initialised, the reboot shows a file with a random size. Journaling writes the intended changes sequentially into a circular log, appends a commit record when they are all down, and then replays them into place.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Replaying only committed transactions',
            code: `def replay(log, disk):
  """log entries are (txid, op, key, value) in write order."""
  committed, pending = set(), {}
  for txid, op, key, value in log:
    if op == "COMMIT":
      committed.add(txid)
    else:
      pending.setdefault(txid, []).append((key, value))
  for txid in sorted(committed):        # transactions without a commit record are dropped
    for key, value in pending[txid]:
      disk[key] = value
  return sorted(committed)

disk = {"inode[7].size": 0, "dir[foo]": "?"}
log = [(1, "SET", "inode[7].size", 4096),
       (1, "SET", "dir[foo]", "7"),
       (1, "COMMIT", "", ""),
       (2, "SET", "inode[8].size", 999)]    # transaction 2 dies halfway through
print(replay(log, disk), disk)`,
          },
          {
            t: 'p',
            text: 'Transaction 1 has a commit record, so both changes are replayed; transaction 2 has none, so recovery discards it and the disk returns to a consistent state. ==The commit record is the dividing line: everything before it is void, everything after it must land==. The cost is writing each change twice, which is why file systems offer ordered mode, journaling metadata only: data first, then commit the metadata.',
          },
          { t: 'h', text: 'Copy on write' },
          {
            t: 'p',
            text: 'The alternative to a journal is never modifying old data. Copy-on-write organises metadata as a tree; a modification copies the blocks along the path, edits them, and atomically points the root at the new tree. ==One pointer write completes the whole transaction==, so after a crash you see the old tree or the new one, never a mixture. ZFS, Btrfs and APFS work this way, which makes snapshots almost free: keep the old root.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'A reference count decides whether to copy',
            code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    int refs;
    int *data;
} Frame;

/* check refcount before writing: more than one owner means copy first */
static Frame *cow_write(Frame *f, int idx, int val) {
    if (f->refs > 1) {
        Frame *copy = malloc(sizeof *copy);
        copy->data = malloc(4 * sizeof(int));
        memcpy(copy->data, f->data, 4 * sizeof(int));
        copy->refs = 1;
        f->refs--;                     /* the original stays with the other address space */
        f = copy;
    }
    f->data[idx] = val;
    return f;
}`,
          },
          {
            t: 'p',
            text: 'A count of one writes in place; a count of two copies first. That is exactly the cost model of memory after `fork`: nothing is copied until someone writes, and then only that page. The page-table entry is marked read-only, the write raises a protection fault, and the kernel performs the copy and restores write permission inside the fault handler. ==COW rides on page-table permission bits, not on application cooperation==, so every program gets it for free.',
          },
        ],
        takeaways: [
          'A directory is just a name-to-inode table; an intra-partition mv touches two entries and no data blocks.',
          'Journaling writes changes, then a commit record; recovery replays committed transactions and discards the rest.',
          'Copy-on-write triggers on a read-only page bit and commits with one root write, making snapshots nearly free.',
        ],
      },
      {
        id: 'os-io-syscall',
        title: 'I/O and System Calls',
        lead: 'After one read, data crosses a user buffer, a kernel buffer and the NIC — every hop costs time.',
        blocks: [
          {
            t: 'p',
            text: 'Earlier chapters covered how the kernel manages resources; this one covers how a user program asks for them. There is no ordinary function call between user mode and kernel mode, only a trap instruction: the CPU switches stacks, raises privilege, jumps to a kernel entry point, with arguments in agreed registers. A system call costs tens to hundreds of times a function call, and most high-concurrency server design is about reducing the count.',
          },
          { t: 'h', text: 'Blocking, non-blocking and multiplexing' },
          {
            t: 'p',
            text: 'Calling `read` on a socket with no data suspends the thread by default: blocking I/O. One thread per connection is the obvious design, but ten thousand connections means ten thousand threads — tens of gigabytes of stack alone, never mind the switching. Non-blocking mode returns `EAGAIN` immediately, which leaves polling and burns CPU spinning. I/O multiplexing is the third way: one call asks the kernel which of these descriptors are ready, and sleeps on that single call otherwise.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'Register once with epoll, then wait for notification',
            code: `#include <stdio.h>
#include <sys/epoll.h>
#include <unistd.h>

int main(void) {
    int ep = epoll_create1(0);
    struct epoll_event ev = {.events = EPOLLIN, .data.fd = 0};
    epoll_ctl(ep, EPOLL_CTL_ADD, 0, &ev);      /* the set lives in the kernel */

    struct epoll_event ready[8];
    for (;;) {
        int n = epoll_wait(ep, ready, 8, 1000); /* wait at most one second */
        if (n <= 0) continue;
        for (int i = 0; i < n; i++) {
            char buf[256];
            ssize_t k = read(ready[i].data.fd, buf, sizeof buf);
            if (k <= 0) return 0;
            printf("fd=%d read %zd bytes\n", ready[i].data.fd, k);
        }
    }
    return 0;
}`,
          },
          {
            t: 'p',
            text: 'The difference is registering once versus re-reporting every call. `select` and `poll` copy the whole descriptor set into the kernel each time and scan it linearly — ten thousand connections means ten thousand checks; `epoll` keeps the set in the kernel and returns only the ready ones. ==epoll’s cost scales with the number of ready descriptors, not the number registered==, which is why high-performance servers moved to epoll and kqueue after C10K.',
          },
          { t: 'h', text: 'Zero copy' },
          {
            t: 'p',
            text: 'To send a file over the network, the obvious code is `read` into a user buffer then `write` it out. That round trip copies the data four times: disk to page cache, page cache to user buffer, back to the socket buffer, then to the NIC. The middle two copies are worthless to the program — it never looks at the bytes. Zero copy deletes those pointless moves.',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'sendfile moves data inside the kernel',
            code: `#include <stdio.h>
#include <fcntl.h>
#include <sys/sendfile.h>
#include <sys/stat.h>
#include <unistd.h>

int send_file(int sock, const char *path) {
    int fd = open(path, O_RDONLY);
    struct stat st;
    if (fd < 0 || fstat(fd, &st) < 0) return -1;

    off_t off = 0;
    ssize_t left = st.st_size;
    while (left > 0) {
        ssize_t n = sendfile(sock, fd, &off, left);   /* moved inside the kernel */
        if (n <= 0) break;
        left -= n;
    }
    close(fd);
    return left == 0 ? 0 : -1;
}`,
          },
          {
            t: 'p',
            text: '`sendfile` copies twice: disk to page cache, page cache to NIC (with scatter-gather the NIC may take the page address and let DMA fetch it). User space never sees the bytes: ==copies drop from four to two and context switches from four to two==. The catch is that the data cannot be processed — to compress, encrypt or rewrite headers you must return to user space, or chain through a pipe with `splice`.',
          },
          { t: 'h', text: 'What a system call really costs' },
          {
            t: 'p',
            text: 'Even `getpid`, the cheapest call, costs hundreds of nanoseconds; `write` costs more because it copies data and checks permissions. The gap is stack switching, saving and restoring registers, some TLB entries going stale, branch predictors losing their history, and a permission check on return. ==A system call is dominated by the mode switch, not by the work it does==, so the fixed cost barely depends on payload size — batching calls is what matters.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Same 1 MB, but the call count decides the time',
            code: `import os
import time

devnull = os.open(os.devnull, os.O_WRONLY)
payload = b"x" * 1_000_000

def flush_bytes(chunk):
  t0 = time.perf_counter_ns()
  for i in range(0, len(payload), chunk):
    os.write(devnull, payload[i : i + chunk])
  return (time.perf_counter_ns() - t0) / 1e6      # milliseconds

for size in (1, 16, 1024, 65536):
  print(f"write {size:5d} B per call -> {flush_bytes(size):7.1f} ms")`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Count the calls before timing them',
            text: 'Writing the same 1 MB to `/dev/null`, one byte per call takes over a thousand milliseconds while 64 KB per call takes a fraction of one — three orders of magnitude, with identical byte counts. All of it is the fixed cost of a million calls against sixteen. Absolute numbers swing wildly with CPU, kernel and virtualisation, so do not treat them as a benchmark; use `strace -c` to see the real proportions. ==Turning 100,000 calls into 1,000 beats optimising each call by 20%== — the reason printf buffers, databases group-commit, and networks use writev.',
          },
        ],
        takeaways: [
          'epoll keeps the descriptor set in the kernel and its cost scales with ready descriptors; select and poll re-report the full set each time.',
          'sendfile cuts copies from four to two and switches from four to two, at the price of no user-space processing.',
          'A system call is dominated by mode switching; batching calls beats optimising the call itself.',
        ],
      },
      // __CHAPTERS__
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
