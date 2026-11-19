'use strict';

/**
 * courses/en/computer-networks.js — Computer Networks (English edition)
 *
 * Same five chapters and the same code as the Chinese edition
 * (`courses/computer-networks.js`); the prose is translated, not rewritten.
 */

(function (root) {
  const course = {
    id: 'computer-networks-en',
    lang: 'en',
    title: 'Computer Networks',
    subtitle: 'Breaking one request into four measurable stages',
    tagline:
      'From the packet you assemble byte by byte to the trace that shows which stage was slow — measured, not guessed.',
    level: 'Foundation',
    icon: 'globe',
    accent: 'rose',
    hours: 6,
    chapters: [
      {
        id: 'net-layering',
        title: 'Layering and Encapsulation',
        lead: 'Between pressing Enter and the first character on screen, a request must be cut into bytes and wrapped in three or four headers before it can even leave.',
        blocks: [
          {
            t: 'p',
            text: 'Pressing Enter in the address bar and the first character appearing takes a couple of hundred milliseconds, during which four unrelated things happen: turn the domain into an IP address, build a retransmitting channel between the two ends, describe “which page I want” in a format both sides understand, and put bits onto the wire. Any single layer trying to do all four would collapse, so the network is cut into layers, each solving one problem.',
          },
          { t: 'h', text: 'Each layer talks only to its peer' },
          {
            t: 'p',
            text: 'The shape of that layering is a protocol stack: application, transport, network, link, going down in order; the sender adds a header at each layer, the receiver strips one and hands the rest up. The only rule is that each layer talks to the same layer at the other end — the HTTP request a browser writes does not care that twelve routers stood in between. ==Encapsulation is each layer prepending its own control information as a header, one layer at a time==.',
          },
          {
            t: 'table',
            head: ['Layer', 'Data unit', 'Address it understands', 'Examples'],
            rows: [
              ['Application', 'Message', 'URL, domain name', 'HTTP, DNS'],
              ['Transport', 'Segment / datagram', 'Port number', 'TCP, UDP'],
              ['Network', 'Packet', 'IP address', 'IP, ICMP'],
              ['Link', 'Frame', 'MAC address', 'Ethernet, Wi-Fi'],
            ],
          },
          {
            t: 'p',
            text: 'Headers work like envelopes: the application writes the letter, transport writes the port on the outside, network adds both IPs, link sticks on the MAC address. The receiver opens from the outside in and knows where to hand each layer, which is why switching from Wi-Fi to 4G changes nothing in the HTTP above. The code below builds a UDP datagram from `struct`s without touching the kernel, to show that a header is just bytes.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Assembling a UDP datagram by hand',
            code: `import socket
import struct

def checksum(buf):
    if len(buf) % 2:
        buf += bytes(1)                 # pad to a 16-bit boundary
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
print(len(pkt), "bytes, version and header length =", hex(pkt[0]))`,
          },
          {
            t: 'p',
            text: 'The leading `!` means big-endian (network byte order), `H` is a two-byte unsigned integer, `4s` a four-byte fixed string; `0x45` splits into version 4 and header length 5, so 5 × 4 = 20 bytes. ==The IP checksum covers the header only, while the UDP checksum also folds in a pseudo header carrying both IP addresses== — otherwise a header rewritten in transit would go unnoticed.',
          },
          { t: 'h', text: 'Encapsulation has a ceiling: MTU and fragmentation' },
          {
            t: 'p',
            text: 'A link-layer frame cannot hold unbounded data. Ethernet tops out at 1500 bytes, a figure called the maximum transmission unit. Subtract 20 bytes of IP header and 20 of TCP and 1460 bytes reach the application: the maximum segment size. Anything larger must be fragmented at the IP layer and reassembled at the far end. Below, how many frames typical sizes need.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'How many frames a payload needs on the wire',
            code: `ETH_H, IP_H, TCP_H, UDP_H = 14, 20, 20, 8
MTU = 1500                              # largest IP packet a frame can carry

def plan(payload, proto="tcp"):
    l4 = TCP_H if proto == "tcp" else UDP_H
    mss = MTU - IP_H - l4               # application bytes per packet
    frames = -(-payload // mss)         # ceil division
    wire = ETH_H + frames * (IP_H + l4) + payload
    return mss, frames, wire

for size in (120, 1200, 1460, 9000):
    mss, n, wire = plan(size)
    print(f"payload {size:5d} B: MSS={mss} frames={n} wire {wire} B, headers {wire - size} B")`,
          },
          {
            t: 'p',
            text: '1200 bytes fits in one frame, 1460 sits exactly on the boundary, 9000 needs seven frames — and losing any one of them forces the whole message to be resent: ==fragmentation turns “one lost packet” into “one lost message”==. Real paths often have an MTU below 1500 (PPPoE is 1492, tunnels can be 1400), which path MTU discovery learns from ICMP “fragmentation needed” messages. Swallow that ICMP in a firewall and the symptom is small requests working while large uploads hang. Where a request spends its time can also be measured stage by stage:',
          },
          {
            t: 'code',
            lang: 'js',
            title: 'Splitting a request into stages with resource timing',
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
            text: 'With a reused connection both DNS and TCP report 0 — the name is cached and the socket still open — so only TTFB is worth reading. ==Measure which layer holds the time before investigating any protocol’s behaviour==; that beats vaguely suspecting “the network is slow”. Conversely, if DNS regularly costs hundreds of milliseconds, optimising page assets will not help at all.',
          },
        ],
        takeaways: [
          'Each layer talks only to its peer; encapsulation adds headers going down and strips them going up, so replacing the link layer leaves HTTP untouched.',
          'Ethernet MTU is 1500 bytes, leaving 1460 bytes of MSS; beyond that, fragmentation multiplies the cost of a lost packet.',
          'Resource timing’s domainLookup, connect and responseStart stages point straight at the layer that is slow.',
        ],
      },
      {
        id: 'net-tcp',
        title: 'TCP and Reliability',
        lead: 'IP promises only best effort: packets are lost, reordered, duplicated. TCP builds a pipe above that in which bytes never seem to vanish.',
        blocks: [
          {
            t: 'p',
            text: 'What the network layer hands up is unreliable: a full router queue drops packets, congestion reorders them, retransmission duplicates them. What users want is “the file I downloaded is complete”. Everything TCP does is hold those three failures away from the application and offer an ordered, reliable, byte-numbered stream.',
          },
          { t: 'h', text: 'The three-way handshake: confirming both directions' },
          {
            t: 'p',
            text: 'Before the first packet, neither side knows whether the other can receive, whether it can send, or which sequence number to count from. The three-way handshake swaps exactly those three facts: the client sends SYN with its initial sequence number, the server replies SYN + ACK with its own ISN and an acknowledgement, and the client sends a final ACK.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'States and sequence numbers during the handshake',
            code: `def handshake(drop_third=False):
    log = []
    client, server = "CLOSED", "LISTEN"
    client = "SYN_SENT"
    log.append((client, server, "SYN seq=1000"))
    server, ack = "SYN_RCVD", 1001
    log.append((client, server, "SYN+ACK seq=5000 ack=" + str(ack)))
    if drop_third:                        # third packet lost: the client can only resend SYN
        log.append((client, server, "ACK lost, resend SYN after timeout"))
        return log
    client, server = "ESTABLISHED", "ESTABLISHED"
    log.append((client, server, "ACK ack=5001, both directions work"))
    return log

for c, s, line in handshake():
    print(f"{c:<12}{s:<12}{line}")`,
          },
          {
            t: 'p',
            text: 'Two are not enough because the server cannot confirm the client received its SYN. An old SYN still wandering the network arrives, the server takes it for a new connection, replies SYN + ACK and enters ESTABLISHED on its own, holding resources for an ACK that never comes. ==The third ACK lets the server confirm the peer is alive and the sequence number accepted==. Closing takes four exchanges because TCP is full duplex: one side finishing only means “I will send no more”, the other may continue — that state is a half-close.',
          },
          { t: 'h', text: 'Sliding windows: keeping the pipe full' },
          {
            t: 'p',
            text: 'The earliest scheme was stop-and-wait: send a segment, wait for the acknowledgement, send the next. With a 40 ms round trip and 1460-byte segments that yields 292 kbps, and the pipe is empty most of the time. A sliding window lets the sender keep several segments in flight; the window size is how many bytes may be unacknowledged, and the receiver advertises its remaining buffer in a header field.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Three window positions and one lost segment',
            code: `def transfer(total=8, window=3, lost=4):
    base, nxt, clock, timeouts = 0, 0, 0, 0
    inflight, dropped = {}, {lost}
    while base < total:
        while nxt < total and nxt < base + window:   # send while there is room in the window
            inflight[nxt] = clock
            nxt += 1
        clock += 1
        arrived = [s for s in inflight if s not in dropped]
        for s in arrived:
            del inflight[s]
        while base in arrived:                       # cumulative ACK accepts a contiguous prefix
            base += 1
        for s in [s for s in inflight if clock - inflight[s] >= 3]:
            del inflight[s]
            dropped.discard(s)                       # the retransmission is not dropped again
            nxt = min(nxt, s)
            timeouts += 1
        print(f"t={clock:2d} base={base} inflight={sorted(inflight)}")
    return timeouts

print("timeouts", transfer())`,
          },
          {
            t: 'p',
            text: '`base` is the first unacknowledged segment and `nxt` the next to send; the gap may not exceed the window. The receiver acknowledges only a contiguous prefix, so once segment 4 is lost, segments 5 and 6 arriving still produce ACK 4 and `base` sticks at 4. Three duplicate ACKs tell the sender to fast-retransmit segment 4 immediately rather than wait out the three-RTT timer.',
          },
          { t: 'h', text: 'Congestion control: the network gives way before the receiver' },
          {
            t: 'p',
            text: 'The advertised window says how much buffer the peer has, not whether the routers along the path can cope. Congestion control maintains a second limit, the congestion window (cwnd), and the sender may have min(receiver window, cwnd) bytes in flight. Slow start doubles cwnd each round trip until it hits ssthresh; congestion avoidance then adds one MSS per RTT. On loss, ssthresh and cwnd halve — multiplicative decrease against additive increase: AIMD.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'How cwnd moves each round trip',
            code: `def cwnd_curve(rounds=12, ssthresh=8, loss_at=9):
    cwnd, log, phase = 1, [], "slow start"
    for r in range(1, rounds + 1):
        log.append((r, cwnd, phase))
        if r == loss_at:                   # loss detected: threshold and window halve
            ssthresh = max(cwnd // 2, 2)
            cwnd, phase = ssthresh, "fast recovery"
        elif cwnd < ssthresh:
            cwnd, phase = cwnd * 2, "slow start"      # double per RTT
        else:
            cwnd, phase = cwnd + 1, "congestion avoidance"  # one MSS per RTT
    return log

for r, c, phase in cwnd_curve():
    print(f"RTT {r:2d}  cwnd={c:3d}  {phase}")`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'The timeout is computed, not guessed',
            text: 'The retransmission timeout comes from a smoothed round-trip time and its variation: `RTO = SRTT + 4 × RTTVAR`, leaning towards the upper bound while samples are few, to avoid retransmitting too early. Karn’s algorithm excludes retransmitted segments from RTT estimation, since an arriving ACK cannot say which transmission it belongs to. A capture showing retransmissions at 1 s, 3 s, 7 s is RTO backing off exponentially; three duplicate ACKs instead trigger fast retransmit and fast recovery, halving the window rather than resetting it to one.',
          },
        ],
        takeaways: [
          'The three-way handshake exchanges both ISNs and confirms both directions; with two, the server cannot know its SYN arrived.',
          'Bytes in flight are bounded by the window, cumulative ACKs accept only a contiguous prefix, and three duplicate ACKs trigger fast retransmit.',
          'cwnd doubles per RTT during slow start, grows by one after ssthresh, and halves together with ssthresh on loss.',
        ],
      },
      {
        id: 'net-udp-quic',
        title: 'UDP and Real-Time Transport',
        lead: 'Some data cannot wait: a voice frame arriving 200 ms late might as well not arrive. UDP hands the choice back to the application; QUIC moves reliability into user space.',
        blocks: [
          {
            t: 'p',
            text: 'TCP’s handshake, retransmission and ordering exist for “not one byte may go missing”. In a video call a frame that arrives late has no meaning, and retransmitting only congests what follows; DNS is one question and one answer, so three-way handshaking first is pure waste. These cases want “as fast as possible, I will handle losses myself”.',
          },
          { t: 'h', text: 'UDP adds only ports and a checksum to IP' },
          {
            t: 'p',
            text: 'The UDP header is eight bytes: source port, destination port, length, checksum. No handshake, no retransmission, no ordering, no flow control — and one thing more: it preserves message boundaries. One `sendto` corresponds to one `recvfrom`, and what arrives is either a whole message or nothing, never half of one.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Server answers three times, client sends five',
            code: `import socket
import threading

ready, port_box = threading.Event(), []

def serve():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    s.bind(("127.0.0.1", 0))
    port_box.append(s.getsockname()[1])
    ready.set()
    for _ in range(3):                    # only three replies; later packets are dropped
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
        print(f"packet {i} never came back")`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'UDP loses packets silently',
            text: 'The last two packets simply vanish: no RST, no retransmission, `recvfrom` just times out. ==UDP offers no reliability; sequence numbers, acknowledgements and retransmission are yours to build above it==. Voice uses forward error correction for short losses, games retransmit only critical state, DNS makes the client ask again. UDP also has no congestion control, so flooding it starves TCP on the same path — real-time media must pace itself too.',
          },
          { t: 'h', text: 'Why DNS defaults to UDP' },
          {
            t: 'p',
            text: 'A typical DNS exchange is one question and one answer: the client sends a query, the server replies, done. Over UDP that is a single round trip; over TCP the handshake comes first and adds at least one RTT, and resolution happens at the very front of page loading, so that time is pure waiting. When a response exceeds 512 bytes (the old UDP limit) the server sets the TC bit and the client retries over TCP; EDNS0 raises the limit to roughly 4096 bytes.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'A hand-written DNS query and A-record parse',
            code: `import socket, struct

def skip_name(buf, i):
    while buf[i]:
        if buf[i] & 0xC0:                 # compression pointer: two bytes and done
            return i + 2
        i += buf[i] + 1
    return i + 1

qname = b"".join(bytes([len(p)]) + p.encode() for p in "example.com".split("."))
query = struct.pack("!HHHHHH", 0x1234, 0x0100, 1, 0, 0, 0) + qname + b"\x00"
query += struct.pack("!HH", 1, 1)         # QTYPE=A, QCLASS=IN
sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.settimeout(2)
sock.sendto(query, ("8.8.8.8", 53))       # one packet out, no handshake
resp = sock.recv(4096)
i = skip_name(resp, 12) + 4               # skip the question, enter the answer section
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
            text: 'Names in the answer are compressed: `example.com` does not repeat those dozen bytes, it writes a two-byte pointer back to an earlier occurrence, flagged by the top bits `0xC0`. A parser therefore cannot blindly read length-prefixed labels; seeing `0xC0` it must jump. `ancount` sits in bytes 6 and 7 of the header, every answer record is name, type, class, TTL, length, data, and an A record’s data is exactly four bytes of IPv4 address.',
          },
          { t: 'h', text: 'QUIC moves reliability into user space' },
          {
            t: 'p',
            text: 'TCP lives in the kernel: changing it means waiting for a new kernel to reach the whole world, and middleboxes recognise its fields by fixed offsets. QUIC runs over UDP and implements handshake, retransmission, flow control and encryption in a user-space library — in a browser, Chromium’s own copy — so shipping a browser update changes the protocol with nobody’s permission. It folds TLS 1.3 into the handshake (1 RTT for a first connection, 0-RTT on resumption), retransmits per stream so one loss does not block the others, and identifies connections by connection ID, so changing from Wi-Fi to cellular does not break the connection.',
          },
          {
            t: 'code',
            lang: 'js',
            title: 'How much code sequence numbers and retransmission take over UDP',
            code: `class ReliableOverUdp {
  constructor(send) {
    this.send = send;                  // caller supplies a way to send bytes
    this.next = 0;
    this.timers = new Map();
  }
  write(payload) {
    const seq = this.next++;
    const frame = new TextEncoder().encode(seq + '|' + payload);
    const arm = (attempt) => {
      this.send(frame);
      const wait = 100 * 2 ** attempt;  // 100, 200, 400 ms...
      this.timers.set(seq, setTimeout(() => arm(attempt + 1), wait));
    };
    arm(0);
    return seq;
  }
  ack(seq) {
    clearTimeout(this.timers.get(seq));
    this.timers.delete(seq);            // without an ACK it retransmits forever
  }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'QUIC changes where the mechanisms live, not what they are',
            text: 'Those twenty lines only add sequence numbers and retransmission. Real QUIC also needs congestion control, flow control, ACK frames, packet-number encryption and amplification resistance (before address validation the server may send at most three times what it received). ==Its value is not inventing mechanisms but moving where they are implemented, from the kernel to somewhere that iterates quickly==. The price: some corporate networks rate-limit or block UDP, so every QUIC implementation keeps a TCP fallback.',
          },
        ],
        takeaways: [
          'UDP’s header is eight bytes and preserves message boundaries, but it does not retransmit, reorder or pace — losses are silent.',
          'DNS uses UDP to save a round trip; when a reply exceeds 512 bytes the TC bit tells the client to retry over TCP.',
          'QUIC implements handshake, retransmission and independent streams over UDP, gaining fast iteration and connection migration via connection IDs.',
        ],
      },
      {
        id: 'net-http',
        title: 'HTTP/1.1 through HTTP/3',
        lead: 'HTTP messages have always been plain text, one field per line. The hard part is keeping requests on one connection from dragging on each other.',
        blocks: [
          {
            t: 'p',
            text: 'HTTP is a text protocol: a request line, some header fields, a blank line, then the body. The format can be typed by hand in `telnet`, which is why it has survived thirty years. Performance was never about the format but about how several requests share one connection.',
          },
          { t: 'h', text: 'One request is a few lines of ASCII' },
          {
            t: 'p',
            text: 'The request line has three parts — method, path, version; header fields are `name: value`, one per line; a blank line (two CRLFs) ends the headers; the body length comes from `Content-Length`, or, when unknown, from chunked transfer encoding, where each chunk is prefixed with its length in hex. ==HTTP/1.1 keeps connections alive by default, but one connection handles one request at a time==.',
          },
          {
            t: 'code',
            lang: 'js',
            title: 'Building a POST request as bytes',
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
  ].join('\r\n');
  const bytes = new TextEncoder().encode(head);
  const out = new Uint8Array(bytes.length + payload.length);
  out.set(bytes, 0);
  out.set(payload, bytes.length);
  return out;
}
const wire = buildRequest('/api/notes', JSON.stringify({ title: 'networking' }));
console.log(new TextDecoder().decode(wire).replace(/\r\n/g, '<CRLF>\n'));`,
          },
          {
            t: 'p',
            text: '`Content-Length` counts bytes, not characters: one Chinese character takes three bytes in UTF-8, so writing the character count leaves the server waiting for the remainder until it times out. Header names are case-insensitive, but values must not contain CRLF — otherwise an attacker can smuggle a header or a body inside a value: header injection.',
          },
          { t: 'h', text: 'From serial to multiplexed' },
          {
            t: 'p',
            text: 'Head-of-line blocking in HTTP/1.1 is direct: until the previous response arrives, later requests queue; browsers therefore open six connections per origin, each with its own slow start, competing for the same bandwidth. HTTP/2 slices connections into frames carrying a stream ID, so requests interleave and ==application-level queuing disappears — but the frames still share one TCP connection==. TCP cannot see frame boundaries, so one lost packet stalls every stream until it is retransmitted. HTTP/3 moves to QUIC, orders each stream independently, and only then does that layer of blocking truly go away.',
          },
          { t: 'h', text: 'Header compression' },
          {
            t: 'p',
            text: 'The motivation is practical: request headers are often far longer than the URL — cookies run to a kilobyte or two — and a batch of requests repeats them heavily. HPACK uses three tricks: a 61-entry static table compressing common combinations like `:method: GET` into a byte; a dynamic table remembering fields seen on this connection so the next request sends only an index; and Huffman coding for whatever remains. The code below simulates the first two and counts the saving.',
          },
          {
            t: 'code',
            lang: 'js',
            title: 'How many bytes table indices save',
            code: `const STATIC = [':method: GET', ':path: /', ':scheme: https', 'accept-encoding: gzip'];

function encode(pairs, dynamic) {
  let raw = 0;
  let wire = 0;
  for (const [name, value] of pairs) {
    const field = name + ': ' + value;
    raw += field.length;
    if (STATIC.includes(field) || dynamic.has(field)) {
      wire += 1;                              // send only a table index
    } else {
      dynamic.set(field, 62 + dynamic.size);  // entries 62+ follow the static table
      wire += field.length;                   // first occurrence must be literal
    }
  }
  return { raw, wire };
}

const dyn = new Map();
const pairs = [[':method', 'GET'], [':scheme', 'https'], [':path', '/api/notes'],
  [':authority', 'baistudy.local'], ['user-agent', 'BAIStudy/1.0'], ['cookie', 'sid=9f2a']];
const first = encode(pairs, dyn);
const second = encode(pairs, dyn);
console.log('raw', first.raw, 'first', first.wire, 'second', second.wire);`,
          },
          {
            t: 'p',
            text: 'Both tables only trade strings for indices: a field seen for the first time saves nothing, and all the gain lands on later requests; Huffman coding pushes the ratio further. QPACK does the same on HTTP/3, with two additional unidirectional streams keeping dynamic tables in sync — otherwise “waiting for the table update” reintroduces head-of-line blocking verbatim. As for what the message really looks like, one capture beats ten pages of specification:',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Sending a raw GET over a socket and parsing the response',
            code: `import socket

req = ("GET / HTTP/1.1\r\n"
       "Host: example.com\r\n"
       "Connection: close\r\n"
       "\r\n")

with socket.create_connection(("example.com", 80), timeout=5) as s:
    s.sendall(req.encode("ascii"))
    chunks = []
    while True:
        part = s.recv(4096)
        if not part:
            break
        chunks.append(part)

head, _, body = b"".join(chunks).partition(b"\r\n\r\n")
lines = head.decode("iso-8859-1").split("\r\n")
print("status line:", lines[0])
for line in lines[1:]:
    name, _, value = line.partition(":")
    print("  " + name.lower().ljust(20) + value.strip())
print("body", len(body), "bytes")`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'HTTPS is a shell around this layer',
            text: 'The code above uses plaintext port 80, which is why `HTTP/1.1 200 OK` and the header lines are visible. HTTPS only wraps the socket in `ssl.create_default_context()` and performs a handshake; not one byte of the message changes — TLS inserts encryption between transport and application without touching HTTP grammar. `curl -v --http1.1` prints the same bytes, and `-v --http2` also shows the `h2` negotiated through ALPN.',
          },
        ],
        takeaways: [
          'An HTTP/1.1 message is request line, headers, blank line, body; Content-Length counts bytes.',
          'HTTP/2 interleaves requests as frames with stream IDs, removing application-level head-of-line blocking while TCP retransmission still stalls all streams.',
          'HPACK compresses headers with static and dynamic tables plus Huffman coding; the saving comes from repetition, not from the first request.',
        ],
      },
      {
        id: 'net-debug',
        title: 'Packet Capture and Debugging',
        lead: 'A log line says “request timed out”; only three questions can be asked: where the time went, whether a reply came back, and whether retries are amplifying the fault.',
        blocks: [
          {
            t: 'p',
            text: 'An intermittent timeout in production almost never comes from “the network is bad”. It is slow DNS, packet loss during the handshake, a slow server, or a client timeout set too low. The four leave completely different marks on a timeline, so the first step is always to split the total time.',
          },
          { t: 'h', text: 'Splitting a request into four stages' },
          {
            t: 'p',
            text: 'One HTTPS request splits into DNS resolution, TCP connect, TLS handshake and time to first byte. A large first half points at addressing and routing; a large TLS stage usually means a long certificate chain or a distant peer; only a large TTFB puts the server and its database on the hook.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Measure connect and first byte separately, not just the total',
            code: `import socket
import time

def probe(host, port=80, timeout=2.0):
    t0 = time.perf_counter()
    try:
        s = socket.create_connection((host, port), timeout=timeout)
    except socket.timeout:
        return host + " connect timed out, SYN unanswered"
    except OSError as exc:
        return host + " unreachable: " + str(exc)
    t1 = time.perf_counter()
    s.sendall(b"GET / HTTP/1.1\r\nHost: " + host.encode() + b"\r\nConnection: close\r\n\r\n")
    s.recv(1)
    t2 = time.perf_counter()
    s.close()
    return f"connect {1000 * (t1 - t0):.1f} ms, first byte {1000 * (t2 - t1):.1f} ms"

for host in ("example.com", "10.255.255.1"):
    print(probe(host))`,
          },
          {
            t: 'table',
            head: ['Symptom', 'Most likely cause', 'Look at next'],
            rows: [
              [
                'Connect times out',
                'SYN never returned: firewall drop, closed port, black hole route',
                'Capture on the peer: RST or silence?',
              ],
              [
                'Connected but TTFB is slow',
                'Server queueing, slow downstream, TLS not resumed',
                'Server logs: queue time, pool wait',
              ],
              [
                'Succeeds after a few seconds, intermittently',
                'SYN retransmission — the first SYN was lost',
                'Repeated SYN for the same 4-tuple',
              ],
              [
                'Large upload stalls halfway',
                'MTU black hole: big packets dropped, small ones pass',
                '`ping -M do -s 1472` to probe path MTU',
              ],
            ],
          },
          { t: 'h', text: 'A capture answers three fields' },
          {
            t: 'p',
            text: 'Capturing is not “watch all traffic”, it is answering “did this packet arrive, and what did the peer say”. The usual approach: `tcpdump -i any -nn tcp port 443 -w out.pcap`, then open the file in Wireshark and read the sequence diagram. Only a few fields matter in practice — sequence, acknowledgement, flags — plus the window to see whether the receiver is the bottleneck.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Extracting a TCP header from an Ethernet frame',
            code: `import struct

def parse_tcp(frame):
    if struct.unpack("!H", frame[12:14])[0] != 0x0800:   # IPv4 only
        return None
    ihl = (frame[14] & 0x0F) * 4                         # IP header length in 4-byte units
    if frame[23] != 6:                                   # 6 means TCP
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
            text: 'The top four bits of `off_flags` are the data offset in four-byte units, so the TCP header length is `(off_flags >> 12) * 4`; the low nine bits are flags — SYN `0x02`, ACK `0x10`, PSH `0x08`, FIN `0x01`. Three identical `ack` values in a row in one direction is the fast-retransmit signal; a `win` that drops to zero means the receiver buffer is full and the sender waits for a window update (zero-window probe).',
          },
          { t: 'h', text: 'Timeouts and retries' },
          {
            t: 'p',
            text: 'Set timeouts from percentiles, never from the mean: a service with p99 = 800 ms and a 1 s timeout fails 1% of requests, that 1% retries, the retries add load and push p99 higher. Retries need three properties: only for idempotent requests, exponential backoff with jitter, and an overall time budget.',
          },
          {
            t: 'code',
            lang: 'js',
            title: 'Retry with timeout, backoff and jitter',
            code: `const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(url, attempts = 4, timeoutMs = 800) {
  for (let i = 0; i < attempts; i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (res.status < 500) return res;         // retrying a 4xx changes nothing
      throw new Error('HTTP ' + res.status);
    } catch (err) {
      if (i === attempts - 1) throw err;
      const backoff = 100 * 2 ** i + Math.random() * 100;  // jitter spreads retries out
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
            title: 'Retries amplify faults',
            text: 'Three layers each retrying three times turns one user request into 27 downstream calls; when the downstream is already overloaded almost all 27 fail while holding connections. ==Retry suits intermittent failures; persistent ones need a circuit breaker that fails fast==. Note also that an `AbortController` cancellation lands in `catch` too, so a caller-initiated cancel must be distinguished by a marker rather than retried.',
          },
        ],
        takeaways: [
          'Split latency into DNS, TCP, TLS and TTFB, and investigate whichever is large instead of blaming “the network”.',
          'SYN retransmission shows as 1 s / 3 s steps; three duplicate ACKs signal fast retransmit; a zero window means the receiver is limiting.',
          'Retry only idempotent calls, with exponential backoff and jitter under a total budget; persistent faults need a breaker.',
        ],
      },
      // __CHAPTERS__
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
