# Systems coverage · 49N.6

Cells show questions / distinct canonical families. The original 20 objectives per subject retain their IDs. The sequence teaches common foundations before dependent topics. No objectives were added. A written task and its changed incident share a family. Initial, fresh and delayed assessments share another. Family counts across columns overlap.

| Subject | Before | After | interview | prediction | coding | application | engineering | debugging | assessment | revision |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| os | 66/46 | 166/66 | 21/21 | 10/10 | 6/6 | 5/5 | 2/2 | 20/20 | 80/20 | 22/22 |
| net | 81/58 | 181/78 | 21/21 | 15/15 | 1/1 | 9/9 | 7/5 | 20/20 | 80/20 | 28/27 |

Each objective has a written problem, a diagnostic variant, an interview prompt and a protected sequence for the initial check, repair, fresh reassessment, delayed assessment and retention. Numerical indicates a worked count or calculation. Implementation includes pseudocode and design tasks. Written work is ungraded.

| Objective | Written problem | Simulation model |
| --- | --- | --- |
| os:processes | Budget two JVM workers · numerical | — |
| os:syscalls | Trace a blocking read | — |
| os:threads | Bound native stacks · numerical | sync |
| os:scheduling | Calculate a preemptive schedule · numerical | scheduling |
| os:context | Measure dispatch cost · numerical | scheduling |
| os:files | Track descriptor lifetime · implementation | — |
| os:filesystem | Authorize a log reader | — |
| os:io | Budget durable writes · numerical · implementation | — |
| os:ipc | Frame a stream · implementation | — |
| os:signals | Drain a Linux worker · implementation | — |
| os:vm | Distinguish fragmentation · numerical | — |
| os:paging | Translate a virtual address · numerical | paging |
| os:faults | Count page replacements · numerical | faults |
| os:memory-mapping | Measure a mapped scan · numerical | — |
| os:sync | Protect a receipt counter · implementation | sync |
| os:conditions | Build a bounded handoff · implementation | — |
| os:deadlock | Separate progress failures | deadlock |
| os:containers | Compute a CPU quota · numerical | — |
| os:observability | Find a hot loop · numerical | — |
| os:os-interview | Diagnose a stalled executor | net-interview |
| net:layers | Account for packet overhead · numerical | — |
| net:url | Predict a browser origin | — |
| net:ip | Select the next hop | — |
| net:cidr | Split a service subnet · numerical | — |
| net:lan | Separate frame and packet addresses | — |
| net:nat | Trace a translated flow | — |
| net:dns | Resolve a cold service name · numerical | dns |
| net:dns-cache | Calculate negative cache expiry · numerical | dns |
| net:transport | Choose a transport for telemetry | — |
| net:tcp | Account for sequence space · numerical | tcp |
| net:tcp-loss | Calculate the flight limit · numerical | tcp |
| net:http | Design a session boundary · implementation | net-interview |
| net:tls | Explain a secure connection | — |
| net:http-cache | Revalidate a private receipt · numerical | — |
| net:http-versions | Compare multiplexed streams | — |
| net:proxies | Locate an invalid upstream response | — |
| net:load-balancing | Drain a backend safely · numerical | net-interview |
| net:websocket | Budget live updates · numerical | — |
| net:timeouts | Budget an upstream deadline · numerical | net-interview |
| net:net-interview | Trace a receipt end to end · numerical | net-interview |

8 deterministic models with 39 scenario or policy choices. The [model tests](../tests/systems-practice.test.ts) replay every frame and check worked examples. The [loopback fixture](../tests/systems-loopback.mjs) exercises real local HTTP, one-socket queuing, refusal and 502/503/504 responses with injected lookup failure. The remaining failure evidence is synthetic or linked from [backend verification](learning-requirements.md#49h4-verification). The synthetic receipt trace includes TLS identity rejection, a stale HTTP variant and a 504 before a later commit. OS pressure, DNS failures, packet loss, TLS and QUIC remain modeled. The seven-day check uses simulated time during verification.
