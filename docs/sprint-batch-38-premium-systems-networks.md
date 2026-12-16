# Batch 38 · Operating Systems and Computer Networks

16 December 2026 · [Roadmap](careeros-remaining-completion-roadmap.md) · [Prior standard](sprint-batch-37-premium-database-hibernate.md)

Started on master 40fed9b matching local origin/master, clean index, 47 tracked modifications (+11,531/−338) and 49 untracked. Preserve the 80 existing editions, systems experiments and Journey. Interview 25C held. All new interactive traces are simulations. Author checks run outside the application.

## Objective checkpoints


### 20A.1 · Execution and memory

| Objective | Seconds · choices | Experiment | Evidence or limit |
| --- | --- | --- | --- |
| [os:processes](http://localhost:5173/#theory/os/os:processes/trace) | 66 · 4 | What does the parent see after waiting? | Inherited file position checked in child, private memory modeled |
| [os:threads](http://localhost:5173/#theory/os/os:threads/trace) | 61 · 4 | What count does B observe after A finishes? | Worker mutation and join |
| [os:syscalls](http://localhost:5173/#theory/os/os:syscalls/trace) | 68 · 4 | How does an empty pipe respond? | Pipe short read, EAGAIN and EOF |
| [os:scheduling](http://localhost:5173/#theory/os/os:scheduling/trace) | 67 · 4 | How long until B first runs? | Single-core timeline without switch cost |
| [os:context](http://localhost:5173/#theory/os/os:context/trace) | 70 · 4 | How many changes of running thread occur? | Task and mode transitions modeled |
| [os:vm](http://localhost:5173/#theory/os/os:vm/trace) | 66 · 4 | Can B change the byte A sees? | Private and shared mappings checked, frame IDs modeled |
| [os:paging](http://localhost:5173/#theory/os/os:paging/trace) | 63 · 6 | Where does this request land? | Arithmetic translation model |

### 20A.2 · Storage and synchronization

| Objective | Seconds · choices | Experiment | Evidence or limit |
| --- | --- | --- | --- |
| [os:faults](http://localhost:5173/#theory/os/os:faults/trace) | 63 · 4 | What supplies the missing page? | Fault classification model |
| [os:memory-mapping](http://localhost:5173/#theory/os/os:memory-mapping/trace) | 62 · 4 | Which byte changes in the file view? | File-backed private and shared writes |
| [os:files](http://localhost:5173/#theory/os/os:files/trace) | 59 · 4 | Where does the original descriptor read? | dup versus independent open |
| [os:filesystem](http://localhost:5173/#theory/os/os:filesystem/trace) | 64 · 4 | Which content reaches the reader? | Live descriptor after unlink and replacement |
| [os:sync](http://localhost:5173/#theory/os/os:sync/trace) | 63 · 4 | Can the next upload enter? | Bounded semaphore and failed work |
| [os:conditions](http://localhost:5173/#theory/os/os:conditions/trace) | 67 · 4 | What happens to the second consumer? | Condition wait with synchronized predicate |
| [os:deadlock](http://localhost:5173/#theory/os/os:deadlock/trace) | 66 · 4 | Is a circular wait forced here? | Wait graph model, no hung workers |

### 20A.3 · Processes in a service

| Objective | Seconds · choices | Experiment | Evidence or limit |
| --- | --- | --- | --- |
| [os:ipc](http://localhost:5173/#theory/os/os:ipc/trace) | 66 · 4 | When can a frame be emitted? | Stream fragments and retained header |
| [os:io](http://localhost:5173/#theory/os/os:io/trace) | 71 · 4 | What does B read after readiness? | Two readiness observations on a socket pair |
| [os:signals](http://localhost:5173/#theory/os/os:signals/trace) | 66 · 4 | What remains after a shutdown request? | Child wait and exit status. Cooperative shutdown modeled |
| [os:containers](http://localhost:5173/#theory/os/os:containers/trace) | 72 · 4 | When can this CPU budget run out? | Quota arithmetic only |
| [os:observability](http://localhost:5173/#theory/os/os:observability/trace) | 66 · 4 | What can the host average conceal? | Normalized utilization model |
| [os:os-interview](http://localhost:5173/#theory/os/os:os-interview/trace) | 68 · 4 | What changes when the remote wait leaves the lock? | Serialized critical-section schedule |

### 20B.1 · Addressing and paths

| Objective | Seconds · choices | Experiment | Evidence or limit |
| --- | --- | --- | --- |
| [net:layers](http://localhost:5173/#theory/net/net:layers/trace) | 74 · 4 | What does the final Ethernet frame name? | Ethernet and TTL model |
| [net:url](http://localhost:5173/#theory/net/net:url/trace) | 66 · 4 | Does this destination share the original origin? | URL parser and effective port comparison |
| [net:dns](http://localhost:5173/#theory/net/net:dns/trace) | 67 · 4 | How many upstream questions does the resolver send? | Referral and cache model |
| [net:dns-cache](http://localhost:5173/#theory/net/net:dns-cache/trace) | 72 · 4 | Will the new A lookup reach the authority? | Synthetic negative cache timeline |
| [net:ip](http://localhost:5173/#theory/net/net:ip/trace) | 65 · 6 | Which next hop wins? | Longest-prefix calculation via ipaddress |
| [net:cidr](http://localhost:5173/#theory/net/net:cidr/trace) | 67 · 6 | Does the candidate belong with .77? | IPv4 network membership and point-to-point hosts |
| [net:lan](http://localhost:5173/#theory/net/net:lan/trace) | 67 · 4 | Who receives the first frame? | Local neighbor model |

### 20B.2 · Transport and web requests

| Objective | Seconds · choices | Experiment | Evidence or limit |
| --- | --- | --- | --- |
| [net:nat](http://localhost:5173/#theory/net/net:nat/trace) | 69 · 4 | Which laptop receives the reply? | Synthetic mapping lifetime |
| [net:transport](http://localhost:5173/#theory/net/net:transport/trace) | 70 · 4 | What can one receive call return here? | Local UDP datagrams and TCP byte reads |
| [net:tcp](http://localhost:5173/#theory/net/net:tcp/trace) | 72 · 4 | Which cumulative ACK follows the client data? | Loopback half-close and existing sequence arithmetic |
| [net:tcp-loss](http://localhost:5173/#theory/net/net:tcp-loss/trace) | 69 · 4 | How far can acknowledgement and new sending advance? | Gap, buffering and simplified window model |
| [net:tls](http://localhost:5173/#theory/net/net:tls/trace) | 70 · 4 | Do the certificate checks pass? | Temporary certificate with matching and conflicting names |
| [net:http](http://localhost:5173/#theory/net/net:http/trace) | 68 · 6 | Does this request reach the signed-in account? | Cookie decisions across separate local connections |
| [net:http-cache](http://localhost:5173/#theory/net/net:http-cache/trace) | 70 · 6 | Which response supplies the body? | Conditional GET with language variants |

### 20B.3 · Delivery and diagnosis

| Objective | Seconds · choices | Experiment | Evidence or limit |
| --- | --- | --- | --- |
| [net:http-versions](http://localhost:5173/#theory/net/net:http-versions/trace) | 76 · 4 | Must B wait for this missing transport data? | Independent ordering model without live QUIC |
| [net:proxies](http://localhost:5173/#theory/net/net:proxies/trace) | 73 · 6 | Where did this request's 503 originate? | Correlated proxy observations, including insufficient evidence |
| [net:load-balancing](http://localhost:5173/#theory/net/net:load-balancing/trace) | 71 · 4 | How are ten new requests assigned? | Request versus connection assignment model |
| [net:websocket](http://localhost:5173/#theory/net/net:websocket/trace) | 70 · 4 | Can this ordered event feed resume safely? | Retention and replay policy model |
| [net:timeouts](http://localhost:5173/#theory/net/net:timeouts/trace) | 70 · 4 | Is another attempt eligible? | End-to-end budget and ambiguity model |
| [net:net-interview](http://localhost:5173/#theory/net/net:net-interview/trace) | 73 · 6 | Where is the earliest supported failure? | Synthetic navigation traces, including unknown stage |

## Implementation and verification

- **40/40 implemented** · OS has 82 input combinations and 1,314 scripted seconds. Networks has 92 and 1,399. The ledger reports default cue time and combinations per lesson. Actual voice duration varies. Each lesson has five visual steps with English and Hinglish captions, synchronized examples, an adjustable trace, an interview question and distinct initial and seven-day cases. The existing four systems labs remain available. Short subject links now retain the concept when resuming a trace or assessment.
- **Evidence** · Practice stays separate from the protected first prediction, mechanism, confidence and help history. Free explanations remain ungraded. The same concept feeds Knowledge Engine, Tutor and Revision. The desk links to Company Assessment Lab and relevant Engineering Lab practice. All 116 trace links matched their engineering routes.
- **Author checks** · Both Python 3 fixtures passed. [Systems](verification/batch-38-systems.py) exercised child file offsets, threads, pipes, mapped writes, file replacement, synchronization and socket readiness. [Networks](verification/batch-38-network.py) checked parsed URLs and prefixes, loopback TCP and UDP, ephemeral TLS hostname acceptance and rejection, and HTTP session and validator responses. These checks do not measure real scheduler policies, packet loss, external DNS, QUIC or production infrastructure.
- **Regression** · `npm test` passed 645/645 with zero skipped, including 602 baseline tests, 40 edition tests and three systems checks. Every simulation combination had an expected result. Tests exercised both protected stages, answer combinations, help, early return, replay and evidence attribution. After shortening chapter labels, 127/127 focused tests passed, including checks for five distinct compact labels per lesson.
- **Browser** · `tests/java-pilot-browser.mjs` groups os1–3 and net1–3 passed 120/120 Chrome journeys at 1366, 390 and 820 px with 120 local captures. Checked keyboard, fullscreen, captions, pause, chapter recovery, failed-save retry, protected review and changed return using a shifted clock. Both first-cue speech starts matched in all workflows (240 events, Isha Premium). Scoped axe found no violations. The phone used dark mode and reduced motion. Four adjusted diagrams passed 12 additional journeys. `tests/theory-workspace-browser.mjs --systems-only` passed all 40 routes, shorthand reload, previous labs, transfer resume and desktop/mobile axe, including a rerun after label edits.
- **Recovery** · Protocol 23. `LEGACY_BROWSER=1 node tests/legacy-launcher.mjs` passed two launches and shutdowns, stale-version protection, login, historical navigation and draft recovery after a compiler failure and restart. Disposable v5 recovery covered all 116 trace IDs, both existing theory markers, repeated apply adding zero and forced late rollback. Tested 3,799,999, 3,800,000 and 8,000,000 bytes under their respective limits. With two 1,600-character three-byte explanations per trace, JSON arrays measured 404,240 bytes for the 40 additions and 1,172,264 for all 116. Other history and backup framing consume additional capacity.
- **Build** · Lint, both TypeScript projects, content checks for 215 routes, API compilation, web and theory builds passed. The Batch 13 artifact scan withheld all 240 private cases from both builds and rejected the positive control.
- **Corrections** · Fixed a typographic subtraction operator in the retry example, managed socket-pair endpoints individually in the fixture and moved the diagram selection after its route import. A phone review caught incomplete chapter phrases. All affected checks passed without relaxing assertions.

## Owner review

Run `npm run dev:workspace` and use the objective links above. Try Processes and TCP loss first. Predict the next byte before moving the controls, explain the observation, then return after seven days under the [evaluation protocol](theory-evaluation.md). Human narration quality, physical-device and screen-reader use, actual delayed performance and 19A acceptance remain open. The historical Batch 15 mobile Tutor timeout remains unresolved.

The [matrix](careeros-original-requirements-matrix.md) retains 59 IDs, with 24 implemented, 28 partial including TH-03, five externally blocked, EXT-03 missing and EXT-05 excluded. The 38 owner checks overlap. There are now 120 visual editions across 215 objectives. Keep Interview 25C held.

Final local snapshot on master 40fed9b with a clean index, 50 modified tracked files (+16,311/−346) and 53 untracked including prior work. All starting paths retained. `git diff --check` passed. Only synthetic memory and disposable loopback storage were used. The test replica shut down cleanly. Atlas and independent recovery artifacts were untouched. No commit, push or deployment.
