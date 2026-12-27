// Author responses stay on the server until the matching attempt is saved.
export const systemsFeedback: Record<string,{request:string;answer:string;issue:string;repair:string}> = {
  "systems-os-processes@1": {
    "request": "Two JVMs each map 120 MiB private resident data and the same 40 MiB read-only library. Estimate summed RSS and unique footprint.",
    "answer": "RSS sums to 320 MiB. Count the library once for 280 MiB unique under these assumptions. Proportional accounting gives 140 MiB each.",
    "issue": "After a fork the parent's RSS barely changes, yet memory rises as the child writes.",
    "repair": "Compare private dirty growth against shared pages. Copy-on-write makes modified pages private. Replay with reads only before blaming a JVM heap leak."
  },
  "systems-os-threads@1": {
    "request": "Estimate stack reservations for 300 platform threads at 1 MiB each. Propose a smaller pool for a 12-connection writer.",
    "answer": "300 MiB of virtual reservation, resident usage varies. Start with 12 blocking writers and a bounded queue. Measure other work separately.",
    "issue": "Native thread creation fails while heap usage is low.",
    "repair": "Compare live platform threads, process limits, native memory and PID quota. Bound admission and load-test rejection. Raising heap may reduce native headroom."
  },
  "systems-os-syscalls@1": {
    "request": "Sketch a socket read that sleeps, then finishes after network input. Mark privilege and task changes.",
    "answer": "A syscall enters kernel mode on behalf of the caller. With no data the task may sleep. A device interrupt and deferred work can make it runnable. It resumes in kernel and returns to user mode.",
    "issue": "A profiler reports many system calls but very few voluntary switches.",
    "repair": "Compare cached reads and blocking reads with switch counts. A mode transition alone need not switch tasks. Batch tiny reads and verify latency."
  },
  "systems-os-scheduling@1": {
    "request": "A arrives at 0 with burst 7, B at 2 with 2, C at 3 with 1. Use SRTF with earlier arrivals winning ties. Find mean waiting.",
    "answer": "A 0–2, B 2–4, C 4–5, A 5–10. Turnaround 10, 2, 2 minus bursts gives waits 3, 0, 1. Mean 4/3. SJF without preemption finishes A first.",
    "issue": "A low-priority export stays ready for minutes under steady urgent traffic.",
    "repair": "Chart queue age by class and runnable time. Use aging or reserved capacity. Replay sustained arrivals and check export progress and urgent p99."
  },
  "systems-os-context@1": {
    "request": "Estimate one-core time lost to 8,000 switches per second at 3 µs each. What else could cost time?",
    "answer": "24,000 µs per second is 2.4% direct cost. Cache disruption and migration add variable effects. Same-process switches can keep address mappings.",
    "issue": "Smaller time slices improve first response but reduce completed jobs.",
    "repair": "Compare switches per completion, migration and cache misses at fixed input. Try a longer quantum and measure response and throughput together."
  },
  "systems-os-files@1": {
    "request": "Sketch safe Java file streaming when parsing can throw. What happens after dup on Linux?",
    "answer": "Use try (var in = Files.newInputStream(path)) { parse(in); }. Duplicated descriptors share an open file description. Close every owner, including error paths.",
    "issue": "Open count climbs to 256 of 256. New sockets fail with EMFILE only after parse errors.",
    "repair": "Group descriptors by type and correlate failed parses with unreleased streams. Fix lifetime, inject 500 bad files, verify count returns to baseline. Raising the limit only buys time."
  },
  "systems-os-filesystem@1": {
    "request": "A group reader sees mode 0640 on a report and 0700 on its parent owned by another user. Predict open without elevated rights or ACLs.",
    "answer": "Denied at traversal. Give the intended group search permission on each needed parent and read on the file. Directory listing also needs read.",
    "issue": "Logs vanish from ls after rotation but disk space stays occupied.",
    "repair": "Compare filesystem usage with linked file totals and inspect open deleted files. Reopen logs safely. Verify blocks free after the last reference closes."
  },
  "systems-os-io@1": {
    "request": "A serial flush takes 8 ms. Bound flushes per second and receipts per second with groups of 10.",
    "answer": "1000/8 = 125 flushes/s and at most 1250 receipts/s ignoring other costs. Acknowledge durable writes only after the required sync succeeds.",
    "issue": "API p99 follows fsync p99 from 4 to 80 ms. CPU stays low and device queues grow.",
    "repair": "Correlate flush duration and queue depth against DB waits. Test bounded group commit without weakening durability. Repeat a crash and recovery check."
  },
  "systems-os-ipc@1": {
    "request": "Sketch a length-prefixed IPC reader for payloads up to 4096 bytes.",
    "answer": "Read a fixed four-byte length, reject negative or excessive sizes, then read exactly that many bytes or fail on premature EOF. Compare message queues for built-in boundaries.",
    "issue": "Consumer waits for EOF after its producer exits. A sibling still has a write end.",
    "repair": "Inspect inherited descriptors. Close unused copies or set close-on-exec where appropriate. Repeat with an idle sibling and bound shutdown time."
  },
  "systems-os-signals@1": {
    "request": "Plan a 20 s shutdown with a 15 s drain. Account for child processes.",
    "answer": "Stop admission, drain in-flight work, reserve 5 s for cleanup and reap exited children with wait. Use an init that forwards signals and reaps if needed.",
    "issue": "Deployments leave many Z entries. Sending more termination signals has no effect.",
    "repair": "Check parent PID and wait handling. Zombies have already exited. Fix reaping and verify repeated worker exits leave no zombies."
  },
  "systems-os-vm@1": {
    "request": "Free holes are 3, 5 and 4 KiB. Can a contiguous 8 KiB segment fit? Compare 5 KiB in 4 KiB pages.",
    "answer": "12 KiB free but the largest hole is 5 KiB. External fragmentation blocks the segment. Two pages hold 5 KiB with 3 KiB internal waste.",
    "issue": "A native arena rejects a large contiguous allocation despite many free bytes.",
    "repair": "Measure largest free run and allocator constraints before assuming a leak. Compare compaction where movable with smaller chunks and check peak usage."
  },
  "systems-os-paging@1": {
    "request": "Translate virtual address 13234 with 4096-byte pages and VPN 3 mapped to frame 9. Assume a TLB miss and present entry.",
    "answer": "13234 = 3 × 4096 + 946. Walk the page table. Physical address = 9 × 4096 + 946 = 37810. A translation miss alone needs no page-in.",
    "issue": "A larger working set raises TLB misses but major faults stay flat.",
    "repair": "Compare translation walks per access and locality. Test tighter layouts before larger pages. Check memory waste and latency as well as misses."
  },
  "systems-os-faults@1": {
    "request": "With three empty frames trace 1 2 3 1 4 1 under FIFO and LRU. Count cold loads.",
    "answer": "First three miss. FIFO evicts 1 on 4 then misses on 1 for five faults. LRU evicts 2 and hits 1 for four. Optimal evicts a page never used again.",
    "issue": "Throughput collapses with sustained refaults, major faults and swap reads under memory pressure.",
    "repair": "Compare working set with limit and inspect reclaim stalls. Reduce concurrency or live data. Replay at equal rate and check sustained refaults, throughput and tail latency."
  },
  "systems-os-memory-mapping@1": {
    "request": "Touch one byte every 4 KiB in a 16 MiB aligned mapping. How many pages are visited?",
    "answer": "16 × 1024 / 4 = 4096 pages. Readahead and preexisting cache change actual fault counts. Compare buffered streaming for sequential access.",
    "issue": "A mapped reader fails with SIGBUS after a writer truncates the same file.",
    "repair": "Correlate fault address with current file length. Publish immutable snapshots by rename, retain old mappings safely and repeat concurrent replacement."
  },
  "systems-os-sync@1": {
    "request": "Implement a single atomic JVM counter and explain why two related balances need more.",
    "answer": "AtomicInteger.incrementAndGet() provides a single atomic update. Protect both balances under a common lock or transaction to preserve their sum.",
    "issue": "Two workers read 41 and both write 42. The field is volatile.",
    "repair": "Visibility does not combine read and write. Use a barrier to reproduce the lost update, replace with atomic increment and verify 43 under repeated races."
  },
  "systems-os-conditions@1": {
    "request": "Sketch a capacity-two producer and consumer using a common lock and two conditions.",
    "answer": "Under lock, while full await notFull, enqueue and signal notEmpty. Consumers loop while empty, remove then signal notFull. Unlock in finally. ArrayBlockingQueue is an alternative.",
    "issue": "After one wakeup two consumers race for one item. The second removes from an empty queue.",
    "repair": "Check whether wait is guarded by if. Recheck the predicate under the same lock after every wake. Stress with two readers, delayed producer and cancellation."
  },
  "systems-os-deadlock@1": {
    "request": "Compare two writers repeatedly backing off in sync with a writer bypassed by continuous readers.",
    "answer": "The first is livelock. Use ordered acquisition or randomized bounded retry. The second is starvation. A fair read-write lock can limit barging at a throughput cost.",
    "issue": "Two dumps show A owns invoice and waits for ledger. B holds ledger waiting for invoice.",
    "repair": "Build the ownership cycle. Require one acquisition order and test reversed request inputs with a timeout. More CPU cannot release either lock."
  },
  "systems-os-containers@1": {
    "request": "cpu.max is 50000 100000. Estimate sustained CPU capacity for four runnable workers.",
    "answer": "The group gets 50 ms aggregate CPU per 100 ms period, half a core on average. Parallel tasks can consume it early. Namespaces alone impose no such cap.",
    "issue": "Latency spikes every period while host CPU is idle. Throttled periods increase.",
    "repair": "Compare cpu.stat and quota to runnable demand. Bound workers or adjust capacity. Replay under the same limit and verify throttling and p99."
  },
  "systems-os-observability@1": {
    "request": "A service consumes 3 CPU seconds in one wall second on four cores for 150 requests. Compute demand.",
    "answer": "Average demand 20 ms CPU per completion if all work belongs to these requests. Three busy cores mean 75% aggregate. Check background load separately.",
    "issue": "One core stays full, completions stall and repeated JVM samples point to an empty-queue retry loop.",
    "repair": "Compare per-thread CPU deltas with repeated stacks and queue depth. Replace spinning with a blocking handoff. Verify idle CPU and wake latency."
  },
  "systems-os-os-interview@1": {
    "request": "Four request tasks submit children to the same four-worker executor and call get. Explain progress.",
    "answer": "All workers can block with children queued. Compose asynchronously or separate bounded pools. Compare a direct call when parallelism adds no value.",
    "issue": "Low CPU, four parked Future.get stacks, queued children and zero active SQL leases. A colleague suspects the database.",
    "repair": "No query began. Correlate thread ownership with queue age and free leases. Remove nested waits. Saturate all four parents and demand bounded completion."
  },
  "systems-net-layers@1": {
    "request": "An IPv4 packet carries 1460 application bytes plus 20 TCP and 20 IP bytes. Compute IP-layer efficiency.",
    "answer": "1460/1500 ≈ 97.33%. Link overhead, TLS and retransmissions reduce effective goodput. Keep measurement boundaries explicit.",
    "issue": "The API records 1460 bytes but a capture reports 1500 at IP.",
    "repair": "Compare header lengths at the same observation point before suspecting duplication. Verify payload counts after removing headers and accounting for offload."
  },
  "systems-net-url@1": {
    "request": "Compare https://shop.test/a with /b, https://shop.test:443/b and https://shop.test:8443/b.",
    "answer": "The relative path and explicit default port are same origin. Port 8443 differs. A reverse proxy can keep a single browser origin.",
    "issue": "Only the browser fails after the API moves to another port. OPTIONS lacks allowed headers.",
    "repair": "Inspect preflight origin, method and header names. Configure a narrow allowed origin and headers. Test approved and denied browser origins separately from authentication."
  },
  "systems-net-dns@1": {
    "request": "Model a stub asking a recursive resolver for receipts.example with no cached delegations. Count upstream exchanges without aliases.",
    "answer": "One each to root, relevant TLD and authority in the simplified delegated zone. Three upstream exchanges plus the stub exchange. Cached delegations can shorten this.",
    "issue": "The resolver returns SERVFAIL and no SYN appears. A healthy replica answers via an existing connection.",
    "repair": "Compare cached and fresh lookups with authority and resolver logs. Repair resolution or delegation first. Verify a fresh client reaches connect. No SYN weakens a listener diagnosis."
  },
  "systems-net-dns-cache@1": {
    "request": "NXDOMAIN cached at t=10 with SOA TTL 90 s and MINIMUM 30 s. A record appears at 25. Assume no policy cap.",
    "answer": "Negative lifetime is min(90,30) = 30 s. Expiry at 40 leaves 15 s after creation. A fresh resolver might succeed earlier.",
    "issue": "One region still resolves yesterday’s IP after a cutover. Its cached TTL is 180 seconds.",
    "repair": "Compare remaining TTL and authoritative answer, then distinguish DNS cache from persistent connections. Keep old endpoints available through transition and test after expiry."
  },
  "systems-net-ip@1": {
    "request": "Routes include default, 192.0.2.0/24 and 192.0.2.128/25. Where does .150 go? Contrast IPv6.",
    "answer": ".150 lies in 128–255 so /25 wins among eligible routes. IPv6 applies prefix matching to 128 bits and uses Neighbor Discovery rather than ARP.",
    "issue": "An AAAA answer works locally but the IPv6 service fails from another network while IPv4 succeeds.",
    "repair": "Trace the selected family, IPv6 route, listener binding and return path in the fixture. Verify both families independently. If IPv6 was published prematurely, withdrawing AAAA can mitigate impact while the listener or route is repaired."
  },
  "systems-net-cidr@1": {
    "request": "Find the IPv4 interval for 198.51.100.141/27 and split it into two equal subnets.",
    "answer": "Five host bits give blocks of 32. Floor(141/32) × 32 = 128. Last 159. Two /28 ranges are 128–143 and 144–159.",
    "issue": "Hosts .143 and .144 stop reaching each other after a /28 split.",
    "repair": "Check masks and subnet boundaries. .143 is broadcast and .144 the next network address on conventional /28 LANs. Reassign valid addresses and test routed traffic."
  },
  "systems-net-lan@1": {
    "request": "An IPv4 host sends to another subnet via a gateway. Identify ARP target and first frame destination.",
    "answer": "Resolve the local gateway IP to its MAC. The IP destination remains the remote service. A switch learns source MACs by VLAN and forwards known destinations by its table.",
    "issue": "ARP requests for the gateway never receive replies after a port move.",
    "repair": "Compare VLAN membership and gateway adjacency before investigating DNS. Restore the intended VLAN and verify neighbor resolution and the next routed hop."
  },
  "systems-net-nat@1": {
    "request": "Two clients use source port 5000 to the same server behind one public IPv4. Sketch distinct translations.",
    "answer": "Map the two private tuples to public ports 41001 and 41002. Reverse replies using state. DHCP may supply addresses, router and resolver independently.",
    "issue": "New outbound connections fail at a gateway with full translation state. Existing requests succeed.",
    "repair": "Measure active mappings, churn and port usage. Bound pools and reuse connections. Check new flow success under load before expanding capacity."
  },
  "systems-net-transport@1": {
    "request": "Choose transport semantics for disposable positions and durable receipts.",
    "answer": "Drop stale positions with sequenced datagrams if loss is acceptable. Use reliable streams over TCP or QUIC for receipts plus durable application acknowledgments and retry identity.",
    "issue": "A team assumes TCP delivery proves a payment committed after a disconnect.",
    "repair": "Compare transport ACKs with server commit and receipt lookup. If the service guarantees atomic deduplication for the original key and payload, replay within that guarantee and verify one durable record. Otherwise reconcile the outcome before issuing another write. A received byte is insufficient proof."
  },
  "systems-net-tcp@1": {
    "request": "Client SYN 500, then 80 contiguous bytes and FIN. Compute the next ACK after each.",
    "answer": "501, 581, 582. A pure ACK consumes no sequence space. FIN ends one sending direction, so the peer can still send.",
    "issue": "One synthetic port immediately returns RST. Another has unanswered SYN retries until deadline.",
    "repair": "A reset suggests active rejection or absent listener. Silence alone cannot locate a drop. Correlate listener state and both endpoint traces. Restore the listener or path and repeat."
  },
  "systems-net-tcp-loss@1": {
    "request": "cwnd is 24 KiB, advertised receive window 16 KiB, 10 KiB outstanding. Estimate additional data without new ACKs.",
    "answer": "min(24,16) − 10 = 6 KiB ignoring other constraints. A larger congestion window alone cannot raise the receiver limit.",
    "issue": "ACK stays at 101 despite later data. A retransmission fills 101–200 and ACK jumps to 301.",
    "repair": "A gap blocked cumulative delivery. Compare sequence ranges and receiver window to distinguish loss from a zero window. Repeat without loss and check recovery time."
  },
  "systems-net-tls@1": {
    "request": "Explain a fresh TLS 1.3 HTTPS connection before a receipt POST.",
    "answer": "After transport setup the peers negotiate parameters. Validate the server identity, certificate chain and proof of key possession, complete handshake verification and exchange protected application data. QUIC integrates TLS.",
    "issue": "TCP connects but the certificate names another service after a proxy change.",
    "repair": "Inspect intended hostname, SNI routing, chain and validity at the terminator. Restore the right binding. Test expected and mismatched names with verification enabled."
  },
  "systems-net-http@1": {
    "request": "Sketch a receipt read with an opaque session cookie and a cross-origin frontend.",
    "answer": "Use a secure HttpOnly cookie, explicit SameSite policy, authenticated owner checks, and exact allowed origin with credentials where needed. Protect state changes against CSRF.",
    "issue": "The backend returns 200 yet browser JS cannot read a credentialed response with allow-origin star.",
    "repair": "Compare the browser console with server logs. Use the permitted explicit origin and credentials policy. Verify unauthorized reads still fail. CORS is not server authorization."
  },
  "systems-net-http-cache@1": {
    "request": "A private cached GET has age 50 and max-age 60. At age 65 send If-None-Match with an unchanged ETag. Predict results.",
    "answer": "10 seconds remain initially. When stale a matching conditional request can return 304 without a new body. Reuse the stored representation with updated metadata.",
    "issue": "A shared proxy serves buyer A’s receipt to B on the same path.",
    "repair": "Disable shared storage for personalized content, purge affected entries and check authorization before reuse. Test two identities and consider no-store for sensitive data."
  },
  "systems-net-http-versions@1": {
    "request": "Compare three independent responses when a transport segment carrying one stream is lost.",
    "answer": "HTTP/1.1 commonly uses multiple connections or sequential responses. HTTP/2 multiplexes over one ordered TCP stream. HTTP/3 uses QUIC streams so unrelated ready streams may advance. Congestion is still shared.",
    "issue": "A client advertises HTTP/3 but uses HTTP/2 when UDP is unavailable.",
    "repair": "Inspect negotiated protocol and fallback, then compare clean and loss cases with equivalent requests. Avoid claiming zero blocking for all QUIC traffic."
  },
  "systems-net-proxies@1": {
    "request": "Map browser, outbound proxy, ingress, Spring and database. Where can a 502 arise?",
    "answer": "A gateway can produce 502 on an invalid upstream response. Track request IDs at each boundary and distinguish generated from forwarded statuses.",
    "issue": "Ingress reports 502 and invalid HTTP status line. The upstream port expects a different protocol.",
    "repair": "Check target port and protocol against the listener. Correct upstream configuration and assert a valid response. Increasing timeout cannot fix invalid framing."
  },
  "systems-net-load-balancing@1": {
    "request": "A and B alternate for six requests. Remove B before request 3. Count assignments assuming immediate health propagation.",
    "answer": "A,B,A,A,A,A gives 5 and 1. Real checks lag. Drain existing requests and admit only ready targets. Compare least outstanding work for uneven jobs.",
    "issue": "Ingress returns 503 with zero ready endpoints after probes switch to a nonexistent URL. Direct fixture requests work.",
    "repair": "Compare probe failures with application readiness. Correct probe path and verify withdrawal and rejoin. A healthy process can still be unready."
  },
  "systems-net-websocket@1": {
    "request": "For 600 idle clients polling every 5 s, calculate average request rate and propose alternatives.",
    "answer": "120 requests/s if spread evenly. SSE suits one-way receipt updates with event IDs. WebSocket fits bidirectional traffic. Both need bounded queues and reconnect policy.",
    "issue": "SSE updates arrive in bursts every minute while origin logs show immediate flushes.",
    "repair": "Compare timestamped origin writes with proxy delivery. Disable inappropriate buffering on that route, check idle timeouts and verify incremental arrival."
  },
  "systems-net-timeouts@1": {
    "request": "A 500 ms deadline spends 80 in checkout, 90 in connect and reserves 30 for response. What remains?",
    "answer": "300 ms maximum for upstream work including retries and backoff. Reuse healthy connections and propagate remaining time. Do not give every attempt a fresh 500 ms.",
    "issue": "Gateway emits 504 at 500 ms. Upstream reads finish at 680 ms. A retry duplicates work.",
    "repair": "Correlate upstream spans with the gateway deadline. Bound work, cancel when supported and preserve idempotency. Test slow and unavailable upstreams separately."
  },
  "systems-net-net-interview@1": {
    "request": "DNS 20 ms, TCP 30, TLS 30, request and first byte transit 30, server 70. Add a 250 kB body at 10 Mbit/s. Ignore overlap and overhead.",
    "answer": "First byte 180 ms. Body 250000 × 8 / 10000000 = 200 ms. Total 380 ms. A warm connection can avoid DNS, TCP and TLS setup. Check server queue separately.",
    "issue": "Spring accepts A. DB lease wait is 600 ms, SQL count zero, pool busy 2/2. A 503 follows. The caller blames DNS.",
    "repair": "Resolution and HTTP succeeded. Inspect pool holders and transaction scope before query tuning. Release leaks, bound checkout, repeat under saturation and verify recovery and one durable claim."
  }
};
