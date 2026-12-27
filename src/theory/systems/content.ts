import { systemsTracks } from "./manifest";
import type { Diagram } from "../film/StoryDiagram";

const os = "https://pages.cs.wisc.edu/~remzi/OSTEP/";
const rfc = "https://www.rfc-editor.org/rfc/rfc";
const references = {
  process: ["OSTEP · Process abstraction", os + "cpu-intro.pdf"],
  mechanism: ["OSTEP · Limited direct execution", os + "cpu-mechanisms.pdf"],
  sched: ["OSTEP · Scheduling principles", os + "cpu-sched.pdf"],
  threads: ["OSTEP · Threads", os + "threads-intro.pdf"],
  locks: ["OSTEP · Locks and critical sections", os + "threads-locks.pdf"],
  sem: ["OSTEP · Semaphores", os + "threads-sema.pdf"],
  condition: ["OSTEP · Condition variables", os + "threads-cv.pdf"],
  deadlock: ["OSTEP · Concurrency bugs", os + "threads-bugs.pdf"],
  vm: ["OSTEP · Address spaces", os + "vm-intro.pdf"],
  segment: ["OSTEP · Segmentation", os + "vm-segmentation.pdf"],
  paging: ["OSTEP · Paging", os + "vm-paging.pdf"],
  tlb: ["OSTEP · TLBs", os + "vm-tlbs.pdf"],
  fault: ["OSTEP · Swapping and page faults", os + "vm-beyondphys.pdf"],
  replace: ["OSTEP · Replacement policies", os + "vm-beyondphys-policy.pdf"],
  files: ["OSTEP · Files and directories", os + "file-intro.pdf"],
  fs: ["OSTEP · File system implementation", os + "file-implementation.pdf"],
  mmap: ["Linux mmap(2)", "https://man7.org/linux/man-pages/man2/mmap.2.html"],
  poll: [
    "Linux epoll(7)",
    "https://man7.org/linux/man-pages/man7/epoll.7.html",
  ],
  signal: [
    "Linux signal(7)",
    "https://man7.org/linux/man-pages/man7/signal.7.html",
  ],
  wait: ["Linux wait(2)", "https://man7.org/linux/man-pages/man2/wait.2.html"],
  ns: [
    "Linux namespaces(7)",
    "https://man7.org/linux/man-pages/man7/namespaces.7.html",
  ],
  cgroup: [
    "Linux kernel · Control group v2",
    "https://docs.kernel.org/admin-guide/cgroup-v2.html",
  ],
  psi: [
    "Linux kernel · Pressure Stall Information",
    "https://docs.kernel.org/accounting/psi.html",
  ],
  ipc: ["Linux pipe(7)", "https://man7.org/linux/man-pages/man7/pipe.7.html"],
  arch: ["RFC 1122 · Internet host layers", rfc + "1122"],
  ip: ["RFC 1812 · IPv4 routing", rfc + "1812"],
  ipv6: ["RFC 8200 · IPv6", rfc + "8200"],
  nd: ["RFC 4861 · IPv6 Neighbor Discovery", rfc + "4861"],
  cidr: ["RFC 4632 · CIDR", rfc + "4632"],
  arp: ["RFC 826 · ARP", rfc + "826"],
  dhcp: ["RFC 2131 · DHCP", rfc + "2131"],
  nat: ["RFC 3022 · Traditional NAT", rfc + "3022"],
  url: ["WHATWG · URL Standard", "https://url.spec.whatwg.org/"],
  dns: ["RFC 1034 · DNS", rfc + "1034"],
  neg: ["RFC 2308 · DNS negative caching", rfc + "2308"],
  tcp: ["RFC 9293 · TCP", rfc + "9293"],
  udp: ["RFC 768 · UDP", rfc + "768"],
  cc: ["RFC 5681 · TCP congestion control", rfc + "5681"],
  tls: ["RFC 8446 · TLS 1.3", rfc + "8446"],
  identity: ["RFC 9525 · Service identity in TLS", rfc + "9525"],
  http: ["RFC 9110 · HTTP semantics", rfc + "9110"],
  cache: ["RFC 9111 · HTTP caching", rfc + "9111"],
  http1: ["RFC 9112 · HTTP/1.1", rfc + "9112"],
  http2: ["RFC 9113 · HTTP/2", rfc + "9113"],
  http3: ["RFC 9114 · HTTP/3", rfc + "9114"],
  quic: ["RFC 9000 · QUIC", rfc + "9000"],
  cookies: ["RFC 6265 · HTTP cookies", rfc + "6265"],
  ws: ["RFC 6455 · WebSocket", rfc + "6455"],
  sse: [
    "WHATWG HTML · Server-sent events",
    "https://html.spec.whatwg.org/multipage/server-sent-events.html",
  ],
} as const;

const groups = [
  [
    "CPU, execution and I/O",
    `
os:processes|Processes and address spaces|A running program has its own context|Executable>Process image;Ready>Running or blocked|A process owns an address space and references to resources. The kernel tracks IDs, scheduling state, mappings and open resources in process bookkeeping, often called a PCB in teaching models. A process can become runnable, run, block, become runnable again and exit.|Two processes running the same file do not automatically share writable state. Shared mappings and inherited handles are explicit exceptions.|Why can two workers run the same executable while maintaining different user state?|process,vm
os:syscalls|User mode, kernel mode and syscalls|Cross a checked privilege boundary|User request>System call;System call>Kernel validates;Kernel validates>Return to user mode|A system call is a controlled entry to kernel services. For a read, the kernel checks the descriptor and caller's access, then may return bytes, block, or report an error. Libraries can wrap calls or implement work entirely in user space. The kernel manages CPU time, memory protection and devices. A syscall requests a synchronous service. A device interrupt can arrive asynchronously while unrelated code is running.|A mode switch is not automatically a switch to another thread. A blocking call can cause both.|Trace read on an empty pipe and explain when the caller can sleep.|mechanism,ipc
os:threads|Threads and shared memory|Share memory, keep separate execution state|Thread A>Address space;Thread B>Address space|Threads in a process normally share code, heap and open descriptors. They carry their own registers, instruction pointer and stack. Concurrent read-modify-write sequences can race even if each individual read or write is safe.|A private stack does not make every referenced object private. A reference stored on the stack can reach shared data.|Which states does a second thread share when it handles the next request?|threads
os:scheduling|Who Gets the CPU Next?|Policy changes who runs first|Ready queue>Choose runnable task;Choose runnable task>CPU slice;CPU slice>Run or requeue|FCFS serves ready work in arrival order. Non-preemptive SJF picks the shortest available burst. Round Robin rotates available tasks at quantum boundaries. A priority scheduler may prefer urgent work, with aging to reduce indefinite delay. Preemptive SJF, also called shortest remaining time first (SRTF), revisits the choice when a new job arrives. Turnaround is completion minus arrival. Subtract CPU burst from turnaround for waiting time in a CPU-only trace.|Know the workload and metric before comparing policies. Zero switch cost and known bursts are lab assumptions.|Why can Round Robin improve first response while increasing overhead on real machines?|sched|cpu
os:context|Context switching|Resume the chosen thread where it left off|Save task A>Scheduler;Load task B>Resume B|A context switch preserves execution state such as registers and the program counter, and restores another thread's state. A process change may also change active address-translation context. Hardware and kernel policy determine which cached entries can be reused.|Neither every interrupt nor every system call schedules a different thread. CPU cache effects vary.|Which state must survive a timer preemption, and what may differ when switching address spaces?|mechanism,tlb
os:files|Descriptors and ownership|An integer names a kernel reference|fd 4>Open file description;open description>File and offset|A file descriptor is a process-local handle. Duplicated descriptors can refer to the same open file description and share its offset. Close releases one descriptor reference. A socket and pipe can have descriptors too.|A pathname and an open descriptor name different things. Unlinking a pathname does not necessarily destroy an open file immediately.|Why can two duplicated descriptors observe a shared read position?|files
os:filesystem|Files, directories and metadata|A pathname lookup finds an object|Directory entry>File identity;File metadata>Data blocks|A directory associates names with file identities. Unix-like systems use inode metadata and filesystem-specific structures to locate data. A hard link can add another name for the same file identity. A symbolic link stores a path to resolve. Linux checks search permission on parent directories and the requested access on the final object. For example 0640 allows the owner read and write, the group read, and others neither under basic mode bits.|write completion and durability are separate. Filesystems and calls such as fsync define the persistence boundary.|Use rename, an open descriptor and a hard link to explain which parts of a file's identity can change.|fs,files
os:io|Blocking and readiness-driven I/O|Wait for bytes or wait for a signal|Blocking read>Thread sleeps;Readable event>Try nonblocking read|A blocking descriptor can park a caller until data or an error. Nonblocking reads can report that no data is ready. A readiness mechanism such as epoll lets one thread monitor multiple Linux descriptors. Events can become stale, so handle EAGAIN.|Readiness is distinct from completion. Readable can also mean EOF, and edge-triggered reads typically drain until EAGAIN.|How would a server handle a nonblocking socket that becomes unreadable after an event?|poll,files
os:ipc|Pipes, sockets and shared memory|Pick an ownership and synchronization boundary|Pipe or socket>Kernel-mediated stream;Shared memory>Explicit synchronization|A pipe connects endpoints for bytes. Sockets can communicate locally or across a network. Shared memory avoids copying between address spaces for the shared region, but participants need a synchronization and ownership protocol.|A byte-stream write is not necessarily returned as one matching read. Design message framing where required.|What makes shared memory a poor default for two independent services?|ipc,threads
os:signals|Signals and process lifecycle|Ask for shutdown, then reap|SIGTERM>Cooperative cleanup;waitpid()>Collect exit status|On Unix-like systems a process can normally handle SIGTERM for orderly shutdown, while SIGKILL cannot be caught. A parent collects a child's exit status with wait. Keep signal-handler work compatible with platform safety rules, then coordinate cleanup in normal code.|Sending a signal does not prove a process completed its cleanup. An exited child awaiting reaping is not still doing work.|Design a shutdown sequence for a parent managing worker processes.|signal,wait
`,
  ],
  [
    "Memory and synchronization",
    `
os:vm|Virtual memory and segmentation|Each program sees its own address space|Virtual address>Mapping and protection;Physical memory>Frame ownership|Virtual memory gives a process a view independent of physical placement. Paging uses fixed-size chunks. Segmentation is a different model that can use variable-size regions with bounds and protection. Real address-space layouts depend on the ISA and OS. A fixed-size allocation can waste space inside its final page. With variable-sized contiguous segments, scattered free holes can prevent allocation even when their total is large enough.|A process having a 64-bit address type does not mean every bit is used for valid virtual addressing.|Why can two processes use the same virtual address and reach different frames?|vm,segment,paging
os:paging|Where Is My Memory?|Translate the page and retain the offset|Virtual page>TLB or page table;TLB or page table>Frame + offset;Frame + offset>Physical address|In this 4 KiB teaching model divide the virtual address by 4096 to split page and offset. A TLB entry can supply a cached translation. On a miss, a present page-table entry can still provide the frame; exact walk and refill mechanisms vary.|A TLB miss alone is not a page fault. A fault can also come from a protection violation despite a translation.|What changes when a TLB entry expires while the page is still resident?|paging,tlb|memory
os:faults|Page faults and replacement|Classify whether a fault can be repaired|Mapped page absent>Handle demand access;Invalid access>Reject or report|A valid nonresident mapping may be loaded or allocated on demand. Invalid or forbidden access is handled differently. When memory is scarce, a replacement policy can reclaim a frame. Dirty victims may need writeback; Clock is one way to approximate recency.|A fault does not always mean disk I/O. Zero-fill, copy-on-write and a page already in the cache can be cheaper cases.|Compare a first anonymous allocation, a read from an evicted mapped file and an invalid pointer.|fault,replace
os:memory-mapping|Mapped files and page cache|Access file data through memory|mmap()>Virtual range;First touch>Fault and map|File-backed mappings make file ranges accessible through virtual pages. A shared mapping can propagate modifications according to mapping and synchronization rules. A private mapping can use copy-on-write. File caching and writeback are separate from virtual address translation.|A mapped page is not a promise of immediate durability. Plan synchronization and lifetime explicitly.|Choose between reading a file into a buffer and mapping it when the program needs random access.|mmap,fault
os:sync|Mutexes, semaphores and critical sections|Protect the invariant, or count permits|Mutex>One owner in critical section;Semaphore>Bound concurrent users|Protect a read-modify-write invariant with a mutex around the whole sequence. A counting semaphore can admit a bounded number of workers to a scarce resource. Define who releases access and when it happens on errors.|A counting semaphore and a mutex have different ownership rules. An atomic counter alone may not protect a multi-field invariant.|Which primitive protects a balance and which limits calls to a worker pool?|locks,sem
os:conditions|Condition variables and predicates|Wait for state, then recheck it|Queue empty>Release lock and wait;Release lock and wait>Wakeup;Wakeup>Acquire lock and recheck|Wait on a condition variable while the predicate is false, under its mutex. Waiting releases the mutex and re-acquires it before returning. Wakeups and competing consumers mean one notification is not proof that the predicate still holds. For a bounded producer-consumer queue, protect count and contents under one lock. Producers wait while full and consumers while empty. Readers-writers policies instead allow concurrent readers while excluding writers.|Code using if instead of while can consume from an empty queue after a wakeup.|Explain the lock and loop around waiting for a work item.|condition
os:deadlock|Waiting Forever|An ownership cycle prevents progress|A holds L1>A waits for L2;B holds L2>B waits for L1|Deadlock needs mutual exclusion, hold-and-wait, no forced resource preemption and circular wait. A global acquisition order removes circular wait for covered locks. Avoidance instead evaluates whether a grant could leave an unsafe state when resource claims are known. Starvation leaves a participant waiting while others progress. In livelock the participants keep reacting to each other without completing work.|Starvation means a worker is indefinitely denied service. In livelock workers act but keep preventing useful progress. Neither requires a stable wait cycle.|Show the cycle for two transactions acquiring the same two locks in reverse order.|deadlock|locks
os:containers|Namespaces and control groups|Isolation and accounting solve different problems|Namespace>What the process sees;Cgroup>What resources it uses|Linux namespaces isolate views such as process IDs, network devices or mount points. Cgroups organize processes and apply configured accounting and resource controls. A container typically uses both plus separate security controls.|A namespace does not itself impose a CPU or memory quota. Cgroups are not a substitute for an access boundary.|Which mechanism explains why a worker sees few processes but still competes for CPU?|ns,cgroup
os:observability|Diagnose CPU, memory and I/O|Measure where work spends time|Runnable backlog>CPU evidence;Blocked workers>I/O or lock evidence|Start with latency distributions and a reproducible request. Check CPU utilization plus run queue, memory pressure plus reclaim and faults, and I/O or lock wait. Linux PSI measures time tasks stall on resources and can corroborate contention.|High latency alone does not identify CPU saturation. A low average can hide a busy core or short spikes.|What measurements separate CPU, locked resources and slow disk during a latency spike?|psi,sched,fault
os:os-interview|Debug a slow concurrent service|Compare blocked and runnable time|Request latency>Break down time;Wait graph>Check ownership|Start with arrivals, service time and capacity. Identify whether workers queue for CPUs, block on shared locks or wait on I/O. Pair a thread snapshot with resource and request measurements, then change one variable and compare outcomes.|Adding threads can increase coordination cost or queue pressure. Choose a hypothesis tied to evidence.|A service slows after parallelism doubles. Which two competing explanations would you test first?|sched,deadlock,psi
`,
  ],
  [
    "Links, routing and transport",
    `
net:layers|Network layers and encapsulation|Each layer supplies a different service|HTTP message>Transport stream;IP packet>Link frame|The Internet model groups application, transport, Internet and link concerns. The OSI seven-layer model is a teaching vocabulary with presentation and session layers described separately. Encapsulation adds layer-specific headers. A next-hop frame is distinct from an end-to-end application message.|Models do not map one-to-one. TLS and QUIC illustrate why layering diagrams are useful approximations.|Which addresses and headers can change at a router while the application request stays the same?|arch,ip
net:url|URLs and origins|Name the service and resource|https + host + port>Origin;Path + query>Resource request|A URL provides scheme, hostname, effective port and resource components. For a conventional HTTPS origin, scheme, host and port define origin identity. The fragment stays client-side. The existing Journey follows one fresh navigation using TCP and TLS.|A common domain suffix does not make two URLs same-origin. An origin is not the same thing as a resolved IP address.|Why can two hostnames sharing an address still be different origins?|url,http
net:ip|IP addresses, routers and routing|Forward to the most specific next hop|Destination IP>Longest matching route;Longest matching route>Next hop;Next hop>Outgoing link|A router matches a destination against its routing information and forwards via a next hop. Longer matching prefixes are more specific, while routing protocols or configuration populate candidates. Link addressing changes as packets cross different links. IPv4 has 32 address bits and IPv6 has 128. An IPv6 /64 leaves 64 bits outside the prefix. On Ethernet IPv6 uses Neighbor Discovery instead of IPv4 ARP.|Routing between networks differs from switching frames within a LAN. NAT can deliberately translate packet addresses.|Given a default route, a /16 and a matching /24, which route is preferred and why?|ip,cidr,ipv6,nd
net:cidr|CIDR and subnet boundaries|Prefix fixes the leading bits|IPv4 address + /26>Network prefix;Remaining bits>Address interval|IPv4 has 32 bits. A /26 fixes 26 leading bits, leaving 64 addresses. Both endpoints belong to the CIDR interval. For example 192.0.2.70/26 spans .64 through .127.|Do not subtract two unusable hosts from every prefix. Address range, interface assignment and special /31 or /32 uses are different questions.|Are 192.0.2.70 and 192.0.2.127 in the same /26? What about 192.0.2.128?|cidr
net:lan|Switches, MAC addresses and ARP|Find the local next-hop link address|IPv4 next hop>ARP request;Target MAC>Switch forwards frame|A host uses ARP to resolve an IPv4 next-hop address on its local link. For a remote IP, that next hop is usually a gateway. An Ethernet switch normally learns source MACs and forwards known unicast frames by destination. IPv6 uses Neighbor Discovery rather than ARP.|ARP does not find a remote destination's MAC across routers.|What MAC address should a client use for a frame carrying a packet addressed to a remote service?|arp,nd
net:nat|DHCP, NAT and port mappings|Configure a host, then translate at a boundary|DHCP>Lease and options;NAT table>Translate address and port|DHCP can lease an address and supply options such as router and DNS server information. Traditional port-address translation tracks flows by translated address and port so replies can be mapped back. These solve different deployment needs.|NAT does not inherently authorize applications or replace an explicit firewall policy. A new outbound flow may change the translated source port.|Trace an outbound request from a newly leased laptop through its gateway and back.|dhcp,nat
net:dns|DNS resolver path|Follow referrals to an authority|Stub resolver>Recursive resolver;Authoritative server>Record or negative reply|The Journey's cold case walks delegations through root and top-level domain servers to the authority. The recursive resolver returns an answer to the stub. A real browser may use a different resolver arrangement or cached records.|The browser normally does not query every authoritative server itself. A name lookup does not fetch the page.|Who follows the referrals in a cold case and when can that work be avoided?|dns
net:dns-cache|DNS caching and negative answers|An absence can be cached|Valid cached A>Skip referral lookup;NXDOMAIN>Negative cache entry|Positive answers have TTLs. Authoritative negative answers can be cached under negative caching rules. An existing name with no record of the requested type is distinct from a name that does not exist and a temporary failure.|Caching a name answer does not imply reusing a TCP connection or cached HTTP response.|An old hostname continues returning NXDOMAIN after deployment. What records and TTLs would you check?|dns,neg
net:transport|TCP versus UDP|Choose a stream or datagrams|TCP>Reliable ordered bytes;UDP>Independent datagrams|TCP establishes a connection and exposes an ordered byte stream with loss recovery and flow control. UDP preserves datagram boundaries but leaves delivery, duplicate handling and ordering to a higher layer if needed.|UDP does not imply the whole protocol is unreliable. QUIC uses UDP and implements reliable streams.|Why might a realtime media path choose datagrams while a file transfer needs reliable delivery?|tcp,udp,quic
net:tcp|TCP establishment and termination|Establish both directions, close them separately|SYN → SYN-ACK → ACK>Connected;FIN and ACK>Half-close possible|The normal TCP handshake synchronizes sequence spaces. A FIN closes its sender's byte stream after prior data. The other direction can remain open. A reset aborts rather than providing ordinary end-of-stream semantics.|HTTP requests can reuse connected transports. A handshake diagram is one connection lifecycle, not a required step for each request.|Explain how a peer can stop sending while still receiving on the same connection.|tcp
net:tcp-loss|Reliability, flow and congestion control|Three separate limits on progress|Sequence and ACK>Detect missing bytes;Receive and congestion windows>Bound in-flight bytes|A TCP ACK identifies the next byte expected in order. After SYN at sequence 1000, expect ACK 1001; 300 in-order bytes from 1001 yield ACK 1301. Retransmit missing bytes as TCP's detection rules require. Flow control protects receiver capacity; congestion control adapts offered load to the path.|An ACK does not show that the application consumed the bytes. The receiving and congestion windows solve different problems.|What does ACK 1301 mean and what might prevent the sender from transmitting more?|tcp,cc
`,
  ],
  [
    "Web requests and diagnosis",
    `
net:http|HTTP semantics, cookies and sessions|A request has semantics above transport|Method and target>Server handles request;Server handles request>Status and headers;Status and headers>Client interprets result|HTTP methods, status codes, headers and representations describe an exchange independently of transport. A server can issue Set-Cookie and a client can send a scoped Cookie on later requests. An application may use a cookie as a session identifier to look up server-side state. CORS controls browser response sharing across origins. Some requests first need a successful OPTIONS preflight. Server authorization still applies to every request.|A cookie and a server-side session are distinct. A 200 response does not prove the application returned the right data.|What happens to login state when an HTTP connection is replaced but a valid session cookie is still sent?|http,cookies
net:tls|HTTPS and TLS identity|Authenticate the service and protect traffic|Client hello>Handshake and keys;Service certificate>Verify requested name|TLS 1.3 negotiates keys and authenticates its peer according to the handshake and validation policy. In ordinary HTTPS, check certificate trust and the requested service identity. Established keys protect later application traffic; successful TCP alone provides neither property.|Valid for a different hostname is still a name mismatch. Generic certificate errors can have many causes.|A TCP handshake completed but TLS rejected the name. What does that tell you about each layer?|tls,identity
net:http-cache|HTTP freshness and validation|Reuse a response or ask if it changed|Fresh cached response>Reuse;ETag + conditional GET>304 or new result|HTTP caching controls response reuse. Freshness rules can let a cache reuse a stored response. A stale response can often be revalidated with If-None-Match, and 304 lets a cache update metadata and reuse the stored representation.|An HTTP response cache is neither the DNS cache nor a TCP connection pool. Respect Cache-Control and relevant Vary keys.|Why can a service be up and still show yesterday's report? What cache evidence would you inspect?|cache,http
net:http-versions|HTTP versions and multiplexing|Keep semantics and change the framing|HTTP/1.1 or HTTP/2>Usually TCP;HTTP/3>QUIC over UDP|HTTP/1.1 uses text start lines and can reuse a connection. HTTP/2 frames and multiplexes streams, usually over TLS and TCP on the web. HTTP/3 maps HTTP to QUIC streams over UDP. QUIC avoids TCP's cross-stream delivery blocking from loss in one stream, though the connection still shares congestion control.|HTTP/3 does not use TCP. Selecting a newer version is not proof of lower latency for a particular workload.|Compare what a packet loss can block when multiple requests share HTTP/2 or HTTP/3.|http1,http2,http3,quic
net:proxies|Forward and reverse proxies|Place the intermediary on the correct side|Client>Forward proxy;Reverse proxy>Origin fleet|A forward proxy represents clients to destinations, often enforcing client egress policy. A reverse proxy fronts origin services, routing requests and optionally terminating TLS. With termination the hop to the origin can use a separate upstream connection and identity policy.|A proxy can generate its own status codes. A client-visible error does not identify the final origin without more evidence.|Where should you look for a 503 if a reverse proxy and origin log requests separately?|http,tls
net:load-balancing|Load balancing and health|Send new work to eligible instances|Incoming requests>Selection rule;Health signal>Eligible origins|A load balancer chooses among backends using a policy such as round robin, least connections or affinity. Health probes and outlier data inform eligibility. Request-aware balancing and connection-aware balancing distribute different units.|A successful health check verifies the configured probe. It does not validate every endpoint or downstream dependency.|How can evenly distributed connections produce uneven HTTP/2 request load?|http,http2
net:websocket|WebSocket and server-sent events|Match the direction to the update pattern|WebSocket>Two-way messages;EventSource>Server-to-client events|A WebSocket establishes a bidirectional message channel. The common HTTP/1.1 setup upgrades the connection. SSE sends server events over a streaming HTTP response and can reconnect with an event ID. Plan timeouts, reconnect and replay behavior. Polling is simpler for infrequent updates but pays per request and can delay visibility until the next poll.|A persistent channel does not guarantee delivery after reconnect. Applications can still need event IDs and recovery.|Choose WebSocket or SSE for a live status dashboard and explain the trade-off.|ws,sse
net:timeouts|Timeouts, deadlines and retries|Spend a bounded time budget|Total deadline>Budget each stage;Retry policy>Backoff and idempotency|Name resolution, connection setup, TLS and service work can each consume time. Use a request-wide deadline with stage limits where appropriate. Retry only when semantics and budgets permit; use backoff and jitter to avoid adding pressure during outages. Measure pool checkout separately from connection establishment. A reusable socket avoids setup only while healthy. Bound pool waits and clean up on timeout so stalled calls cannot occupy every lease.|A timeout does not prove the server never acted. A retry of a non-idempotent mutation may duplicate effects.|How would you distinguish a connection deadline from an upstream HTTP timeout and choose a safe retry?|http,tcp,tls
net:net-interview|Why Is the Website Not Opening?|Find the earliest boundary with failed evidence|DNS → TCP → TLS>Connectivity and identity;HTTP → application>Response and behavior|Reconstruct which stage succeeded before a failure. An explicit name error, reset, identity failure, service response or malformed business result narrows the search differently. Check logs at the boundary before concluding root cause.|One symptom can have several causes. Successful HTTP status is not proof of correct application behavior.|A page loads stale data with HTTP 200. Which layer is working in the trace and what would you inspect next?|dns,tcp,tls,http|network
`,
  ],
] as const;

const requirements = Object.fromEntries(
  systemsTracks.flatMap(([area, , , rows]) =>
    rows
      .trim()
      .split("\n")
      .map((line) => {
        const [id, , , , , prereqs] = line.split("|");
        return [
          area + ":" + id,
          prereqs
            ? prereqs
                .split(",")
                .map((key) => (key.includes(":") ? key : area + ":" + key))
            : [],
        ];
      }),
  ),
);
export type SystemsLab = "cpu" | "memory" | "locks" | "network";
export type SystemsConcept = {
  id: string;
  title: string;
  lesson: string;
  pitfall: string;
  prompt: string;
  diagram: Diagram;
  sources: readonly (readonly [string, string])[];
  prerequisites: string[];
  lab?: SystemsLab;
};
export const systemsGroups = groups.map(([title, rows]) => ({
  title,
  concepts: rows
    .trim()
    .split("\n")
    .map((row): SystemsConcept => {
      const [
        id,
        title,
        result,
        segments,
        lesson,
        pitfall,
        prompt,
        sources,
        lab,
      ] = row.split("|");
      const labels: string[] = [];
      function node(label: string) {
        if (!labels.includes(label)) labels.push(label);
        return labels.indexOf(label);
      }
      const links = segments.split(";").map((segment) => {
        const [from, to] = segment.split(">");
        return [node(from), node(to)] as const;
      });
      return {
        id,
        title,
        lesson,
        pitfall,
        prompt,
        diagram: { labels, links, result },
        sources: sources
          .split(",")
          .map((key) => references[key as keyof typeof references]),
        prerequisites: requirements[id] ?? [],
        lab: lab as SystemsLab | undefined,
      };
    }),
}));
export const systemsConcepts = systemsGroups.flatMap(
  ({ concepts }) => concepts,
);
