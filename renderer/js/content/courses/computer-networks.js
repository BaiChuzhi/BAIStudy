'use strict';

/**
 * courses/computer-networks.js — 计算机网络（基础 · 6 学时）
 *
 * 内容数据，不是 UI 文案：每门课一个文件，由渲染层直接消费，走
 * renderer/js/catalog.js 那条先例（数据内联在 JS 里，不进 i18n 字典）。
 *
 * 结构遵循 docs/courses-content-schema.md：
 *   - 块是扁平判别式数组，t 只取 p / h / code / list / note / table；
 *   - 行内标记只有 **强调**、==结论==、`代码` 三种，且不嵌套；
 *   - 每段代码 8–24 行，两种语言分工明确：Python 讲协议报文的字节布局与
 *     可计算模型，JS 讲浏览器侧能直接观察到的行为（计时、报文拼接、重试）。
 *
 * 章节顺序即学习顺序：分层 → TCP → UDP 与 QUIC → HTTP → 抓包排查。
 * 文中的毫秒数都是量级，用来比较相对关系，不是具体链路的质量报告。
 */
(function (root) {
  const course = {
    id: 'computer-networks',
    title: '计算机网络',
    subtitle: '把一次请求拆成能测量的四段',
    tagline: '从网线里的一个字节讲到 HTTP/3 的流，每一层都算清楚它加了什么、省下了什么。',
    level: '基础',
    icon: 'globe',
    accent: 'rose',
    hours: 6,
    chapters: [
      /* ------------------------------ 第 1 章 ------------------------------ */
      {
        id: 'net-layering',
        title: '分层与封装',
        lead: '在地址栏回车之后，请求要先被切成字节、套上三四个头，才谈得上「发出去」。',
        blocks: [
          {
            t: 'p',
            text: '在地址栏敲下回车，到页面上出现第一个字，中间只过了两百来毫秒，可这条路上发生了四件互不相干的事：把域名换成 IP 地址、在两端之间建立一条能重传的通道、用双方都懂的格式描述「我要哪个页面」、再把比特铺到网线上。任何一层想独自做完这四件事都会失控，所以网络被切成若干层，每层只解决一个问题。',
          },
          { t: 'h', text: '每层只跟对端的同一层对话' },
          {
            t: 'p',
            text: '分层的具体形态是协议栈（protocol stack）：应用层、传输层、网络层、链路层依次向下，发送方每经过一层就套一层头，接收方每剥掉一层就交给上一层。约束只有一条——每层只跟对端的同一层对话，浏览器写下的 HTTP 请求，不关心中间经过了十二个路由器。==封装（encapsulation）就是每层把自己的控制信息加成头部，一层层套上去==。',
          },
          {
            t: 'table',
            head: ['层', '数据单元', '这一层认的地址', '例子'],
            rows: [
              ['应用层', '报文（message）', 'URL、域名', 'HTTP、DNS'],
              ['传输层', '段（segment）/ 数据报（datagram）', '端口号', 'TCP、UDP'],
              ['网络层', '包（packet）', 'IP 地址', 'IP、ICMP'],
              ['链路层', '帧（frame）', 'MAC 地址', '以太网、Wi-Fi'],
            ],
          },
          {
            t: 'p',
            text: '头部的作用跟信封一样：应用层写好的正文，传输层在外面写上端口号，网络层再写双方的 IP，链路层贴上 MAC 地址。收件方从外往里拆，每拆一层就知道该交给谁，所以把 Wi-Fi 换成 4G，上面的 HTTP 一行都不用改。下面这段不看内核，直接用 `struct` 拼一只 UDP 报文，验证「头部就是字节」。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '手工拼一个 UDP 报文，头部就是这些字节',
            code: `import socket
import struct

def checksum(buf):
    if len(buf) % 2:
        buf += bytes(1)                 # 补齐 16 位对齐
    total = sum(struct.unpack("!" + "H" * (len(buf) // 2), buf))
    while total >> 16:
        total = (total & 0xFFFF) + (total >> 16)
    return ~total & 0xFFFF

def udp_packet(src, dst, sport, dport, payload):
    udp = struct.pack("!HHHH", sport, dport, 8 + len(payload), 0) + payload
    pseudo = struct.pack("!4s4sBBH", socket.inet_aton(src),
                         socket.inet_aton(dst), 0, 17, len(udp))
    udp = udp[:6] + struct.pack("!H", checksum(pseudo + udp)) + udp[8:]
    ip = struct.pack("!BBHHHBBH4s4s", 0x45, 0, 20 + len(udp), 0, 0, 64, 17, 0,
                     socket.inet_aton(src), socket.inet_aton(dst))
    return ip + udp

pkt = udp_packet("10.0.0.2", "10.0.0.9", 53000, 53, b"hi")
print(len(pkt), "字节，版本与首部长度 =", hex(pkt[0]))`,
          },
          {
            t: 'p',
            text: '格式串开头的 `!` 是大端（网络字节序），`H` 是两字节无符号整数，`4s` 是四字节定长串；`0x45` 拆开是版本 4 加首部长度 5，5 × 4 = 20 字节。==IP 的校验和只覆盖头部，UDP 的校验和还要拼上伪头部（pseudo header），把源与目的 IP 一起算进去==，否则 IP 头在途中被改都发现不了。',
          },
          { t: 'h', text: '封装有上限：MTU 与分片' },
          {
            t: 'p',
            text: '链路层一帧装不下无限多的数据，以太网的上限是 1500 字节，这个值叫最大传输单元（MTU, maximum transmission unit）。减去 IP 头 20 字节、TCP 头 20 字节，一次能交给应用的就是 1460 字节，也就是最大报文段长度（MSS, maximum segment size）。超过这个数只能在 IP 层切成分片（fragment），到对端再拼回去。下面算几种典型大小各需要几帧。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '不同大小的数据落到链路上要几帧',
            code: `ETH_H, IP_H, TCP_H, UDP_H = 14, 20, 20, 8
MTU = 1500                              # 链路层一帧能装的最大 IP 包

def plan(payload, proto="tcp"):
    l4 = TCP_H if proto == "tcp" else UDP_H
    mss = MTU - IP_H - l4               # 一个包最多装这么多应用数据
    frames = -(-payload // mss)         # 向上取整
    wire = ETH_H + frames * (IP_H + l4) + payload
    return mss, frames, wire

for size in (120, 1200, 1460, 9000):
    mss, n, wire = plan(size)
    print(f"数据 {size:5d} B: MSS={mss} 帧数={n} 线上 {wire} B, 头部 {wire - size} B")`,
          },
          {
            t: 'p',
            text: '1200 字节一帧就装下，1460 字节刚好卡在边界，9000 字节要切成七帧——只要有任意一帧丢了，整条报文都得重传，==分片把「丢一个包」的代价放大成「丢整条报文」==。实际路径的 MTU 往往比 1500 更小（PPPoE 是 1492，隧道可能只有 1400），路径 MTU 发现（PMTUD, path MTU discovery）靠 ICMP 的「需要分片」消息回传，这条 ICMP 一旦被防火墙吞掉，就会表现为小请求正常、大上传卡死。请求到底慢在哪一段，同样可以分段量出来：',
          },
          {
            t: 'code',
            lang: 'js',
            title: '用 resource timing 把一次请求切成几段',
            code: `async function trace(url) {
  await fetch(url, { cache: 'no-store' }).then((r) => r.text());
  const all = performance.getEntriesByType('resource');
  const entry = all.find((e) => e.name === url) || {};
  const gap = (from, to) => (from > 0 && to > 0 ? Math.round(to - from) : 0);
  console.log('DNS   ' + gap(entry.domainLookupStart, entry.domainLookupEnd) + ' ms');
  console.log('TCP   ' + gap(entry.connectStart, entry.connectEnd) + ' ms');
  console.log('TLS   ' + gap(entry.secureConnectionStart, entry.connectEnd) + ' ms');
  console.log('TTFB  ' + gap(entry.requestStart, entry.responseStart) + ' ms');
  console.log('body  ' + gap(entry.responseStart, entry.responseEnd) + ' ms');
  return entry;
}
trace('https://example.com/favicon.ico');`,
          },
          {
            t: 'p',
            text: '连接复用时 DNS 与 TCP 两段会是 0——域名在缓存里，连接还开着，这时候只有 TTFB 值得看。==先量出时间花在哪一层，再决定去查哪个协议的行为==，比笼统地怀疑「网络慢」有效得多；反过来，如果 DNS 段经常上百毫秒，再怎么优化页面资源也没用。',
          },
        ],
        takeaways: [
          '每层只跟对端的同一层对话，封装是逐层加头、解封装是逐层拆头，换掉链路层不影响上面的 HTTP。',
          '以太网 MTU 是 1500 字节，减去 IP 与 TCP 头后 MSS 为 1460 字节，超过就分片，分片会放大丢包代价。',
          'resource timing 的 domainLookup、connect、responseStart 三段能直接指认耗时发生在哪一层。',
        ],
      },

      /* ------------------------------ 第 2 章 ------------------------------ */
      {
        id: 'net-tcp',
        title: 'TCP 与可靠性',
        lead: 'IP 只保证尽力而为，包会丢、会乱序、会重复。TCP 在这片地基上造出一条看不见丢字节的管道。',
        blocks: [
          {
            t: 'p',
            text: '网络层交上来的东西并不可靠：路由器队列满了就丢包，链路拥塞会让包乱序到达，重传又可能造成重复。用户要的却是「文件下完就是完整的」。传输控制协议（TCP, transmission control protocol）的全部工作就是把这三种故障挡在应用之外，向上提供一条有序、可靠、按字节编号的流。',
          },
          { t: 'h', text: '三次握手：先确认双方都能收发' },
          {
            t: 'p',
            text: '发第一个包之前，双方谁都不知道对方能不能收、能不能发、从哪个序号开始计数。三次握手（three-way handshake）就是互换这三件事：客户端发 SYN 带上自己的初始序号（ISN, initial sequence number），服务端回 SYN + ACK 带上自己的 ISN 并确认对方的，客户端再回一个 ACK 确认。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '握手过程中两端的状态与序号',
            code: `def handshake(drop_third=False):
    log = []
    client, server = "CLOSED", "LISTEN"
    client = "SYN_SENT"
    log.append((client, server, "SYN seq=1000"))
    server, ack = "SYN_RCVD", 1001
    log.append((client, server, "SYN+ACK seq=5000 ack=" + str(ack)))
    if drop_third:                        # 第三个包丢了，客户端只能重发 SYN
        log.append((client, server, "ACK 丢失，超时后重传 SYN"))
        return log
    client, server = "ESTABLISHED", "ESTABLISHED"
    log.append((client, server, "ACK ack=5001，双方都能收发了"))
    return log

for c, s, line in handshake():
    print(f"{c:<12}{s:<12}{line}")`,
          },
          {
            t: 'p',
            text: '两次不够，是因为服务端无法确认「客户端确实收到了我的 SYN」。一个在链路里滞留很久的旧 SYN 到达时，服务端会以为这是新连接，回 SYN + ACK 后单方面进入已建立状态，白白占着资源等一个不会来的 ACK。==第三次 ACK 让服务端确认对方在线、序号已被接受==。关闭要四次挥手，因为 TCP 是全双工：一方发完只表示「我不再发了」，另一方还可以继续发，这段状态叫半关闭（half-close）。',
          },
          { t: 'h', text: '滑动窗口：让管道一直有数据' },
          {
            t: 'p',
            text: '最早的做法是停等（stop-and-wait）：发一段，等确认，再发下一段。链路上一个来回 40 ms、一段 1460 字节，算下来只有 292 kbps，绝大部分时间管道是空的。滑动窗口（sliding window）让发送方在收到确认前也能连续发多段，窗口大小就是「最多允许多少字节在途」，接收方用头里的窗口字段告诉对方自己还剩多少缓冲。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '窗口三个位置、一个丢失的段',
            code: `def transfer(total=8, window=3, lost=4):
    base, nxt, clock, timeouts = 0, 0, 0, 0
    inflight, dropped = {}, {lost}
    while base < total:
        while nxt < total and nxt < base + window:   # 窗口有空位就继续发
            inflight[nxt] = clock
            nxt += 1
        clock += 1
        arrived = [s for s in inflight if s not in dropped]
        for s in arrived:
            del inflight[s]
        while base in arrived:                       # 累积确认只认连续前缀
            base += 1
        for s in [s for s in inflight if clock - inflight[s] >= 3]:
            del inflight[s]
            dropped.discard(s)                       # 重传的那次不再丢
            nxt = min(nxt, s)
            timeouts += 1
        print(f"t={clock:2d} base={base} 在途={sorted(inflight)}")
    return timeouts

print("超时重传", transfer(), "次")`,
          },
          {
            t: 'p',
            text: '`base` 是第一个没被确认的段，`nxt` 是下一个要发的段，两者之差不能超过窗口。接收方只对连续到达的前缀做累积确认（cumulative ACK），所以 4 号段丢了以后，即使 5、6 已经到了也只能一直回 ACK 4，`base` 卡在 4 不动。发送方连着收到三个重复 ACK，就立刻快重传（fast retransmit）4 号段，不必等那个三倍 RTT 的超时定时器。',
          },
          { t: 'h', text: '拥塞控制：网络比接收方更容易先撑不住' },
          {
            t: 'p',
            text: '接收窗口只说明对方还有多少缓冲，没说路径上的路由器扛不扛得住。拥塞控制（congestion control）为此再维护一个拥塞窗口（congestion window, cwnd），实际能发多少取两者较小值。慢启动（slow start）阶段每个 RTT 把 cwnd 翻倍，直到碰到慢启动阈值（ssthresh）；之后进入拥塞避免（congestion avoidance），每个 RTT 只加一个 MSS。丢包时把 ssthresh 砍半、cwnd 退回一半，这是乘性减小（multiplicative decrease），配合平时的加性增大（additive increase），合起来就是 AIMD。',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'cwnd 在每个 RTT 的变化',
            code: `def cwnd_curve(rounds=12, ssthresh=8, loss_at=9):
    cwnd, log, phase = 1, [], "慢启动"
    for r in range(1, rounds + 1):
        log.append((r, cwnd, phase))
        if r == loss_at:                   # 检测到丢包：阈值与窗口一起减半
            ssthresh = max(cwnd // 2, 2)
            cwnd, phase = ssthresh, "快恢复"
        elif cwnd < ssthresh:
            cwnd, phase = cwnd * 2, "慢启动"    # 每个 RTT 翻倍
        else:
            cwnd, phase = cwnd + 1, "拥塞避免"  # 每个 RTT 加一个 MSS
    return log

for r, c, phase in cwnd_curve():
    print(f"RTT {r:2d}  cwnd={c:3d}  {phase}")`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '超时时间不是拍脑袋定的',
            text: '重传超时（RTO, retransmission timeout）由平滑往返时间（SRTT）与偏差 RTTVAR 估出来：`RTO = SRTT + 4 × RTTVAR`，样本少时往上限靠，避免过早重传。Karn 算法规定重传过的段不参与 RTT 估计，因为收到的 ACK 分不清对应哪一次发送。抓包里看到 1 秒、3 秒、7 秒的阶梯式重发，就是 RTO 按指数退避翻倍的结果；而三个重复 ACK 触发的是快重传加快恢复，窗口只砍到一半，不必回到 1。',
          },
        ],
        takeaways: [
          '三次握手交换双方的 ISN 并确认收发能力，只有两次时服务端无法确认客户端收到了自己的 SYN。',
          '在途字节数受窗口限制，累积确认只认连续前缀，三个重复 ACK 触发快重传而不必等超时。',
          'cwnd 在慢启动阶段每 RTT 翻倍，到 ssthresh 后每个 RTT 加一，丢包时 ssthresh 与 cwnd 一起减半。',
        ],
      },

      /* ------------------------------ 第 3 章 ------------------------------ */
      {
        id: 'net-udp-quic',
        title: 'UDP 与实时传输',
        lead: '有些数据不能等：晚到 200 毫秒的语音帧等于没到。UDP 把选择权交回应用，QUIC 则把可靠性搬进了用户态。',
        blocks: [
          {
            t: 'p',
            text: 'TCP 的握手、重传、排序都是为「一个字节都不能少」设计的。视频会议里晚到的一帧画面已经没有意义，重传只会让后面更堵；DNS 一问一答两个包，为它先握三次手纯属浪费。这类场景要的不是可靠，而是「尽量快，丢了我自己处理」。',
          },
          { t: 'h', text: 'UDP 只在 IP 上加了端口和校验和' },
          {
            t: 'p',
            text: '用户数据报协议（UDP, user datagram protocol）的头只有 8 字节：源端口、目的端口、长度、校验和。它不握手、不重传、不排序、不做流量控制，只多做一件事——保留消息边界：一次 `sendto` 对应一次 `recvfrom`，收到的要么是完整的一条，要么什么都没有，不会出现「半个包」。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '服务端只回三个，客户端发五个',
            code: `import socket
import threading

ready, port_box = threading.Event(), []

def serve():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    s.bind(("127.0.0.1", 0))
    port_box.append(s.getsockname()[1])
    ready.set()
    for _ in range(3):                    # 只回三个，后面的包直接丢掉
        data, peer = s.recvfrom(2048)
        s.sendto(data.upper(), peer)

threading.Thread(target=serve, daemon=True).start()
ready.wait()
cli = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
cli.settimeout(0.5)
for i in range(5):
    cli.sendto(("ping-" + str(i)).encode(), ("127.0.0.1", port_box[0]))
    try:
        print("echo", cli.recvfrom(2048)[0].decode())
    except socket.timeout:
        print(f"第 {i} 个包没回来")`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'UDP 的丢失是静默的',
            text: '后两个包就这么消失了：没有 RST，没有重传，`recvfrom` 只是超时返回。==UDP 不提供任何可靠性，要可靠就得在应用层自己实现序号、确认与重传==。语音用前向纠错（FEC）补一小段丢包，游戏只重传关键状态，DNS 干脆由客户端重新问一次。另外 UDP 没有拥塞控制，无节制地发会把同一路径上的 TCP 流量挤垮，所以实时媒体也要自己限速。',
          },
          { t: 'h', text: '为什么 DNS 默认走 UDP' },
          {
            t: 'p',
            text: '域名系统（DNS, domain name system）的典型交互是一问一答：客户端发查询，服务端回答案，结束。走 UDP 时一次往返就完事；走 TCP 要先握手再发查询，至少多一个 RTT，而解析又发生在页面加载最前面，这段时间是纯等待。响应超过 512 字节（UDP 的老限制）时，服务端把头的 TC 位置 1，客户端改用 TCP 重问；EDNS0 把这个上限抬到 4096 字节左右。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '手写一个 DNS 查询并解析 A 记录',
            code: `import socket, struct

def skip_name(buf, i):
    while buf[i]:
        if buf[i] & 0xC0:                 # 压缩指针，两个字节就到头
            return i + 2
        i += buf[i] + 1
    return i + 1

qname = b"".join(bytes([len(p)]) + p.encode() for p in "example.com".split("."))
query = struct.pack("!HHHHHH", 0x1234, 0x0100, 1, 0, 0, 0) + qname + b"\\x00"
query += struct.pack("!HH", 1, 1)         # QTYPE=A, QCLASS=IN
sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.settimeout(2)
sock.sendto(query, ("8.8.8.8", 53))       # 一个包发出去，没有握手
resp = sock.recv(4096)
i = skip_name(resp, 12) + 4               # 跳过问题区，进入答案区
for _ in range(struct.unpack("!H", resp[6:8])[0]):
    i = skip_name(resp, i)
    rtype, _, ttl, rdlen = struct.unpack("!HHIH", resp[i:i + 10])
    i += 10
    if rtype == 1:
        print("A", ".".join(str(b) for b in resp[i:i + 4]), "ttl", ttl)
    i += rdlen`,
          },
          {
            t: 'p',
            text: '答案里的域名用了压缩指针：`example.com` 第二次出现时不再重复那十几个字节，而是写两个字节指回前面出现过的位置，最高两位 `0xC0` 就是标记。所以解析器不能傻按「长度 + 标签」往下读，见到 `0xC0` 要直接跳。`ancount` 在头的第 6、7 字节，答案区每条记录是「名字、类型、类、TTL、长度、数据」，A 记录的数据正好是 4 个字节的 IPv4 地址。',
          },
          { t: 'h', text: 'QUIC 把可靠性搬进了用户态' },
          {
            t: 'p',
            text: 'TCP 实现在操作系统内核里，改一次要等新内核铺满全网，中间设备还会按固定格式认字段。QUIC 的做法是跑在 UDP 之上，把握手、重传、流控、加密全部实现在用户态库里——浏览器里就是 Chromium 自己那份实现，升级一版浏览器就能改协议，不用等任何人。它同时把 TLS 1.3 折进握手，首次连接 1 个 RTT、恢复会话可以 0-RTT；每条流独立重传，一条流丢包不挡别的流；连接用连接 ID 标识，换 Wi-Fi 时 IP 变了连接也不断。',
          },
          {
            t: 'code',
            lang: 'js',
            title: '在 UDP 上补序号与重传要写多少代码',
            code: `class ReliableOverUdp {
  constructor(send) {
    this.send = send;                  // 调用方给一个能发字节的函数
    this.next = 0;
    this.timers = new Map();
  }
  write(payload) {
    const seq = this.next++;
    const frame = new TextEncoder().encode(seq + '|' + payload);
    const arm = (attempt) => {
      this.send(frame);
      const wait = 100 * 2 ** attempt;  // 100、200、400 ms……
      this.timers.set(seq, setTimeout(() => arm(attempt + 1), wait));
    };
    arm(0);
    return seq;
  }
  ack(seq) {
    clearTimeout(this.timers.get(seq));
    this.timers.delete(seq);            // 没有 ACK 就永远重传
  }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'QUIC 改变的是实现位置，不是机制',
            text: '上面二十行只补齐了「序号 + 重传」，真正的 QUIC 还要做拥塞控制、流控、ACK 帧、包号加密、以及抗放大攻击（地址验证前服务端最多回三倍大小的数据）。==QUIC 的价值不在于发明新机制，而在于把这些机制的实现位置从内核挪到了能快速迭代的地方==。代价是 UDP 在部分企业网络里被限速甚至封掉，所以所有 QUIC 实现都保留 TCP 回退。',
          },
        ],
        takeaways: [
          'UDP 头只有 8 字节，保留消息边界，但不重传、不排序、不做流控，丢包是静默的。',
          'DNS 一问一答走 UDP 省掉一个 RTT，响应超过 512 字节时由 TC 位指示客户端改用 TCP。',
          'QUIC 在 UDP 上实现握手、重传与独立的多条流，靠用户态迭代与连接 ID 支持连接迁移。',
        ],
      },

      /* ------------------------------ 第 4 章 ------------------------------ */
      {
        id: 'net-http',
        title: 'HTTP/1.1 到 HTTP/3',
        lead: 'HTTP 的报文一直是纯文本，一行一个字段。真正难的是让一条连接上的多个请求互不拖累。',
        blocks: [
          {
            t: 'p',
            text: 'HTTP 是文本协议：请求行、若干头字段、一个空行、然后是正文。这种格式用 `telnet` 都能手工敲出来，所以它活过了三十年。性能问题从来不在格式，而在一条连接上怎么排布多个请求。',
          },
          { t: 'h', text: '一条请求就是几行 ASCII' },
          {
            t: 'p',
            text: '请求行三段是方法、路径、版本；头字段是「名字: 值」，一行一个；空行（连续两个 CRLF）标志头部结束；正文长度由 `Content-Length` 给出，长度未知时改用分块传输（chunked transfer encoding），每块前面写十六进制长度。==HTTP/1.1 默认 keep-alive，连接可以复用，但同一时刻一条连接只能处理一个请求==。',
          },
          {
            t: 'code',
            lang: 'js',
            title: '把一条 POST 请求拼成字节',
            code: `function buildRequest(path, body) {
  const payload = new TextEncoder().encode(body);
  const head = [
    'POST ' + path + ' HTTP/1.1',
    'Host: baistudy.local',
    'Accept: application/json',
    'Content-Type: application/json; charset=utf-8',
    'Content-Length: ' + payload.length,
    'Connection: keep-alive',
    '',
    '',
  ].join('\\r\\n');
  const bytes = new TextEncoder().encode(head);
  const out = new Uint8Array(bytes.length + payload.length);
  out.set(bytes, 0);
  out.set(payload, bytes.length);
  return out;
}
const wire = buildRequest('/api/notes', JSON.stringify({ title: '网络' }));
console.log(new TextDecoder().decode(wire).replace(/\\r\\n/g, '<CRLF>\\n'));`,
          },
          {
            t: 'p',
            text: '`Content-Length` 数的是字节不是字符：一个汉字在 UTF-8 里占 3 字节，按字符数写会让服务端一直等剩下的字节，直到超时。头字段名大小写不敏感，但值里不能出现 CRLF，否则攻击者可以把一段新的头或正文塞进值里，这就是头注入（header injection）。',
          },
          { t: 'h', text: '从串行到多路复用' },
          {
            t: 'p',
            text: 'HTTP/1.1 的队头阻塞（head-of-line blocking）很直接：前一个响应没回来，后面的请求只能排队；浏览器只好对同一域名开六条连接，六条连接又各自慢启动、互相抢带宽。HTTP/2 把连接切成帧（frame），帧上带流 ID（stream ID），多个请求可以交错发送，==应用层的排队消失了，但帧仍跑在一条 TCP 上==——TCP 看不见帧边界，一个包丢了，后面所有流都得等它重传。HTTP/3 换成 QUIC，每条流独立排序，丢包只影响那一条，这层阻塞才算真正消掉。',
          },
          { t: 'h', text: '头部压缩' },
          {
            t: 'p',
            text: '头部压缩的动机很实际：一次请求的头常常比 URL 长得多，Cookie 动辄一两千字节，而同一批请求的头又高度重复。HPACK 用三招：一份 61 项的静态表把 `:method: GET` 这类常见组合压成一个字节；一份动态表记住本次连接里出现过的字段，下次只发索引；剩下的字面量再用霍夫曼编码（Huffman coding）过一遍。下面这段只模拟前两招，算一下重复请求能省多少。',
          },
          {
            t: 'code',
            lang: 'js',
            title: '表索引能省掉多少字节',
            code: `const STATIC = [':method: GET', ':path: /', ':scheme: https', 'accept-encoding: gzip'];

function encode(pairs, dynamic) {
  let raw = 0;
  let wire = 0;
  for (const [name, value] of pairs) {
    const field = name + ': ' + value;
    raw += field.length;
    if (STATIC.includes(field) || dynamic.has(field)) {
      wire += 1;                              // 只发一个表索引
    } else {
      dynamic.set(field, 62 + dynamic.size);  // 61 项静态表之后接动态表
      wire += field.length;                   // 首次出现只能发原文
    }
  }
  return { raw, wire };
}

const dyn = new Map();
const pairs = [[':method', 'GET'], [':scheme', 'https'], [':path', '/api/notes'],
  [':authority', 'baistudy.local'], ['user-agent', 'BAIStudy/1.0'], ['cookie', 'sid=9f2a']];
const first = encode(pairs, dyn);
const second = encode(pairs, dyn);
console.log('原始', first.raw, '首次', first.wire, '第二次', second.wire);`,
          },
          {
            t: 'p',
            text: '静态表和动态表都只是「用索引换字符串」，第一次出现的字段一个字节都省不掉，收益全在后面的请求上；再加上霍夫曼编码，实际压缩比还会更低。QPACK 在 HTTP/3 上做同一件事，额外用两条单向流同步动态表，否则「等表更新」会把队头阻塞原样带回来。至于报文到底长什么样，抓一次比读十页规范快：',
          },
          {
            t: 'code',
            lang: 'python',
            title: '用 socket 发出原始 GET 并拆响应',
            code: `import socket

req = ("GET / HTTP/1.1\\r\\n"
       "Host: example.com\\r\\n"
       "Connection: close\\r\\n"
       "\\r\\n")

with socket.create_connection(("example.com", 80), timeout=5) as s:
    s.sendall(req.encode("ascii"))
    chunks = []
    while True:
        part = s.recv(4096)
        if not part:
            break
        chunks.append(part)

head, _, body = b"".join(chunks).partition(b"\\r\\n\\r\\n")
lines = head.decode("iso-8859-1").split("\\r\\n")
print("状态行:", lines[0])
for line in lines[1:]:
    name, _, value = line.partition(":")
    print("  " + name.lower().ljust(20) + value.strip())
print("正文", len(body), "字节")`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'HTTPS 只是在这层外面套了个壳',
            text: '上面走的是 80 端口明文，所以能直接看到 `HTTP/1.1 200 OK` 和一行行头。换成 HTTPS 只需把 socket 用 `ssl.create_default_context()` 包成 `SSLSocket` 再握手，报文内容一个字节都不用改——TLS 在传输层和应用层之间加了一层加密，不改变 HTTP 的语法。`curl -v --http1.1` 会把同样的内容原样打出来，`-v` 加 `--http2` 还能看到 ALPN 协商出的 `h2`。',
          },
        ],
        takeaways: [
          'HTTP/1.1 的报文是「请求行 + 头 + 空行 + 正文」，Content-Length 数的是字节数。',
          'HTTP/2 用帧和流 ID 交错发送请求，解决了应用层队头阻塞，但 TCP 重传仍会卡住所有流。',
          'HPACK 靠静态表、动态表与霍夫曼编码压头部，收益来自重复请求，首次请求几乎不省。',
        ],
      },

      /* ------------------------------ 第 5 章 ------------------------------ */
      {
        id: 'net-debug',
        title: '抓包与排查',
        lead: '日志里只有一句「请求超时」，能查的只有三件事：时间花在哪一段、包有没有回、重试是不是在放大故障。',
        blocks: [
          {
            t: 'p',
            text: '线上的「偶发超时」几乎从不来自「网络不好」这种笼统原因。它要么是 DNS 慢、要么是握手阶段丢包、要么是服务端处理慢、要么是客户端超时设得太短。这四种在时间线上留下的痕迹完全不同，所以排查的第一步永远是把总耗时切开。',
          },
          { t: 'h', text: '把一次请求切成四段' },
          {
            t: 'p',
            text: '一次 HTTPS 请求的耗时可以拆成四段：DNS 解析、TCP 连接、TLS 握手、等待首字节（TTFB, time to first byte）。前两段大，问题在寻址与路由；第三段大，多半是证书链太长或两端距离太远；只有第四段大，才轮到服务端和它背后的数据库。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '分别测连接与首字节，别只测总时间',
            code: `import socket
import time

def probe(host, port=80, timeout=2.0):
    t0 = time.perf_counter()
    try:
        s = socket.create_connection((host, port), timeout=timeout)
    except socket.timeout:
        return host + " 连接超时，SYN 没有应答"
    except OSError as exc:
        return host + " 不可达：" + str(exc)
    t1 = time.perf_counter()
    s.sendall(b"GET / HTTP/1.1\\r\\nHost: " + host.encode() + b"\\r\\nConnection: close\\r\\n\\r\\n")
    s.recv(1)
    t2 = time.perf_counter()
    s.close()
    return f"connect {1000 * (t1 - t0):.1f} ms，首字节 {1000 * (t2 - t1):.1f} ms"

for host in ("example.com", "10.255.255.1"):
    print(probe(host))`,
          },
          {
            t: 'table',
            head: ['现象', '最可能的原因', '下一步看什么'],
            rows: [
              [
                'connect 就超时',
                'SYN 没回来：防火墙丢、端口没开、路由黑洞',
                '对端抓包，看到底是 RST 还是什么都没有',
              ],
              [
                '连上了但首字节很慢',
                '服务端排队、下游依赖慢、TLS 没复用',
                '服务端日志里的排队时间与连接池等待',
              ],
              ['偶发几秒后才成功', 'SYN 重传，首次 SYN 在路上丢了', '抓包里同一四元组的重复 SYN'],
              [
                '大文件传到一半卡住',
                'MTU 黑洞，大包被丢、小包能过',
                '用 `ping -M do -s 1472` 逐级探路径 MTU',
              ],
            ],
          },
          { t: 'h', text: '抓包只看三个字段' },
          {
            t: 'p',
            text: '抓包（packet capture）在排查里不是「看全部流量」，而是回答「这个包到底有没有到、对方怎么回的」。常用做法是先用 `tcpdump -i any -nn tcp port 443 -w out.pcap` 落盘，再用 Wireshark 打开看时序图。真正常用的只有三个字段：序号（seq）、确认号（ack）、标志位（flags），再加一个窗口（window）判断是不是被接收方限住了。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '从一帧以太网数据里取出 TCP 头',
            code: `import struct

def parse_tcp(frame):
    if struct.unpack("!H", frame[12:14])[0] != 0x0800:   # 只看 IPv4
        return None
    ihl = (frame[14] & 0x0F) * 4                         # IP 头长度，4 字节为单位
    if frame[23] != 6:                                   # 6 表示 TCP
        return None
    off = 14 + ihl
    sport, dport, seq, ack, off_flags = struct.unpack("!HHIIH", frame[off:off + 14])
    flags = off_flags & 0x1FF
    name = "".join(ch for bit, ch in ((0x02, "S"), (0x10, "A"), (0x08, "P"), (0x01, "F"))
                   if flags & bit)
    win = struct.unpack("!H", frame[off + 14:off + 16])[0]
    return {"port": str(sport) + "->" + str(dport), "seq": seq, "ack": ack,
            "flags": name or "-", "win": win, "hlen": (off_flags >> 12) * 4}

pkt = bytes.fromhex("00112233445566778899aabb08004500003c1c4640004006b1e6"
                    "c0a80101c0a80102d4310050a1b2c3d400000000a002ffff5c8e0000")
print(parse_tcp(pkt))`,
          },
          {
            t: 'p',
            text: '`off_flags` 的高 4 位是数据偏移，单位是 4 字节，所以 TCP 头长度是 `(off_flags >> 12) * 4`；低 9 位是标志位，SYN 是 `0x02`、ACK 是 `0x10`、PSH 是 `0x08`、FIN 是 `0x01`。同一方向连续出现三个相同的 `ack` 值，就是快重传的信号；`win` 掉到 0 说明接收方缓冲满了，发送方会停在那里等窗口更新（zero window probe）。',
          },
          { t: 'h', text: '超时与重试' },
          {
            t: 'p',
            text: '超时值要按分位数定，不能按平均值：p99 是 800 ms 的服务，设 1 s 超时会让 1% 的请求失败，而这 1% 会触发重试，重试又加重负载，把 p99 推得更高。重试必须满足三条：只重试幂等（idempotent）请求、指数退避（exponential backoff）加随机抖动（jitter）、以及一个总的时间预算。',
          },
          {
            t: 'code',
            lang: 'js',
            title: '带超时、退避与抖动的重试',
            code: `const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(url, attempts = 4, timeoutMs = 800) {
  for (let i = 0; i < attempts; i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (res.status < 500) return res;         // 4xx 重试也没用
      throw new Error('HTTP ' + res.status);
    } catch (err) {
      if (i === attempts - 1) throw err;
      const backoff = 100 * 2 ** i + Math.random() * 100;  // 抖动，错开重连
      await sleep(backoff);
    } finally {
      clearTimeout(timer);
    }
  }
}
fetchWithRetry('/api/notes').then((r) => console.log('status', r.status));`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '重试会放大故障',
            text: '三层各重试三次，一次用户请求就变成 27 次下游调用；下游已经过载时，这 27 次绝大多数都会失败，还占着连接不放。==重试只适用于偶发失败，持续性故障要靠熔断（circuit breaker）快速失败==。另外 `AbortController` 主动取消也会走进 `catch`，调用方自己想取消时不该重试，要用一个额外标记把两种情况分开。',
          },
        ],
        takeaways: [
          '把耗时拆成 DNS、TCP、TLS、TTFB 四段，哪段大就查哪一层，别用「网络慢」一句归因。',
          'SYN 重传表现为 1 秒、3 秒的阶梯式延迟；三个重复 ACK 是快重传信号，窗口为 0 是接收方限流。',
          '重试必须幂等、带指数退避与抖动、并受总预算约束，持续性故障要用熔断而不是重试。',
        ],
      },
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
