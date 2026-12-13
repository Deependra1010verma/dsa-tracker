# CareerOS completion sprint · Batch 04

Choose **Open Demo Workspace** on the loopback preview. Each study path keeps a browser-scoped place for the signed-in workspace. Pick a concept from its sectioned selector, follow a prerequisite, or advance directly to the next concept.

| Path | Reviewed before | Reviewed after | Coverage |
| --- | ---: | ---: | --- |
| [Operating Systems](http://127.0.0.1:4188/#theory/os) | 0/20 | 20/20 | Processes, threads, privilege, scheduling, context, address translation, faults, file and I/O lifetimes, synchronization, signals, resource isolation and diagnosis |
| [Computer Networks](http://127.0.0.1:4188/#theory/net) | 6/20 | 20/20 | Layering, origins, DNS, addressing and routing, ARP, DHCP and NAT, TCP and UDP, TLS, HTTP semantics and versions, proxies, load balancing, streaming updates and diagnosis |
| Entire curriculum | 86/215 | 120/215 | 95 objectives remain planned |

All 40 objectives have an original teaching diagram, an engineering distinction, a common mistake, Quick Revision, and an English interview prompt with optional ungraded self-review. Four have a bilingual three-chapter Watch sequence plus a dedicated experiment. The other 36 use visual explanations and references. The network path links back to the existing Journey for URL, cold and cached DNS, TCP, TLS and HTTP. The OS path links Java threads, executor ownership, JVM reachability, atomic updates and database locking to their existing lessons. [Curriculum manifest](curriculum-manifest.md#careeros-theory-concept-map) · [Journey assumptions](the-journey-of-a-click.md)

| Lab | What the learner can do | Model boundary |
| --- | --- | --- |
| [Who Gets the CPU Next?](http://127.0.0.1:4188/#theory/os/os:scheduling) | Compare FCFS, non-preemptive SJF and Round Robin. Select a workload, change the quantum, inspect ready queues and compare arrival, burst, waiting, response and turnaround on a Gantt chart. | One CPU, known bursts, no I/O, zero switch cost. Round Robin admits boundary arrivals before requeueing a preempted worker. [OSTEP scheduling](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf) |
| [Where Is My Memory?](http://127.0.0.1:4188/#theory/os/os:paging) | Inspect the TLB, page-table entry and frame. Predict a resident miss, an unmapped access or a demand fault, then map frame 12 and retry. | A 4 KiB teaching model with one address space and an available frame. It omits permissions, page-walk levels and real hardware timing. [OSTEP TLBs](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-tlbs.pdf) |
| [Waiting Forever](http://127.0.0.1:4188/#theory/os/os:deadlock) | Compare reversed and consistent lock acquisition. Inspect owners, blocked requests and the wait-for cycle. Try the protected dispatch-lane transfer. | Two exclusive locks and a deterministic action order. The model never launches threads that can hang. [OSTEP concurrency bugs](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf) |
| [Why Is the Website Not Opening?](http://127.0.0.1:4188/#theory/net/net:net-interview) | Identify the earliest failing boundary from five traces covering DNS, TCP, TLS, HTTP and incorrect application output. Open the existing protected Journey interview or upload transfer. | Replays fixed observations using the Journey's cold, warm and negative traces. HTTP/3 is covered separately as HTTP over QUIC. [TCP](https://www.rfc-editor.org/rfc/rfc9293) · [HTTP/3](https://www.rfc-editor.org/rfc/rfc9114) |

The shared player provides adjustable speed, seek and skip, keyboard and fullscreen controls, English and Hinglish captions and optional local voice. Native speech remains cue-based after seeking. The lock-order transfer uses the existing authenticated write, assistance and exposure behavior. Backup v5 accepts the new `os.waiting-forever@1` content identity. A reader predating the edition can reject it. Local study-path positions stay in the browser. Visual explanations and experiment results add no scores to the workspace.

## Technical verification

`node --import tsx --test tests/theory-systems.test.ts` runs six checks, including an independent per-tick scheduler across 75 configurations, five successful/faulting or retried memory states plus rejection of the unmapped retry, 11 lock transitions, 132 IPv4 interval comparisons against an independent BigInt mask, four sequence/ACK checks, the three existing DNS trace paths, five diagnostic boundaries, and answer withholding until exposure.

The fixtures check model behavior. OS scheduling, paging and lock semantics use the cited teaching references and platform documentation. Network semantics use the named RFCs. The browser does not execute live network diagnostics. Kernel scheduler timings, hardware page-walk performance, live internet failures, physical-device screen-reader behavior, narration quality across voices and learner outcomes are unmeasured.

## Release evidence and performance

- All **157 application tests** passed against disposable MongoDB in **31.84 seconds**, with zero failures, cancellations or skips. The v5 restore rehearsal includes the new protected transfer alongside existing theory and other workspace records. The API checked unauthenticated access, hint without answer exposure, duplicate submission and bookmark reset. A build scan found the protected reference text in neither browser bundle.
- The full Chrome workflow covered the 40 new routes, scheduling and paging controls, all five failure observations, speed and language changes, and server-confirmed recall feedback across browser contexts. The inspected regions passed axe in desktop light and emulated mobile dark. Content validation, lint, TypeScript, both production builds and `git diff --check` passed.
- Five Chrome 158.0.8127.109 runs used disabled cache, 2× CPU slowdown, 50 ms latency and 256 KiB/s. Median catalog-click-to-painted-diagram was **791.1 ms**. First OS path entry fetched **30,706 gzip bytes** at level 9 including shared assets. The shared OS/network route's own JS and CSS total 21,491 bytes. The catalog added 361 gzip bytes versus Batch 03.

[CPU scheduling · desktop](images/sprint-batch-04/cpu-explore-desktop.png) · [Lock ordering · desktop](images/sprint-batch-04/lock-order-desktop.png) · [Memory translation · mobile](images/sprint-batch-04/memory-mobile.png) · [Network diagnosis · mobile](images/sprint-batch-04/diagnosis-watch-mobile.png)

## Batch 05 · Spring Boot and Backend Engineering

> Complete the 30 Spring Boot objectives in the existing manifest with a coherent backend path from startup, dependency injection and request handling to persistence, security, resilience and operations. Reuse Java/OOP, PostgreSQL, Hibernate and networking lessons. Use one locally runnable order-service fixture with a pinned JDK and Spring Boot version. Prioritize guided labs for request-to-controller flow, validation and error mapping, transaction propagation and rollback, and replay-safe order creation. Run versioned unit and slice tests plus disposable database integration checks. Teach authorization boundaries and safe configuration using synthetic requests. Keep production credentials out of the fixture and use the existing protected evidence and backup contracts. Publish verified objective coverage and representative desktop/mobile evidence.
