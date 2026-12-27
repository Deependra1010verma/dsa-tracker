const foundations: Record<string, readonly [string,string,string,string]> = {
  "os:processes":["Why an operating system exists",
    "The CPU executes instructions, RAM holds active state and storage keeps data across power loss. A program on disk becomes a process when the OS creates an execution context and address space. The kernel schedules CPU time, enforces isolation and provides controlled access to devices.",
    "Trace a receipt worker from created to runnable, running, blocked and exited. Its process control information includes identity, mappings, open resources and scheduling state. Individual thread contexts include registers and a stack pointer. A blocked read can release CPU time without ending the process.",
    "Program file disk par hai. Run karte hi OS usko address space aur resources deta hai. CPU free ho toh runnable thread ko chance milta hai."],
  "os:syscalls":["Compare calls and interrupts",
    "A syscall is a deliberate request from application code. The processor enters the kernel through a controlled entry point. A hardware interrupt can arrive asynchronously, such as a device completing I/O or a timer expiring.",
    "A read can return buffered bytes immediately or block. Device completion can make the thread runnable again. A kernel entry can return to the same thread, so count actual dispatch changes separately.",
    "System call mein app kernel se kaam maangti hai. Interrupt mein timer ya device signal deta hai. Har entry par thread switch zaroori nahi."],
  "os:scheduling":["Read a schedule by its boundaries",
    "For a CPU-only task, response = first dispatch − arrival, turnaround = completion − arrival, and total wait = turnaround − CPU burst. This model knows burst lengths and ignores switch cost.",
    "With A arriving at 0 for 5 units and B arriving at 2 for 1, FCFS finishes A at 5 and B at 6. In Round Robin with quantum 2 and arrivals admitted before requeue, B finishes at 3. Compare with SRTF and consider the cost of adding dispatches. Nonpreemptive SJF does not interrupt A.",
    "Pehli baar CPU milne tak response time hai. Ready queue mein total wait alag ho sakta hai, kyunki task dobara line mein lag sakta hai."],
  "os:io":["Separate buffering, caching and storage work",
    "A buffer holds bytes while producer and consumer run at different speeds. A cache keeps a copy for future reuse. The OS page cache can absorb writes before storage sees them. SSDs avoid mechanical seek time but still have finite bandwidth, queue depth and write latency.",
    "If a serial durable flush lasts 8 ms, the ceiling is 125 flushes per second before other costs. Grouping 10 receipts per flush can raise receipt throughput, at the cost of waiting for a batch. A successful buffered write alone does not establish durability.",
    "Buffer data ko temporarily hold karta hai, cache reuse ke liye copy rakhta hai. Durable receipt ka acknowledgement required sync successful hone ke baad do."],
  "os:vm":["Separate allocation and address translation",
    "Variable-sized contiguous allocations can leave separated free holes, which is external fragmentation. Fixed-size pages avoid that requirement for physical frames, but the final page can have unused bytes, which is internal fragmentation. Segmentation models a variable-length region with base and bounds.",
    "A 6 KiB request spanning two 4 KiB pages uses 8 KiB of frames and leaves 2 KiB unused in the last page. The page table maps virtual page numbers to frames. The TLB caches translations. A TLB miss can resolve without a page fault.",
    "Total free memory kaafi ho sakti hai lekin ek continuous hole na mile. Paging mein pages alag frames mein ja sakte hain."],
  "os:deadlock":["Distinguish unsafe states from deadlock",
    "For single-instance locks, draw worker → resource requests and resource → worker ownership. A cycle under the model's assumptions means neither participant can finish. Acyclic waiting can be slow without being deadlocked.",
    "In the allocation model, A holds two units and needs up to two more, B holds one and needs one, and one unit is free. Grant B one, let it finish and release, then grant A its remaining claim. With zero free units there is no guaranteed sequence under declared maxima. That alone does not prove both tasks are currently blocked.",
    "Wait chain aur cycle alag hain. Safe sequence mein kisi ek ko finish kara ke uske resources next process ko milte hain."],
  "os:observability":["Use JVM and OS evidence together",
    "Platform threads are scheduled by the OS. A Java 21 virtual thread usually runs on a carrier and can unmount during supported blocking operations, with version-specific pinning cases. More threads can help overlapping waits without increasing CPU capacity.",
    "Compare runnable time, thread dumps, GC pauses and memory pressure with cgroup counters. Low host CPU and rising checkout waits suggest a dependency or lease bottleneck. High descriptor count plus 'too many open files' calls for checking ownership and process limits. Buffered writes and cache hits need separate durability and I/O evidence.",
    "Pehle dekho worker CPU pe runnable hai, monitor pe blocked hai, ya connection ka wait kar raha hai. Sirf thread count se reason nahi pata chalta."],
  "net:layers":["Follow a message across a link",
    "A LAN connects local devices, a switch forwards frames at the link layer, and routers forward packets across IP networks. A host sends nonlocal traffic to a next-hop gateway. WAN describes the interconnection across wider areas. The OSI layers are a conceptual model. The Internet stack commonly groups application, transport, Internet and link concerns.",
    "The browser passes HTTP data to transport. Each router chooses a next hop and prepares a new link frame. Without translation, IP endpoints still identify the original endpoints. The receiving application sees protocol messages, not the intermediate Ethernet frames.",
    "Switch local frame ko MAC se forward karta hai. Router packet ko IP prefix ke hisaab se next hop bhejta hai."],
  "net:ip":["Compare IPv4 and IPv6 forwarding",
    "IPv4 addresses have 32 bits and IPv6 addresses have 128. Prefix length identifies the routing portion. Forwarding uses the longest matching prefix. IPv4 TTL and IPv6 Hop Limit bound forwarding across routers.",
    "An IPv6 destination 2001:db8:1::7 matches a route for 2001:db8::/32 ahead of ::/0. IPv6 Neighbor Discovery resolves the local next hop in place of ARP. DHCP can supply host configuration. NAT maintains separate translation state when used.",
    "Prefix jitna specific hai utni specific route. IPv6 mein local link address ke liye ARP ki jagah Neighbor Discovery hota hai."],
  "net:tcp":["Read the handshake and the half-close",
    "A port demultiplexes transport traffic to the receiving endpoint. A connected TCP flow is identified by local and remote addresses and ports, within its protocol and namespace. TCP sequence numbers count bytes, with SYN and FIN each consuming one sequence number.",
    "SYN at 100, three payload bytes, then FIN consume five sequence numbers. The next cumulative ACK is 105 after contiguous reception. A FIN ends one sending direction. Flow control bounds work the receiver can buffer, and congestion control reacts to network capacity and loss.",
    "ACK agla expected byte batata hai. FIN se ek direction close hoti hai, doosri abhi send kar sakti hai."],
  "net:http":["Read methods, status and headers together",
    "GET requests a representation. POST submits content for processing, so a repeated POST can duplicate work unless the application defines a safe replay contract. PUT requests replacement of the target state and is idempotent in its intended effect. A response status describes the result, and headers carry metadata such as content type and cache policy.",
    "Trace POST /receipts with Content-Type: application/json. A successful creation can return 201 and Location: /receipts/A. A later GET can return 200 with the receipt, or 304 after a matching conditional request. Reusing the TCP connection avoids another setup, while the session still needs validation on the new request.",
    "Method se intent pata chalta hai, status se outcome, aur headers se representation ki details. Same connection par bhi server har request ki authorization check karta hai."],
  "net:http-cache":["Inspect an actual response shape",
    "A cached response can be fresh, require validation or be unusable for a request. no-cache allows storage subject to the normal rules but requires validation before reuse. no-store prohibits storage under the cache policy. Vary identifies request fields that affect response selection.",
    "Read 'Vary: Accept-Language', 'Age: 42' and the ETag before diagnosing a wrong language. If the origin returns 304 for a matching representation, reuse the stored body with updated metadata. If it returns a new 200, use its new representation. Keep authenticated data scoped to the correct cache policy.",
    "304 mein naya body nahi aata. Sahi cached variant ka body use karo, aur Vary se request ka matching header check karo."],
  "net:proxies":["Trace an edge cache and its origin",
    "A CDN routes requests to an edge using provider policy. A cacheable edge hit can serve content without contacting the origin. A miss or required validation goes upstream. A forwarding proxy represents the client, while a reverse proxy represents services behind it.",
    "Compare Date, Age, Cache-Control and edge request IDs for an old product image. Check the origin version and variant before purging. Use versioned URLs for immutable assets and a separate cache policy for authenticated receipts.",
    "CDN edge par fresh copy hai toh origin tak request nahi jaati. Old response pe edge ka Age aur origin ka version compare karo."],
  "net:timeouts":["Budget latency and throughput separately",
    "Latency times one operation. Throughput counts completed operations per unit time. Bandwidth describes link capacity. A large transfer can hit bandwidth limits while a small API call is dominated by lookup, connection, first-byte or pool delays.",
    "At 8 Mbit/s, 200,000 bytes take at least 200 ms to serialize before propagation and protocol costs. A connection timeout means establishment did not finish within its budget. A read timeout means an established exchange waited too long for bytes. A deadline caps the whole operation including checkout and retries.",
    "Connect timeout aur read timeout alag stages hain. Har retry se pehle remaining total budget aur duplicate write ka risk dekho."],
  "net:net-interview":["Follow the receipt before choosing a fix",
    "Trace browser → DNS → TCP → TLS → HTTP → reverse proxy → OS scheduling → JVM worker → Spring MVC → service → PostgreSQL → response. In the synthetic lifecycle, compare DNS failure, TLS identity mismatch, CPU throttling, pool waits, cached variants and lost responses.",
    "A gateway can emit 504 even when the service later commits. Match the request correlation ID, compare gateway and application timestamps, then check the scoped receipt and outbox. In the loopback fixture, refusal and slow HTTP are real local observations. The DNS, TLS and operating-system details in the timeline are modeled.",
    "Same timeout browser pe dikh sakta hai, lekin cause DNS, proxy, worker queue ya DB ho sakta hai. Pehle evidence match karo, phir fix bolo."],
};

export default function SystemsFoundations({topic}:{topic:string}) {
  const entry=foundations[topic];
  if(!entry)return null;
  const [title,lead,example,hinglish]=entry;
  return <details open={topic==="os:processes"||topic==="net:layers"}>
    <summary>{title}</summary>
    <p>{lead}</p>
    <p>{example}</p>
    <p lang="hi-Latn">{hinglish}</p>
    {topic==="net:net-interview" && <a href="#learn/topic/net:net-interview/simulate/reference">Step through the receipt timeline →</a>}
  </details>;
}
