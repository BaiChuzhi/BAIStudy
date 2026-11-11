'use strict';

/**
 * courses/operating-systems.js — 操作系统（进阶 · 8 学时）
 *
 * 内容数据，不是 UI 文案：每门课一个文件，由渲染层直接消费，走
 * renderer/js/catalog.js 那条先例（数据内联在 JS 里，不进 i18n 字典）。
 *
 * 结构遵循 docs/courses-content-schema.md：
 *   - 块是扁平判别式数组，t 只取 p / h / code / list / note / table；
 *   - 行内标记只有 **强调**、==结论==、`代码` 三种，且不嵌套；
 *   - 每段代码 8–24 行，两种语言分工明确：C 讲内核接口与并发原语，
 *     Python 讲调度、置换与恢复算法的可计算模型。
 *
 * 章节顺序即学习顺序：进程线程 → 调度 → 同步 → 虚拟内存 → 文件系统 → I/O。
 * 文中的延迟与容量都是数量级，用来比较相对关系，不是具体型号的规格。
 */
(function (root) {
  const course = {
    id: 'operating-systems',
    title: '操作系统',
    subtitle: '把硬件切成互不干扰的幻觉',
    tagline: '从一次上下文切换讲到 epoll，每层抽象都算一遍它到底省下什么、又付出了什么。',
    level: '进阶',
    icon: 'gear',
    accent: 'amber',
    hours: 8,
    chapters: [
      /* ------------------------------ 第 1 章 ------------------------------ */
      {
        id: 'os-process-thread',
        title: '进程与线程',
        lead: '程序跑起来之后，内核先给它一块谁也碰不到的内存，再给它一个随时会被收走的 CPU。',
        blocks: [
          {
            t: 'p',
            text: '双击一个可执行文件，最先发生的不是执行第一行代码，而是内核配好一套运行环境：一块独立的地址空间、一张打开文件表、一个进程号。这些打包起来叫进程（process）。同一个程序双击两次是两个进程，各自有各自的变量和堆栈；而一个进程内部想同时做几件事，才需要线程（thread）。先分清这两层，后面的调度与同步才有着力点。',
          },
          { t: 'h', text: '地址空间是造出来的幻觉' },
          {
            t: 'p',
            text: '每个进程都以为自己独占一整片内存，从 0 连续排到某个上限。这是内核用页表（page table）拼出来的假象：进程里写的地址是虚拟地址（virtual address），硬件每访问一次就把它翻译成物理地址。==两个进程可以把同一个虚拟地址映射到完全不同的物理页，所以谁也看不见谁的数据==。共享不是默认能力，是内核在页表里显式加同一项才发生的。',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'fork 的返回值是父子进程的分岔口',
            code: `#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    pid_t pid = fork();              /* 返回两次：父得子 pid，子得 0 */
    if (pid == 0) {
        printf("child  pid=%d ppid=%d\\n", getpid(), getppid());
        _exit(7);                    /* 绕开 stdio 缓冲，只结束自己 */
    }
    int status = 0;
    waitpid(pid, &status, 0);        /* 阻塞到子进程退出并回收 */
    printf("parent pid=%d child=%d exit=%d\\n",
           getpid(), pid, WEXITSTATUS(status));
    return 0;
}`,
          },
          {
            t: 'p',
            text: '`fork` 复制出一份几乎一样的进程：代码段只读、直接共享，数据段和堆栈先按写时复制（copy-on-write）共享物理页，谁写谁才真正复制。==父进程拿到子进程的 pid、子进程拿到 0，这是区分两者的唯一手段==。子进程用 `_exit` 而不是 `exit`，是为了跳过从父进程继承来的 stdio 缓冲区，否则同一段输出会打印两次；父进程不 `wait`，子进程退出后残留的进程表项就是僵尸进程（zombie）。',
          },
          { t: 'h', text: '上下文切换的代价' },
          {
            t: 'p',
            text: 'CPU 只有几个核，可运行的进程有几十个，内核只能轮流让它们上。从 A 换到 B 要做三件事：把 A 的寄存器、栈指针、程序计数器存进它的进程控制块（PCB, process control block），把页表基址寄存器换成 B 的，再恢复 B 的现场。前两件是几百条指令的活，第三件才是大头——换页表等于把 TLB 里缓存的翻译全作废，接着一段时间每次访存都要重走页表，数据缓存也是冷的。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '时间片越短，切换开销占比越高',
            code: `def utilization(quantum_ms, save_us=3, warmup_us=8):
  """一次切换的固定成本：保存现场，加上重建 TLB 与缓存的时间。"""
  quantum = quantum_ms * 1000
  overhead = save_us + warmup_us
  return quantum / (quantum + overhead)

for q in (1, 2, 5, 10, 50):
  u = utilization(q)
  print(f"时间片 {q:3d} ms -> 有效利用率 {u:.2%}，浪费 {1 - u:.2%}")`,
          },
          {
            t: 'p',
            text: '时间片 1 ms 时，十来微秒的切换成本吃掉约 1% 的 CPU；拉到 50 ms 只剩万分之几，但一个交互请求最坏要等 50 ms 才轮到。==切换本身不慢，慢的是它让缓存和 TLB 变冷==。这也解释了为什么虚拟机里切换更贵：多一层地址翻译，一趟切换要作废两套 TLB 表项。',
          },
          { t: 'h', text: '线程共享同一份地址空间' },
          {
            t: 'p',
            text: '进程之间传数据要走管道、共享内存或套接字，因为内核挡在中间做隔离。可如果两件事本来就该共享同一批数据——一个线程收包、一个线程解析——再绕一遍内核纯属浪费。线程就是为此存在：同一进程内的多条执行流，共享代码段、数据段、堆和打开的文件表，只各自拥有独立的栈、寄存器和线程控制块。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '两个线程改同一个全局变量',
            code: `#include <pthread.h>
#include <stdio.h>

static int shared = 0;               /* 数据段：两个线程看到同一份 */

static void *worker(void *arg) {
    (void)arg;
    for (int i = 0; i < 100000; i++) shared++;   /* 非原子，会丢更新 */
    return NULL;
}

int main(void) {
    pthread_t t[2];
    for (long i = 0; i < 2; i++) pthread_create(&t[i], NULL, worker, (void *)i);
    for (int i = 0; i < 2; i++) pthread_join(t[i], NULL);
    printf("shared = %d（期望 200000）\\n", shared);
    return 0;
}`,
          },
          {
            t: 'p',
            text: '`shared` 是静态变量，落在数据段，两个线程通过同一张页表访问同一块物理内存，所以自增确实作用在同一个数上。`pthread_create` 只复制运行现场（栈与寄存器），不复制地址空间。==线程的创建与切换比进程便宜一个量级==，因为不用换页表；代价是一个线程写坏指针，整个进程一起崩。`shared++` 编译出来是「读、加、写」三条指令，两个线程交错时后写的那次会覆盖先写的，所以这个程序的输出总小于 200000——这不是偶发故障，是没有同步时的必然结果。',
          },
        ],
        takeaways: [
          '进程有独立地址空间和打开文件表，线程共享地址空间，只各自持有栈与寄存器。',
          '上下文切换要保存现场并换页表，真正贵的是让缓存和 TLB 变冷。',
          'fork 在父进程返回子 pid、在子进程返回 0，这是区分两者的唯一手段，父进程必须 wait 回收。',
        ],
      },

      /* ------------------------------ 第 2 章 ------------------------------ */
      {
        id: 'os-scheduling',
        title: '调度',
        lead: '就绪队列里排着十几个进程，内核每次只能挑一个，挑谁、让它跑多久，决定用户觉得快还是卡。',
        blocks: [
          {
            t: 'p',
            text: '调度（scheduling）没有全局最优解。批处理任务希望吞吐量（throughput）高，交互任务希望响应时间（response time）短，实时任务希望不丢截止时间（deadline）。所有算法都是在这几个指标之间做取舍，所谓「好调度器」只是取舍点选得符合场景。先把两个最朴素的算法算清楚，再看工业界怎么折中。',
          },
          { t: 'h', text: '先来先服务与最短作业优先' },
          {
            t: 'p',
            text: '先来先服务（FCFS, first come first served）按到达顺序排队，实现只要一个队列。它的问题是护航效应（convoy effect）：一个跑了 100 ms 的编译任务排在前面，后面十个 1 ms 的交互任务全得陪它等，平均等待时间被一个长任务彻底拖垮。最短作业优先（SJF, shortest job first）改成每次挑预计运行时间最短的，在非抢占前提下平均等待时间可证明最小，代价是你得先知道每个任务要跑多久。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '同一组任务在 FCFS 与 SJF 下的平均等待',
            code: `def fcfs(jobs):
  t, waits = 0, []
  for name, need in jobs:                 # 按到达顺序，谁先来谁先跑
    waits.append(t)
    t += need
  return sum(waits) / len(waits), t

def sjf(jobs):
  t, waits = 0, []
  for name, need in sorted(jobs, key=lambda j: j[1]):   # 短的插到前面
    waits.append(t)
    t += need
  return sum(waits) / len(waits), t

jobs = [("编译", 100), ("编辑器", 1), ("终端", 2), ("浏览器", 3)]
for name, fn in (("FCFS", fcfs), ("SJF", sjf)):
  avg, total = fn(jobs)
  print(f"{name}: 平均等待 {avg:6.2f} ms, 总完成 {total} ms")`,
          },
          {
            t: 'p',
            text: '同样四个任务，FCFS 的平均等待是 (0+100+101+103)/4 = 76 ms，SJF 是 (0+1+3+6)/4 = 2.5 ms，差了三十倍。注意那个 100 ms 的编译任务被推到最后，它自己的等待从 0 变成 6 ms——==调度优化的是平均值，一定有某个任务变得更差==。真实系统里没人能预知运行时间，Linux 用过去的行为预测下一次，而不是真去问进程。',
          },
          { t: 'h', text: '轮转：用时间片买响应' },
          {
            t: 'p',
            text: '交互式系统等不起 SJF 那种重排，用户敲一个键，进程必须在一百毫秒内被调起来。轮转（RR, round robin）给每个进程固定长度的时间片（quantum），用完就排到队尾，人人有份。时间片是唯一的旋钮：越小响应越快、切换开销占比越高；越大行为越接近 FCFS。==时间片的选择本质是在响应时间和吞吐量之间调一个比例==，通用系统一般取 10 ms 量级。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '轮转的执行序列',
            code: `from collections import deque

def round_robin(jobs, quantum):
  q = deque([name, need] for name, need in jobs)
  now, log = 0, []
  while q:
    name, left = q.popleft()
    run = min(quantum, left)             # 时间片没用完就主动让出
    now += run
    left -= run
    log.append((now, name, left))
    if left:
      q.append([name, left])             # 没跑完就回到队尾
  return log

for done, name, left in round_robin([("A", 5), ("B", 2), ("C", 1)], 2):
  print(f"t={done:2d} 结束一片 {name}，还差 {left} ms")`,
          },
          {
            t: 'p',
            text: '2 ms 的时间片下，1 ms 的 C 和 2 ms 的 B 都在第一轮结束，5 ms 的 A 要排三轮。这里能看出 RR 的性质：完成时间不一定更好，但每个任务第一次被服务的时间有上界，响应时间可控。若所有任务等长，RR 的平均完成时间与 FCFS 相同，那些切换开销就白付了。',
          },
          { t: 'h', text: '多级反馈队列' },
          {
            t: 'p',
            text: '现实中的进程既不知道要跑多久，又明显分成两类：一直在算的，和算一下等一下 I/O 的。多级反馈队列（MLFQ, multi-level feedback queue）设若干优先级不同的队列，新进程进最高级，用完整个时间片还没结束就降一级，在时间片用完之前主动让出则留在原级。短任务和 I/O 密集型任务自然浮在高优先级，CPU 密集型沉到底层拿大时间片。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '三级队列，用完片长就降级',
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
      print(f"t={now:2d} {name} 在 L{lvl} 跑 {run} ms，余 {left - run}")
      if left > run:
        qs[min(lvl + 1, len(qs) - 1)].append([name, left - run])
      break                              # 每轮只跑一个，从最高级往下找

mlfq([("编译", 5), ("终端", 1), ("网络", 2)])`,
          },
          {
            t: 'p',
            text: '1 ms 的终端第一轮就跑完，2 ms 的网络在 L0 用掉 1 ms 后被降到 L1，5 ms 的编译一路降到 L2，才跑完最后 2 ms。规则只有两条：用完整个时间片说明它是 CPU 密集型，降级；提前让出说明它在等 I/O，留级。==MLFQ 用历史行为预测未来，是拿观测代替先验知识的典型==，代价是行为突变时要等几个时间片才能纠正回来；这也正是它被批评的地方，抢 CPU 的程序可以通过在片长末尾主动让出，长期赖在高优先级队列里。',
          },
        ],
        takeaways: [
          '平均等待时间在非抢占 SJF 下最小，但它要求预先知道运行时间，长任务还可能饿死。',
          '轮转用固定时间片换响应时间上界，时间片越小响应越好、切换开销越高。',
          'MLFQ 靠「用完片长降级、主动让出留级」自动分类进程，不需要任何先验信息。',
        ],
      },

      /* ------------------------------ 第 3 章 ------------------------------ */
      {
        id: 'os-sync-deadlock',
        title: '同步与死锁',
        lead: '两个线程同时改一个计数器，结果就少了一点；再加一把锁，又可能谁都动不了。',
        blocks: [
          {
            t: 'p',
            text: '第一章那个 `shared++` 丢了更新，原因是「读、加、写」三步之间可以被切走。任何一段访问共享状态、且不能被交错的代码叫临界区（critical section）。同步要解决的就是让临界区互斥（mutual exclusion）执行，而所有同步原语最终都压在同一条硬件指令上。',
          },
          { t: 'h', text: '互斥锁靠一条原子指令站住' },
          {
            t: 'p',
            text: '最直接的办法是进临界区前拿锁、出临界区放锁。互斥锁（mutex）只有两种状态：加锁（lock）时若已被别人持有就睡眠等待，解锁（unlock）时唤醒一个等待者。它必须由硬件的原子指令支撑，比如比较并交换（CAS, compare-and-swap）或 `xchg`；否则「检查锁是否空闲」与「把锁设成占用」之间本身又是一段临界区，问题原地打转。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '把自增夹在 lock / unlock 之间',
            code: `#include <pthread.h>
#include <stdio.h>

static long shared = 0;
static pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER;

static void *worker(void *arg) {
    (void)arg;
    for (int i = 0; i < 1000000; i++) {
        pthread_mutex_lock(&mu);
        shared++;                    /* 临界区：读、加、写不能被交错 */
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
    printf("shared = %ld\\n", shared);  /* 恒为 2000000 */
    return 0;
}`,
          },
          {
            t: 'p',
            text: '两个线程各做一百万次自增，夹在锁之间后严格串行，结果恒为 2000000。锁的代价是并发度归零：这段时间另一个线程只是睡着，什么也做不了。==锁保护的是数据不变量，不是代码行==——真正要守的是「余额与流水必须一起更新」这类关系，所以临界区按不变量划边界，能挪到锁外的一定挪出去。',
          },
          { t: 'h', text: '条件变量把等待变成睡眠' },
          {
            t: 'p',
            text: '「等队列非空」这种需求，光靠锁做不了：拿到锁发现是空，只能放开再立刻去抢，这叫忙等（busy waiting），白烧 CPU，还容易在放锁和重抢之间被插队。条件变量（condition variable）把「等条件成立」变成一次睡眠：`pthread_cond_wait` 原子地释放锁并睡下，被 `pthread_cond_signal` 唤醒后重新加锁返回。原子是关键词，否则「检查条件」与「睡下」之间会丢掉那次唤醒。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '有界缓冲区的生产与消费',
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
            text: '两个 `while` 都不能写成 `if`。`pthread_cond_wait` 返回不代表条件成立：可能被信号打断（虚假唤醒，spurious wakeup），也可能醒来时另一个消费者已经把唯一那个元素抢走了。==醒来必须重新检查条件==，循环是最省事也最不会错的写法。`signal` 只唤醒一个等待者，配 `while` 后唤错人也不会出错。',
          },
          { t: 'h', text: '死锁与银行家算法' },
          {
            t: 'p',
            text: '线程 A 拿着锁 1 等锁 2，线程 B 拿着锁 2 等锁 1，谁都不放，系统停在这里。死锁（deadlock）成立要四个条件同时满足：互斥、持有并等待、不可抢占、循环等待。==破坏其中任意一个，死锁就不可能发生==，工程上最常用的是第四条——给所有锁定一个全局顺序，任何线程都按这个顺序加锁。四个条件只说明「有没有可能」，判断当下会不会真死还得看剩余资源：银行家算法（banker’s algorithm）让每个进程声明最大需求，每次批准前先试算一次分配，再找一条能让所有进程依次跑完的顺序（安全序列，safe sequence），找得到就放行，找不到就让请求方等。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '找一条安全序列',
            code: `def safe(avail, alloc, need):
  work, done, order = avail[:], [False] * len(alloc), []
  while len(order) < len(alloc):
    for i, finished in enumerate(done):
      if not finished and all(n <= w for n, w in zip(need[i], work)):
        work = [w + a for w, a in zip(work, alloc[i])]   # 假设它跑完归还
        done[i] = True
        order.append(i)
        break
    else:
      return None                       # 一轮下来没人能推进，不安全
  return order

avail = [3, 3, 2]
alloc = [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]]
need  = [[7, 4, 3], [1, 2, 2], [6, 0, 0], [0, 1, 1], [4, 3, 1]]
print(safe(avail, alloc, need))`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '银行家算法在生产里几乎没人用',
            text: '上面这组数据的安全序列是 P1、P3、P0、P2、P4：每一步都能找到需求不超过当前可用量的进程，假设它跑完归还全部资源，再看下一个。但算法要求进程事先声明最大需求，真实程序很少给得出；进程一多，每次请求都要扫一遍全表。工程上更常见的是锁排序加 `trylock` 超时退避，死锁检测（资源分配图找环）只在数据库这类场景才划算。',
          },
        ],
        takeaways: [
          '互斥锁必须建立在 CAS 之类的原子指令上，锁保护的是数据不变量而不是代码行。',
          'pthread_cond_wait 返回后条件可能又变了，必须用 while 重新检查，不能用 if。',
          '死锁四条件为互斥、持有并等待、不可抢占、循环等待，破坏任意一条即可避免死锁。',
        ],
      },

      /* ------------------------------ 第 4 章 ------------------------------ */
      {
        id: 'os-virtual-memory',
        title: '虚拟内存',
        lead: '物理内存只有十几 GB，每个进程却都以为自己独占整片地址空间，还能跑得比内存大。',
        blocks: [
          {
            t: 'p',
            text: '第一章说进程的地址空间是页表拼出来的假象，这一章把它拆开：地址怎么翻译、翻译结果缓存在哪、访问的页不在内存时谁来补、内存满了换谁出去。虚拟内存（virtual memory）一次解决四个问题——隔离、按需分配、共享，以及「程序比物理内存大也能跑」。',
          },
          { t: 'h', text: '页表为什么必须分级' },
          {
            t: 'p',
            text: '把地址空间切成固定大小的页（page，常见 4 KB），物理内存切成同样大小的页框（frame）。页表记录「虚拟页号到物理页框号」的映射，每个进程一张。问题是它太大：32 位地址、4 KB 页，虚拟页有一百万个，每项 4 字节就是 4 MB，每个进程一份，切换还要整张换掉。多级页表（multi-level page table）把页表本身也分页，没用到的那段根本不分配。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '把 39 位虚拟地址切成四段',
            code: `#include <stdio.h>

#define PTE_PER_TABLE 512
#define PAGE_OFFSET 12

/* x86-64 四级页表：L1/L2/L3 各 9 位，末 12 位是页内偏移 */
static void split(unsigned long va) {
    printf("va=0x%09lX  L1=%3lu L2=%3lu L3=%3lu off=%4lu\\n",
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
            text: '每一级页表项指向下一级的一张表，一层层查到页框号，加上偏移才是物理地址。走一次翻译要读四次内存：三级页表加数据本身。多级页表的收益在稀疏：一个只用代码段和栈的进程，中间两级的大片页表项根本不存在，实际占用远小于平铺的 4 MB。==分级不是为了省一次计算，而是为了省掉那些永远用不到的页表项==。',
          },
          { t: 'h', text: 'TLB 与缺页' },
          {
            t: 'p',
            text: '每次访存都读四次内存，比数据访问本身贵三倍，所以 CPU 里放一个小而快的相联缓存专存最近的翻译结果，叫转译后备缓冲器（TLB, translation lookaside buffer），通常几十到几百项。程序有局部性，命中率常在 99% 以上。TLB 未命中要硬件或内核走一遍页表（页表遍历，page walk）；进程切换若换了页表，还得刷掉 TLB 或给它打上地址空间标识（ASID）。',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'TLB 命中率对平均访存时间的影响',
            code: `def eat(hit_rate, tlb_ns=1, mem_ns=100, levels=4):
  hit = tlb_ns + mem_ns                       # 命中：查 TLB 再取数据
  miss = tlb_ns + levels * mem_ns + mem_ns    # 缺失：走完页表再取数据
  return hit_rate * hit + (1 - hit_rate) * miss

for hr in (0.90, 0.98, 0.99, 0.995):
  print(f"TLB 命中率 {hr:5.3f} -> 平均访存 {eat(hr):6.1f} ns")
print(f"没有 TLB（每次都走页表）: {eat(0):.1f} ns")`,
          },
          {
            t: 'p',
            text: '命中时一次访存 101 ns，全缺失 501 ns。命中率 99% 时平均 105 ns，几乎等于理想值；掉到 90% 就涨到 141 ns，慢了近四成。缺页（page fault）是另一回事：页表项存在但页不在内存，硬件触发异常，内核分配页框、从交换区读回、改页表，再重新执行那条指令。==缺页由硬件陷入、内核处理，进程本身完全察觉不到==，代价是一次磁盘 I/O。',
          },
          { t: 'h', text: '置换策略' },
          {
            t: 'p',
            text: '内存满了要挑一页换出。最优置换（OPT）换掉未来最久不用的那页，需要预知未来，只能当基准。先进先出（FIFO）最简单，却有 Belady 异常：页框变多、缺页反而变多。最近最少使用（LRU, least recently used）利用时间局部性，效果接近 OPT，但精确实现要给每次访问打时间戳。时钟算法（Clock）用一位访问位近似：指针扫过，访问位为 1 就清零放过，为 0 就换出。',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'LRU 的缺页次数',
            code: `from collections import OrderedDict

def lru_faults(refs, frames):
  box, faults = OrderedDict(), 0
  for page in refs:
    if page in box:
      box.move_to_end(page)            # 命中：移到最近使用的一端
      continue
    faults += 1
    if len(box) == frames:
      box.popitem(last=False)          # 换出最久未使用的那页
    box[page] = None
  return faults

refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2]
print("3 个页框:", lru_faults(refs, 3), " 4 个页框:", lru_faults(refs, 4))`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '抖动：换页算法救不了内存不够',
            text: '这串引用在 3 个页框下缺页 9 次，4 个页框下 6 次。LRU 有栈性质（stack property），页框变多缺页只会减少，FIFO 没有这条性质才会出现 Belady 异常。真正的麻烦是抖动（thrashing）：分给进程的页框少于它的工作集（working set，近期真正在用的页集合），每次换出不久又要换回，缺页率飙升，CPU 利用率反而掉下去。此时调度器看到 CPU 空闲会再放新进程进来，页框更少，情况继续恶化，唯一的解法是降低并发度或加内存。',
          },
        ],
        takeaways: [
          '39 位虚拟地址走四级页表要四次访存，TLB 命中把翻译成本压到一次。',
          '缺页由硬件触发异常、内核补页后重执行指令，代价是一次磁盘 I/O。',
          'LRU 具备栈性质不会出现 Belady 异常；页框少于工作集时抖动，只能减并发或加内存。',
        ],
      },

      /* ------------------------------ 第 5 章 ------------------------------ */
      {
        id: 'os-filesystem',
        title: '文件系统',
        lead: '磁盘只认扇区号，用户要的是路径、追加一行和断电不丢数据。',
        blocks: [
          {
            t: 'p',
            text: '磁盘只认「第几个块」，读写的是 4 KB 的扇区。用户看到的却是目录树、文件名、追加一行、重命名。中间这层要做三件事：把名字映射到数据块，把散落的块组织成可变长的文件，以及在断电那一刻保证元数据不半新半旧。前两件是数据结构问题，第三件才是文件系统设计里最难的部分。',
          },
          { t: 'h', text: 'inode 与目录' },
          {
            t: 'p',
            text: '文件的数据块可以散落在磁盘任何位置，所以需要一处记录「这个文件用了哪些块」。Unix 把大小、权限、时间戳、块列表这些元数据收进一个固定大小的结构，叫索引节点（inode），每个文件一个，用编号标识。目录（directory）不是特殊容器，只是一张「文件名到 inode 号」的表。==路径解析就是沿目录表逐级查 inode 号==，所以同分区内 `mv` 瞬间完成：只改两个目录项，数据块一个都没动。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '直接块、间接块与文件大小上限',
            code: `#include <stdio.h>

#define BLOCK 4096
#define PTRS (BLOCK / 4)          /* 一个指针块能放 1024 个 4 字节块号 */
#define DIRECT 12

static double max_bytes(void) {
    double single = PTRS;                 /* 一级间接：PTRS 个块 */
    double dbl = single * PTRS;
    double triple = dbl * PTRS;
    return (DIRECT + single + dbl + triple) * BLOCK;
}

int main(void) {
    printf("每块可存指针 %d 个\\n", PTRS);
    printf("12 个直接块 = %d KB\\n", DIRECT * BLOCK / 1024);
    printf("最大文件 = %.1f TiB\\n", max_bytes() / (1024.0 * 1024 * 1024 * 1024));
    return 0;
}`,
          },
          {
            t: 'p',
            text: '12 个直接块只够 48 KB，小文件完全够用；超过就走一级间接，指针块里存 1024 个块号，上限抬到 4 MB 出头；二级、三级逐层叠上去，最大约 4 TiB。==固定大小的 inode 换来 O(1) 定位，代价是大文件要多读几次指针块==。这些指针块本身会被缓存，顺序读大文件只触及很少几个，随机读才会每次都缺。',
          },
          { t: 'h', text: '日志与崩溃一致性' },
          {
            t: 'p',
            text: '创建一个文件要改三处：分配 inode、写目录项、更新位图。三者不是一个原子操作，断电可以停在任意一步。若目录项写了、inode 还没初始化，重启后就会看到一个大小是随机值的文件。日志（journaling）的思路是把「打算做的改动」先顺序写进一块环形日志区，写完后打一条提交记录（commit record），再回放到真正的位置。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '恢复时只重放已提交的事务',
            code: `def replay(log, disk):
  """log 元素为 (事务号, 操作, 键, 值)，按写入顺序排列。"""
  committed, pending = set(), {}
  for txid, op, key, value in log:
    if op == "COMMIT":
      committed.add(txid)
    else:
      pending.setdefault(txid, []).append((key, value))
  for txid in sorted(committed):        # 没有提交记录的事务整段丢弃
    for key, value in pending[txid]:
      disk[key] = value
  return sorted(committed)

disk = {"inode[7].size": 0, "dir[foo]": "?"}
log = [(1, "SET", "inode[7].size", 4096),
       (1, "SET", "dir[foo]", "7"),
       (1, "COMMIT", "", ""),
       (2, "SET", "inode[8].size", 999)]    # 事务 2 写到一半断电
print(replay(log, disk), disk)`,
          },
          {
            t: 'p',
            text: '事务 1 有提交记录，两条改动都被重放；事务 2 只写了一半，日志里找不到它的 COMMIT，恢复时整段丢弃，磁盘回到一致状态。==提交记录就是那道分界线，写它之前的改动全部作废，写它之后的必须全部生效==。代价是每笔改动写两遍，所以文件系统提供只记元数据的折中：数据先落盘，再提交元数据。',
          },
          { t: 'h', text: '写时复制' },
          {
            t: 'p',
            text: '日志的替代方案是根本不改旧数据。写时复制（COW, copy-on-write）把元数据组织成一棵树，修改时不动原来的块，而是把沿途的块各复制一份、改好、再让根指针原子地指过去。==一次指针写入就完成整次提交==，崩溃后要么看到旧树，要么看到新树，不存在中间状态。ZFS、Btrfs、APFS 都走这条路，快照因此几乎免费——留着旧根就行。',
          },
          {
            t: 'code',
            lang: 'c',
            title: '引用计数决定要不要复制',
            code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    int refs;
    int *data;
} Frame;

/* 写之前看引用计数：多于一个就先复制，谁写谁复制 */
static Frame *cow_write(Frame *f, int idx, int val) {
    if (f->refs > 1) {
        Frame *copy = malloc(sizeof *copy);
        copy->data = malloc(4 * sizeof(int));
        memcpy(copy->data, f->data, 4 * sizeof(int));
        copy->refs = 1;
        f->refs--;                     /* 原页留给另一个地址空间 */
        f = copy;
    }
    f->data[idx] = val;
    return f;
}`,
          },
          {
            t: 'p',
            text: '引用计数为 1 时直接改，为 2 时先复制再改，这就是 `fork` 之后父子进程共享内存的成本模型：没人写就一页也不复制，一旦写才复制那一页。页表项在这里被标成只读，写操作触发保护错误，内核在异常处理里完成复制并把它改回可写。==COW 靠页表权限位实现，不靠应用配合==，所以任何程序都能免费获得这个优化。',
          },
        ],
        takeaways: [
          '目录只是「文件名到 inode 号」的表，同分区 mv 只改目录项，数据块不动。',
          '日志先顺序写改动再写提交记录，恢复时只重放已提交的事务，其余整段丢弃。',
          '写时复制靠页表只读位触发复制，一次根指针写入即完成提交，快照近乎免费。',
        ],
      },

      /* ------------------------------ 第 6 章 ------------------------------ */
      {
        id: 'os-io-syscall',
        title: 'I/O 与系统调用',
        lead: '一次 read 之后，数据要穿过用户缓冲区、内核缓冲区和网卡，每一层搬运都要时间。',
        blocks: [
          {
            t: 'p',
            text: '前面几章讲内核怎么管资源，这一章讲用户程序怎么向内核对资源。用户态和内核态之间没有普通函数调用，只有陷阱（trap）指令：CPU 换栈、提权、跳到内核入口，参数按约定放在寄存器里。一次系统调用（system call）比一次函数调用贵几十到上百倍，高并发服务器的多数设计都在减少这个次数。',
          },
          { t: 'h', text: '阻塞、非阻塞与多路复用' },
          {
            t: 'p',
            text: '对网络套接字调 `read`，数据没到时默认把当前线程挂起，这叫阻塞 I/O（blocking I/O）。一个线程服务一个连接最直观，但一万个连接就要一万个线程，光栈就吃掉几十 GB，切换也扛不住。非阻塞（non-blocking）改成「没数据立刻返回 EAGAIN」，可这样只能轮询，把 CPU 烧在空转上。多路复用（I/O multiplexing）是第三条路：一次调用问内核「这批描述符里哪些就绪」，没就绪就睡在这一个调用上。',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'epoll 注册一次，之后等通知',
            code: `#include <stdio.h>
#include <sys/epoll.h>
#include <unistd.h>

int main(void) {
    int ep = epoll_create1(0);
    struct epoll_event ev = {.events = EPOLLIN, .data.fd = 0};
    epoll_ctl(ep, EPOLL_CTL_ADD, 0, &ev);      /* 集合留在内核里 */

    struct epoll_event ready[8];
    for (;;) {
        int n = epoll_wait(ep, ready, 8, 1000); /* 最多等 1 秒 */
        if (n <= 0) continue;
        for (int i = 0; i < n; i++) {
            char buf[256];
            ssize_t k = read(ready[i].data.fd, buf, sizeof buf);
            if (k <= 0) return 0;
            printf("fd=%d 读到 %zd 字节\\n", ready[i].data.fd, k);
        }
    }
    return 0;
}`,
          },
          {
            t: 'p',
            text: '关键差别在注册一次还是每次重报。`select` 与 `poll` 每次调用都要把整个描述符集合从用户态拷进内核、内核再线性扫一遍，一万个连接就是一万次检查；`epoll` 把集合留在内核里，只返回就绪的那几个。==epoll 的开销与就绪描述符数成正比，而不是与注册总数成正比==，这就是 C10K 之后高性能服务器全面转向 epoll 与 kqueue 的原因。',
          },
          { t: 'h', text: '零拷贝' },
          {
            t: 'p',
            text: '把文件内容发到网络，最直白的写法是 `read` 到用户缓冲区再 `write` 出去。这一来一回，数据被拷了四次：磁盘到页缓存、页缓存到用户缓冲、用户缓冲回 socket 缓冲、socket 缓冲到网卡。中间两次对程序毫无价值——它根本没看这些字节。零拷贝（zero-copy）就是删掉这些无谓的搬运。',
          },
          {
            t: 'code',
            lang: 'c',
            title: 'sendfile 在内核里直接搬',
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
        ssize_t n = sendfile(sock, fd, &off, left);   /* 只在内核里搬 */
        if (n <= 0) break;
        left -= n;
    }
    close(fd);
    return left == 0 ? 0 : -1;
}`,
          },
          {
            t: 'p',
            text: '`sendfile` 只做两次拷贝：磁盘到页缓存，页缓存到网卡（支持分散聚集的网卡甚至只把页地址交给 DMA）。用户态从头到尾没见过这些字节，==拷贝次数从 4 降到 2，上下文切换从 4 次降到 2 次==。代价是数据不能被加工：要压缩、加密、改协议头，就得回到用户态，或者用 `splice` 在管道之间接力。',
          },
          { t: 'h', text: '系统调用的真实开销' },
          {
            t: 'p',
            text: '一次 `getpid` 这种最便宜的调用，在普通机器上也要几百纳秒；`write` 更贵，因为它还要拷贝数据、检查权限。差在换栈、保存恢复寄存器、部分 TLB 表项失效、分支预测器失效，返回时再做一轮权限检查。==系统调用的成本主要是模式切换，不是它干的活==，所以固定开销与传输量关系不大，把调用合并起来才是重点。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '同样 1 MB，调用次数决定总耗时',
            code: `import os
import time

devnull = os.open(os.devnull, os.O_WRONLY)
payload = b"x" * 1_000_000

def flush_bytes(chunk):
  t0 = time.perf_counter_ns()
  for i in range(0, len(payload), chunk):
    os.write(devnull, payload[i : i + chunk])
  return (time.perf_counter_ns() - t0) / 1e6      # 换算成毫秒

for size in (1, 16, 1024, 65536):
  print(f"每次写 {size:5d} B -> {flush_bytes(size):7.1f} ms")`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '先数调用次数，再谈单次耗时',
            text: '同样 1 MB 写向 `/dev/null`，每次 1 字节要一千多毫秒，每次 64 KB 只要零点几毫秒，相差三个数量级，而两种写法拷贝的字节数完全一样——差距全在 100 万次与 16 次调用的固定开销上。绝对值受 CPU、内核版本和虚拟化影响很大，别当性能指标用，想看真实占比用 `strace -c` 数调用次数。==把 10 万次调用合并成 1000 次，比把每次调用优化 20% 划算得多==，这也解释了 `printf` 带缓冲、数据库做组提交、网络用 `writev` 一次提交多个缓冲区。',
          },
        ],
        takeaways: [
          'epoll 把描述符集合留在内核，开销与就绪数成正比；select 与 poll 每次重报全量集合。',
          'sendfile 把拷贝从 4 次降到 2 次、切换从 4 次降到 2 次，代价是数据无法被用户态加工。',
          '系统调用的开销主要来自模式切换，合并调用次数比优化单次实现更有效。',
        ],
      },
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
