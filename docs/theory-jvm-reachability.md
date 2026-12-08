# Why is this object still reachable?

A diagnostics screen keeps the most recent export. The developer clears a local variable and the request finishes. Where is the export buffer still reachable from? The learner can run the same request with the service registry enabled or disabled, step backward, switch root sets at the same instruction, and inspect the path to either heap object.

Open `/#theory/jvm` in the signed-in workspace for bookmarks and evidence. Open `/?episode=jvm` on the standalone Theory Studio origin for the silent walkthrough and local voice controls. Its predictions stay within that visit. The catalog and episode ending both link to authenticated recall. [Desktop](images/phase-4g/service-retains-desktop.png) · [Mobile](images/phase-4g/unreachable-cycle-mobile.png)

## Storyboard and narration

The eight frame IDs belong to `java.retained-export@1`. Each spoken cue uses edition `java.retained-export@1/narration@1`, scenario and frame. English doubles as the silent caption. For Hinglish the transcript uses Roman Hindi and preserves the Java names. The existing local voice controller follows explicit playback, stops on a scene change and supports on-device voice selection. Neither language requires packaged audio or a runtime service. These are authored scripts without independent bilingual listening evaluation.

| Frame | Java action | English cue | Hinglish cue |
| --- | --- | --- | --- |
| empty | `void export() {` | An export service keeps its most recent job for a diagnostics screen. Follow one request and find who still owns its buffer after the method returns. | Export service diagnostics ke liye sabse recent job rakhti hai. Method return hone ke baad buffer tak kaunsa raasta bachega? |
| allocate | `Job request = new Job();` | The running method has a frame. Its live local reference leads to one heap object, J1. The label J1 identifies the same job throughout this trace. | Chalte method ke frame mein request ek live reference hai. Woh heap ke job J1 tak jaata hai. Har scene mein J1 wahi object hai. |
| alias | `Job alias = request;` | Assignment copies the reference value. Follow either local to J1. Mutating that job through one name would be visible through the other. | Assignment reference ki value copy karta hai. Dono naam J1 tak jaate hain. Ek naam se object badloge toh doosre se bhi badlaav dikhega. |
| link | `request.buffer = new Buffer();`<br>`request.buffer.owner = request;` | J1 owns buffer B1. The buffer remembers its owner. Traversal visits each identity once, even when an arrow leads back to a visited job. | J1 ka buffer B1 hai aur B1 apne owner J1 ko yaad rakhta hai. Raasta ghoom kar laut sakta hai. Har object ko ek baar dekhna kaafi hai. |
| publish | `Registry.latest = request;` | The service keeps its registry class live. The static latest field supplies a path from outside the request frame. A diagnostic convenience has changed the job’s lifetime. | Service ki registry class live hai. Uski static latest field se frame ke baahar bhi job tak raasta ban gaya. |
| publish (request only) | `// No registry assignment` | Only the two live locals lead into this component. Compare the same heap with the registry enabled. | Abhi sirf do live locals se heap tak raasta hai. Registry waala case chala kar farq dekho. |
| release | `request = null;`<br>`inspect(alias);` | Clearing request removes one arrow. The frame still uses alias. Before returning, predict what the next step does to the buffer. | Request ko null karne se ek arrow hata. Frame ab bhi alias use kar raha hai. Return karne se pehle socho ki buffer ke saath kya hoga. |
| return | `} // return from export()` | The live frame path has ended. Inspect B1 and trace the remaining service path. An obsolete job can stay reachable for as long as its owner keeps it. | Frame ka raasta khatam hua. B1 ko dekho aur service ka bacha hua raasta trace karo. Kaam khatam hone par bhi owner job ko rok sakta hai. |
| return (request only) | `} // return from export()` | Both local paths have ended. J1 and B1 form an isolated cycle. Arrows inside the cycle cannot supply an external root. | Dono local raaste khatam ho gaye. J1 aur B1 ke beech cycle hai, par baahar ke root se raasta nahi hai. |
| evict | `Registry.latest = null;` | The job and buffer still point to each other. Neither is reachable from a root in this model. Their storage is eligible for reclamation. The diagram makes no prediction about when memory will be reclaimed. | Job aur buffer ek doosre ko point karte hain. Kisi root se dono tak raasta nahi hai. Memory reclaim ho sakti hai. Kab hogi, yeh diagram nahi batata. |
| evict (request only) | `// Registry.latest was already null` | The job and buffer still point to each other. Neither is reachable from a root in this model. Their storage is eligible for reclamation. The diagram makes no prediction about when memory will be reclaimed. | Job aur buffer ek doosre ko point karte hain. Kisi root se dono tak raasta nahi hai. Memory reclaim ho sakti hai. Kab hogi, yeh diagram nahi batata. |

## Interpreting the diagram

- J1 and B1 are stable identities. Copying a reference leaves both locals pointing to J1. A thread's stack contains invocation frames. Locals can hold references, and instances and arrays belong to the conceptual JVM heap. Physical placement and optimizations are implementation decisions. [JLS §4.3.1](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.3.1) · [JVMS §§2.5–2.7](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.5)
- The model includes live locals, a live class’s static field and ordinary strong object fields. A root selector restricts which path is highlighted. Reachability status always uses the complete modeled root set. Internal cycle edges continue to exist after disconnection. Real heaps can have additional roots and other reference strengths. [Java 21 reachability definitions](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/package-summary.html#reachability)
- Reclaiming the unreachable pair is possible at the final step. Its continued appearance lets the learner inspect the disconnected graph. No stage simulates an actual collector or promises a collection time. The size of the retained component and its owner's lifetime determine whether it matters in a real service. [Java 21 System.gc](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/System.html#gc())

## Executable evidence

The TypeScript graph derives edges from a scene and ownership case. Breadth-first traversal starts from the selected roots and visits each identity once. The independent Java 21 fixture assigns real object fields and walks them with an identity set. Its own instrumentation handles are excluded from the modeled roots. It requires no garbage collector invocation or timing oracle.

| Strongly reachable episode objects | Empty | Allocate | Alias | Link | Registry | Clear local | Return | Evict |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Request + service registry | 0 | 1 | 1 | 2 | 2 | 2 | 2 | 0 |
| Request only | 0 | 1 | 1 | 2 | 2 | 2 | 0 | 0 |

Run `java --source 21 tests/fixtures/theory/RetainedExport.java` with JDK 21. Corretto 21.0.13.1 compiled and executed both eight-step paths. TypeScript also checks reachability from each individual root at the alias and return boundaries and exact reconstruction in reverse. [Java fixture](../tests/fixtures/theory/RetainedExport.java) · [Model and recommendation tests](../tests/theory-heap.test.ts)

## Recall and transfer

The authenticated edition `retained-export.recall@1` uses the 4F bounded first-attempt contract. Four short answers test identity count, the retaining field, cycle eligibility and uncertainty about reclamation. Help and supplied choices are recorded before release. An English explanation and optional seven-item self-review cover the retaining path, aliasing, cycles, timing and the proposed ownership fix.

In a separate case a scheduler keeps a cancelled callback, which captures a batch with cyclic page references. Its metrics field points to unrelated counters. The learner identifies which field to unlink and decides whether a detached cycle alone can keep the pages reachable. The diagnostic explanation remains ungraded. The two short responses have a fixed server key. Reference release follows confirmed submission or explicit review. Subsequent replays leave the original evidence intact. The older written JVM lesson discusses queues and listeners as general retention examples. This concrete cancellation graph is new in Theory Studio. Independence means absence of recorded in-task assistance, rather than evidence about material consulted elsewhere.

All three activities share authenticated drafts, optimistic writes, replay protection and v5 backup with 4F. The graph does not create a delayed JVM schedule. Misses identify a specific fixed response. Opened references, bookmarks and learner self-ratings cannot establish technical mastery. [Recommendation rules](theory-recommendations.md) · [Recovery](theory-progress-recovery.md)
