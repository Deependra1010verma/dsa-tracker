import { useState } from "react";
import type { StudioRef } from "../../api/theory/javaPilot";
import WatchFilm from "../film/WatchFilm";
import { Scene } from "./Scene";
import { excerpt, simulate, trials } from "./model";
import { stories } from "./stories";
import "./trace.css";
import { studioRoutes } from "../../api/theory/javaPilot";
import type { Lab } from "../../api/engineering/contract";
const practice: Record<StudioRef, [Lab, string, string]> = {
  "flow.copies@1": [
    "patchwork",
    "Minimal repairs",
    "Draw the storage locations before proposing a fix. Which write affects the caller?",
  ],
  "flow.block@1": [
    "runtime",
    "JVM diagnostics",
    "A method returns but memory keeps growing. Which live owner would you inspect first?",
  ],
  "flow.calls@1": [
    "tracework",
    "Reading a service",
    "Walk a returned value through the call sites. Which line decides what reaches the response?",
  ],
  "flow.unbox@1": [
    "evolve",
    "Contract evolution",
    "Before choosing a default, distinguish a missing field, an explicit null and a real zero.",
  ],
  "flow.text@1": [
    "reviewwork",
    "Review a change",
    "How would you test a comparison with equal content from different sources?",
  ],
  "flow.publishText@1": [
    "runtime",
    "JVM diagnostics",
    "Compare transient allocation with retained snapshots. What evidence separates them?",
  ],
  "flow.causes@1": [
    "decode",
    "Exception investigation",
    "Which layer can recover, and what diagnostic would disappear if you returned an empty value?",
  ],
  "flow.cleanup@1": [
    "decode",
    "Exception investigation",
    "Where would you look for diagnostics hidden during cleanup?",
  ],
  "flow.bounds@1": [
    "tracework",
    "Reading a service",
    "Trace the value that crosses a typed service boundary. Who can write to the destination?",
  ],
  "flow.containers@1": [
    "delivery",
    "Message consistency",
    "Which event identity must survive a retry? What can an in-memory set never guarantee after restart?",
  ],
  "flow.keys@1": [
    "delivery",
    "Message consistency",
    "Which fields make a stable key for processing a redelivery?",
  ],
  "flow.ordering@1": [
    "reviewwork",
    "Review a change",
    "Which two distinct rows could your ordering rule conflate?",
  ],
  "flow.sharing@1": [
    "tracework",
    "Reading a service",
    "Which caller still has a path to mutate a returned value?",
  ],
  "flow.cursor@1": [
    "progress",
    "Concurrency and progress",
    "Why would catching a concurrent modification exception fail to synchronize two workers?",
  ],
  "flow.capture@1": [
    "runtime",
    "JVM diagnostics",
    "Can a queued callback keep an entire request reachable? Trace the captured reference.",
  ],
  "flow.collect@1": [
    "delivery",
    "Message consistency",
    "How would you distinguish a duplicate delivery from a conflicting revision?",
  ],
  "flow.init@1": [
    "canary",
    "Release triage",
    "Which observation separates a failed initialization from a missing artifact?",
  ],
  "flow.roots@1": [
    "runtime",
    "JVM diagnostics",
    "Which remaining root could explain retained jobs after cache eviction?",
  ],
  "flow.future@1": [
    "progress",
    "Concurrency and progress",
    "What happens if every worker waits for another task on the same pool?",
  ],
  "flow.cancel@1": [
    "cascade",
    "Dependency resilience",
    "How do you check a downstream outcome before retrying an interrupted call?",
  ],
  "flow.instances@1": [
    "testwork",
    "Failing test triage",
    "Which state survives creation of a fresh fixture?",
  ],
  "flow.promise@1": [
    "testwork",
    "Failing test triage",
    "What behavior must the mock preserve to avoid a false pass?",
  ],
  "flow.decorate@1": [
    "cascade",
    "Dependency resilience",
    "Are you measuring requests or attempts?",
  ],
  "flow.subtype@1": [
    "evolve",
    "Contract evolution",
    "Which valid caller would a new restriction exclude?",
  ],
  "flow.dispatch@1": [
    "tracework",
    "Reading a service",
    "Trace declared types and the runtime receiver through the call chain.",
  ],
  "flow.lifecycle@1": [
    "decode",
    "Exception investigation",
    "Who cleans up a partially acquired resource?",
  ],
  "flow.states@1": [
    "evolve",
    "Contract evolution",
    "How would you migrate historical codes without guessing?",
  ],
  "flow.variants@1": [
    "canary",
    "Release triage",
    "Which deployment order keeps an older reader safe?",
  ],
  "flow.identity@1": [
    "reviewwork",
    "Review a change",
    "Which tenant boundary must a cache key preserve?",
  ],
  "flow.ports@1": [
    "testwork",
    "Failing test triage",
    "Which adapter checks must survive a provider replacement?",
  ],
  "flow.metrics@1": [
    "integrate",
    "Git integration",
    "Which assertion proves the wrapper has preserved the original effect?",
  ],
  "flow.duplicates@1": [
    "delivery",
    "Message consistency",
    "Which system can confirm a lost response?",
  ],
  "flow.members@1": [
    "grain",
    "SQL correctness and plans",
    "Which business event would be lost if you chose a coarser key?",
  ],
  "flow.guard@1": [
    "grain",
    "SQL correctness and plans",
    "Where would you enforce a field required across multiple writers?",
  ],
  "flow.outer@1": [
    "grain",
    "SQL correctness and plans",
    "How can a filter erase an otherwise preserved customer?",
  ],
  "flow.anti@1": [
    "grain",
    "SQL correctness and plans",
    "What changes if an outer or inner key becomes nullable?",
  ],
  "flow.reporting@1": [
    "freshness",
    "Data freshness",
    "What freshness promise can the dashboard actually keep?",
  ],
  "flow.frames@1": [
    "grain",
    "SQL correctness and plans",
    "Which ties should share a balance and which should share a rank?",
  ],
  "flow.facts@1": [
    "grain",
    "SQL correctness and plans",
    "When should two copies of a name diverge by design?",
  ],
  "flow.atomic@1": [
    "checkout",
    "Request to database",
    "Where would you draw the rollback boundary for a checkout?",
  ],
  "flow.claim@1": [
    "progress",
    "Concurrency and progress",
    "Explain the meaning of zero affected rows under contention.",
  ],
  "flow.snapshotRead@1": [
    "progress",
    "Concurrency and progress",
    "What query fixed your snapshot and what could change by the next read?",
  ],
  "flow.cycle@1": [
    "progress",
    "Concurrency and progress",
    "Draw the wait graph before recommending a retry policy.",
  ],
  "flow.versions@1": [
    "progress",
    "Concurrency and progress",
    "What could prevent a dead version from becoming reusable?",
  ],
  "flow.optional@1": [
    "decode",
    "Exception investigation",
    "A fallback calls a failing service. When can it run even if a result is present?",
  ],
  "flow.streams@1": [
    "tracework",
    "Reading a service",
    "Which operation triggers the computation and what state does it read then?",
  ],
  "flow.creation@1": [
    "testwork",
    "Failing test triage",
    "Which construction paths could bypass the invariant in this test?",
  ],
  "flow.balance@1": [
    "reviewwork",
    "Review a change",
    "How would you prevent two callers from each spending the same balance?",
  ],
  "flow.nulls@1": [
    "grain",
    "SQL correctness and plans",
    "Should rows with an unknown status appear on this report? State the rule before writing a filter.",
  ],
  "flow.groups@1": [
    "grain",
    "SQL correctness and plans",
    "What is the input grain and when would one order be counted twice?",
  ],
  "flow.context@1": [
    "fetching",
    "Hibernate access",
    "What can you conclude from seeing the same object twice in a single session?",
  ],
  "flow.flush@1": [
    "fetching",
    "Hibernate access",
    "What can a second database connection observe after flush but before commit?",
  ],
  "flow.redo@1": [
    "freshness",
    "Data freshness",
    "Why can a write reach disk without becoming visible after recovery?",
  ],
  "flow.scan@1": [
    "grain",
    "SQL correctness and plans",
    "What does a buffer hit tell you about physical reads?",
  ],
  "flow.seek@1": [
    "grain",
    "SQL correctness and plans",
    "How can an index-only plan still touch heap pages?",
  ],
  "flow.interval@1": [
    "grain",
    "SQL correctness and plans",
    "How would you avoid double counting across adjacent export windows?",
  ],
  "flow.prefix@1": [
    "grain",
    "SQL correctness and plans",
    "Which key order serves a global time window and what request might it hurt?",
  ],
  "flow.loops@1": [
    "tail",
    "API performance",
    "How would you distinguish a row estimate error from extra loop executions?",
  ],
  "flow.workload@1": [
    "grain",
    "SQL correctness and plans",
    "Which measurements justify keeping a rarely used index?",
  ],
  "flow.paging@1": [
    "grain",
    "SQL correctness and plans",
    "What if the sort key changes during export?",
  ],
  "flow.restore@1": [
    "freshness",
    "Data freshness",
    "Which later writes need reconciliation?",
  ],
  "flow.standby@1": [
    "freshness",
    "Data freshness",
    "When would a replica watermark be insufficient for read-your-writes?",
  ],
  "flow.receipt@1": [
    "delivery",
    "Message consistency",
    "What survives a lost response and what needs checking again?",
  ],
  "flow.generated@1": [
    "fetching",
    "Hibernate access",
    "Does an assigned ID prove checkout succeeded?",
  ],
  "flow.detached@1": [
    "fetching",
    "Hibernate access",
    "What happens when a caller ignores the return value of merge?",
  ],
  "flow.reversal@1": [
    "fetching",
    "Hibernate access",
    "What should a service discard after a failed unit of work?",
  ],
  "flow.owning@1": [
    "fetching",
    "Hibernate access",
    "Which two assertions catch a stale graph when SQL is correct?",
  ],
  "flow.orphan@1": [
    "fetching",
    "Hibernate access",
    "Why is cascading remove dangerous for shared inventory?",
  ],
  "flow.lazy@1": [
    "fetching",
    "Hibernate access",
    "When should this endpoint return a projection instead of a graph?",
  ],
  "flow.fanout@1": [
    "fetching",
    "Hibernate access",
    "Which parent width makes a one-query solution more expensive to transfer?",
  ],
  "flow.parentPage@1": [
    "fetching",
    "Hibernate access",
    "How would you load a second collection without multiplying the first?",
  ],
  "flow.tuples@1": [
    "fetching",
    "Hibernate access",
    "Why can a tuple still expose managed state?",
  ],
  "flow.stale@1": [
    "progress",
    "Concurrency and progress",
    "When would retrying a technically valid change violate business intent?",
  ],
  "flow.chunks@1": [
    "tail",
    "API performance",
    "How would changing the JDBC batch size differ from changing the commit interval?",
  ],
  "flow.layers@1": [
    "freshness",
    "Data freshness",
    "How could you prove whether SQL executed and whether an entity was refreshed?",
  ],
  "flow.defense@1": [
    "fetching",
    "Hibernate access",
    "What evidence would you need to promise a latency improvement and a safe retry?",
  ],
  "flow.forked@1": [
    "progress",
    "Concurrency and progress",
    "Which resources still share state after a fork?",
  ],
  "flow.stacks@1": [
    "progress",
    "Concurrency and progress",
    "How does rebinding differ from mutating a captured object?",
  ],
  "flow.kernel@1": [
    "runtime",
    "JVM diagnostics",
    "What evidence separates an EOF from temporary emptiness?",
  ],
  "flow.quantum@1": [
    "tail",
    "API performance",
    "Which improves here, response or total service capacity?",
  ],
  "flow.resume@1": [
    "progress",
    "Concurrency and progress",
    "Can a timer interrupt leave the same task running?",
  ],
  "flow.spaces@1": [
    "runtime",
    "JVM diagnostics",
    "Why is an address insufficient in a cross-process log?",
  ],
  "flow.offset@1": [
    "runtime",
    "JVM diagnostics",
    "What changes on a TLB miss when a translation is resident?",
  ],
  "flow.repair@1": [
    "runtime",
    "JVM diagnostics",
    "How would you distinguish a repairable fault from a permission failure?",
  ],
  "flow.mapping@1": [
    "runtime",
    "JVM diagnostics",
    "How would you test visibility separately from durability?",
  ],
  "flow.handles@1": [
    "checkout",
    "Request to database",
    "Why can two readers unexpectedly divide a file between them?",
  ],
  "flow.pathname@1": [
    "runtime",
    "JVM diagnostics",
    "Why might a rotated log keep consuming capacity?",
  ],
  "flow.permit@1": [
    "progress",
    "Concurrency and progress",
    "Why is a two-permit semaphore insufficient for a debit check?",
  ],
  "flow.predicate@1": [
    "progress",
    "Concurrency and progress",
    "How can a genuine notification still leave no work?",
  ],
  "flow.orderLocks@1": [
    "progress",
    "Concurrency and progress",
    "Which stack evidence would distinguish a long wait from a cycle?",
  ],
  "flow.framing@1": [
    "transport",
    "Network boundaries",
    "What extra synchronization would a shared ring require?",
  ],
  "flow.ready@1": [
    "tail",
    "API performance",
    "How can readiness coexist with a later would-block result?",
  ],
  "flow.reap@1": [
    "canary",
    "Release triage",
    "Which measurement distinguishes a zombie from a stuck running worker?",
  ],
  "flow.quota@1": [
    "tail",
    "API performance",
    "Why can adding a worker worsen tail waits under a fixed quota?",
  ],
  "flow.sample@1": [
    "tail",
    "API performance",
    "Which second measurement would challenge your first diagnosis?",
  ],
  "flow.workers@1": [
    "progress",
    "Concurrency and progress",
    "How would you prevent stale installation after releasing the lock?",
  ],
  "flow.envelope@1": [
    "transport",
    "Network boundaries",
    "Why might two link captures disagree about addresses yet describe the same request?",
  ],
  "flow.origin@1": [
    "boundary",
    "REST boundaries",
    "Which change can affect server results without changing origin?",
  ],
  "flow.resolver@1": [
    "transport",
    "Network boundaries",
    "Why can an answer miss still avoid a root query?",
  ],
  "flow.negative@1": [
    "transport",
    "Network boundaries",
    "How can two clients disagree just after a release?",
  ],
  "flow.route@1": [
    "transport",
    "Network boundaries",
    "What could make a valid default route irrelevant?",
  ],
  "flow.bits@1": [
    "transport",
    "Network boundaries",
    "How do you explain the boundary without using a memorized host-count formula?",
  ],
  "flow.neighbor@1": [
    "transport",
    "Network boundaries",
    "Why can the gateway MAC accompany a remote IP destination?",
  ],
  "flow.translate@1": [
    "transport",
    "Network boundaries",
    "What did address configuration provide that translation did not?",
  ],
  "flow.deliveryMode@1": [
    "transport",
    "Network boundaries",
    "Would it be safe to drop an older delta instead of a full snapshot?",
  ],
  "flow.halfClose@1": [
    "transport",
    "Network boundaries",
    "How can a server respond after reading EOF?",
  ],
  "flow.gap@1": [
    "transport",
    "Network boundaries",
    "What distinguishes receiver backpressure from a gap in delivered bytes?",
  ],
  "flow.peer@1": [
    "transport",
    "Network boundaries",
    "How can transport succeed while a browser rejects the service?",
  ],
  "flow.session@1": [
    "boundary",
    "REST boundaries",
    "Why can a fresh connection keep a user signed in?",
  ],
  "flow.validate@1": [
    "freshness",
    "Data freshness",
    "Can a 304 response replace a missing representation body?",
  ],
  "flow.multiplex@1": [
    "transport",
    "Network boundaries",
    "Which delay can persist when independent transport streams replace one byte stream?",
  ],
  "flow.hop@1": [
    "transport",
    "Network boundaries",
    "Which correlation field would separate edge failure from an upstream response?",
  ],
  "flow.balanceLoad@1": [
    "tail",
    "API performance",
    "Why can even request counts conceal a hot backend?",
  ],
  "flow.events@1": [
    "delivery",
    "Message consistency",
    "How would you avoid applying a replayed event twice?",
  ],
  "flow.deadline@1": [
    "cascade",
    "Dependency resilience",
    "Which durable fact would resolve a lost confirmation without a second charge?",
  ],
  "flow.boundaryTrace@1": [
    "transport",
    "Network boundaries",
    "What additional observation would distinguish edge rejection from application failure?",
  ],
  "flow.springBoot@1": [
    "wiring",
    "Spring lifecycle",
    "Why can a port open before a service is ready?",
  ],
  "flow.springDi@1": [
    "wiring",
    "Spring lifecycle",
    "When does constructor injection fail before a request arrives?",
  ],
  "flow.springBeans@1": [
    "wiring",
    "Spring lifecycle",
    "Why can two requests mutate the same prototype?",
  ],
  "flow.springAutoconfig@1": [
    "wiring",
    "Spring lifecycle",
    "How would you distinguish a scan miss from conditional backoff?",
  ],
  "flow.springConfiguration@1": [
    "wiring",
    "Spring lifecycle",
    "How do you diagnose a bad limit without printing credentials?",
  ],
  "flow.springProfiles@1": [
    "wiring",
    "Spring lifecycle",
    "How would you support simultaneous profiles without ambiguous wiring?",
  ],
  "flow.springMvc@1": [
    "boundary",
    "REST boundaries",
    "How can you prove a rejected request never entered the controller?",
  ],
  "flow.springValidation@1": [
    "boundary",
    "REST boundaries",
    "Which evidence separates unreadable input from a failed constraint?",
  ],
  "flow.springErrors@1": [
    "decode",
    "Exception investigation",
    "What can a client depend on when exception classes change?",
  ],
  "flow.springService@1": [
    "ticket",
    "Developer tickets",
    "How would a second entry point reuse the same stock rule?",
  ],
  "flow.springTransactions@1": [
    "rollback",
    "Spring testing",
    "Why might a failed call leave a committed row?",
  ],
  "flow.springPropagation@1": [
    "rollback",
    "Spring testing",
    "What price does independent audit durability impose?",
  ],
  "flow.springRepositories@1": [
    "fetching",
    "Hibernate access",
    "How can a derived query be valid while deployment fails?",
  ],
  "flow.springPagination@1": [
    "report",
    "Database performance",
    "When does a unique tie breaker still repeat an item?",
  ],
  "flow.springSecurityBoundary@1": [
    "access",
    "Security review",
    "Why is a buyer role insufficient to read a specific order?",
  ],
  "flow.springSecurityFilters@1": [
    "access",
    "Security review",
    "How does chain order affect which policies actually run?",
  ],
  "flow.springCors@1": [
    "boundary",
    "REST boundaries",
    "Does a browser error prove the write never happened?",
  ],
  "flow.springCsrf@1": [
    "access",
    "Security review",
    "Why does a valid session fail to prove the user's intent?",
  ],
  "flow.springTesting@1": [
    "testwork",
    "Failing test triage",
    "What would a passing controller unit test leave untested?",
  ],
  "flow.springIntegrationTests@1": [
    "rollback",
    "Spring testing",
    "Why might a rolling-back test still leave rows?",
  ],
  "flow.springActuator@1": [
    "dock",
    "Container readiness",
    "When would restarting every instance make the incident worse?",
  ],
  "flow.springMetrics@1": [
    "signal",
    "Latency investigation",
    "How do you find a slow dependency without a series per customer?",
  ],
  "flow.springAsync@1": [
    "progress",
    "Concurrency and progress",
    "When can submitting a task look successful despite a later failure?",
  ],
  "flow.springEvents@1": [
    "delivery",
    "Message consistency",
    "Can an after-commit callback guarantee eventual delivery?",
  ],
  "flow.springCache@1": [
    "freshness",
    "Data freshness",
    "Why can eviction after commit still leave an old price?",
  ],
  "flow.springResilience@1": [
    "cascade",
    "Dependency resilience",
    "How do time and side effects jointly constrain retries?",
  ],
  "flow.springIdempotency@1": [
    "replay",
    "API reliability",
    "What happens when the original response disappears?",
  ],
  "flow.springDeployment@1": [
    "dock",
    "Container readiness",
    "How can a clean build still interrupt an in-flight request?",
  ],
  "flow.springSecurityTesting@1": [
    "access",
    "Security review",
    "How can a correct denial status conceal a missing ownership check?",
  ],
  "flow.springSpringInterview@1": [
    "checkout",
    "Request to database",
    "How would you defend a retry policy using evidence from a failed order?",
  ],
  "flow.lldRequirements@1": [
    "ticket",
    "Developer tickets",
    "What exact promise does the last seat make before payment?",
  ],
  "flow.lldResponsibilities@1": [
    "evolve",
    "Contract evolution",
    "Which module changes for a tax rule versus receipt layout?",
  ],
  "flow.lldValueObjects@1": [
    "patchwork",
    "Minimal repairs",
    "When do equal amounts collapse in a set and when must orders stay distinct?",
  ],
  "flow.lldBoundaries@1": [
    "tracework",
    "Reading a service",
    "What must an in-memory substitute promise about a stock claim?",
  ],
  "flow.lldUml@1": [
    "tracework",
    "Reading a service",
    "Which relationship survives after the gate opens?",
  ],
  "flow.lldStrategy@1": [
    "evolve",
    "Contract evolution",
    "When does a new payment method require a different contract?",
  ],
  "flow.lldFactory@1": [
    "wiring",
    "Spring lifecycle",
    "Why can correct construction still leak one customer's state to another?",
  ],
  "flow.lldAdapter@1": [
    "tracework",
    "Reading a service",
    "What must a payment adapter preserve besides a method signature?",
  ],
  "flow.lldDecorator@1": [
    "cascade",
    "Dependency resilience",
    "How does moving a metric across retry change its meaning?",
  ],
  "flow.lldObserver@1": [
    "relay",
    "Reliable messaging",
    "When should one failing observer prevent the next from running?",
  ],
  "flow.lldState@1": [
    "ticket",
    "Developer tickets",
    "How do you prevent cancellation from refunding twice?",
  ],
  "flow.lldCommands@1": [
    "replay",
    "API reliability",
    "What must undo reference after another user edits the same object?",
  ],
  "flow.lldRepository@1": [
    "grain",
    "SQL correctness and plans",
    "Why must a count and a result page share the same visibility rule?",
  ],
  "flow.lldErrors@1": [
    "decode",
    "Exception investigation",
    "How should a caller handle an unknown outcome differently from a rejection?",
  ],
  "flow.lldConcurrency@1": [
    "counter",
    "Java concurrency",
    "Which operation must be atomic across all claimants?",
  ],
  "flow.lldTesting@1": [
    "testwork",
    "Failing test triage",
    "How do you test the exact expiration boundary without sleeping?",
  ],
  "flow.lldReservation@1": [
    "ticket",
    "Developer tickets",
    "How do you prevent one car from releasing another car's space?",
  ],
  "flow.lldScheduler@1": [
    "progress",
    "Concurrency and progress",
    "How do you bound both running work and waiting work?",
  ],
  "flow.lldRefactoring@1": [
    "evolve",
    "Contract evolution",
    "Which counterexample exposes a changed rounding contract?",
  ],
  "flow.lldLldInterview@1": [
    "align",
    "Team decisions",
    "How would a second service instance change your design argument?",
  ],
  "flow.hldRequirements@1": [
    "tail",
    "API performance",
    "How would you turn a promise of fast checkout into an enforceable target?",
  ],
  "flow.hldEstimation@1": [
    "tail",
    "API performance",
    "Which assumption drives the peak fleet size?",
  ],
  "flow.hldApis@1": [
    "evolve",
    "Contract evolution",
    "When can an additive response field break a deployed client?",
  ],
  "flow.hldOwnership@1": [
    "delivery",
    "Message consistency",
    "Where should two services arbitrate the last unit?",
  ],
  "flow.hldBalancing@1": [
    "tail",
    "API performance",
    "Why do equal connection counts produce unequal load?",
  ],
  "flow.hldScaling@1": [
    "tail",
    "API performance",
    "Which tier limits a catalog sale after adding servers?",
  ],
  "flow.hldCache@1": [
    "freshness",
    "Data freshness",
    "Which inputs determine whether a cached response is safe to reuse?",
  ],
  "flow.hldInvalidation@1": [
    "freshness",
    "Data freshness",
    "When does an accurate cache become a convincing lie?",
  ],
  "flow.hldCdn@1": [
    "freshness",
    "Data freshness",
    "Why does replacing a file at the origin leave old pixels on screen?",
  ],
  "flow.hldPartitioning@1": [
    "tail",
    "API performance",
    "When does adding a shard leave the bottleneck untouched?",
  ],
  "flow.hldReplication@1": [
    "freshness",
    "Data freshness",
    "Which read can honor a just-confirmed write?",
  ],
  "flow.hldMultiRegion@1": [
    "canary",
    "Release triage",
    "What must move besides traffic during regional recovery?",
  ],
  "flow.hldQueues@1": [
    "delivery",
    "Message consistency",
    "What does a lost acknowledgement repeat?",
  ],
  "flow.hldStreaming@1": [
    "relay",
    "Reliable messaging",
    "Which crash interval replays a completed write?",
  ],
  "flow.hldOutbox@1": [
    "relay",
    "Reliable messaging",
    "Can a committed sale survive a crash without losing its event?",
  ],
  "flow.hldSagas@1": [
    "delivery",
    "Message consistency",
    "Who owns recovery after inventory commits but payment fails?",
  ],
  "flow.hldRateLimit@1": [
    "surge",
    "Service reliability",
    "How can a rate limiter admit a sudden burst and still slow a sustained flood?",
  ],
  "flow.hldOverload@1": [
    "cascade",
    "Dependency resilience",
    "Why does a retry policy make an overloaded dependency slower to recover?",
  ],
  "flow.hldReliability@1": [
    "signal",
    "Latency investigation",
    "How much of the reliability budget did one incident consume?",
  ],
  "flow.hldObservability@1": [
    "signal",
    "Latency investigation",
    "Is the slow request waiting for SQL or for a connection?",
  ],
  "flow.hldDisasterRecovery@1": [
    "rollout",
    "Release compatibility",
    "Which promise fails when a restore is fast but the data is old?",
  ],
  "flow.hldFeed@1": [
    "tail",
    "API performance",
    "Should an author with a million followers use the same fan-out path?",
  ],
  "flow.hldStorage@1": [
    "access",
    "Security review",
    "Why can a completed upload remain unavailable for download?",
  ],
  "flow.hldNotifications@1": [
    "relay",
    "Reliable messaging",
    "What can a receipt prove about email delivery?",
  ],
  "flow.hldHldInterview@1": [
    "align",
    "Team decisions",
    "How would you defend a redirect policy during an origin outage?",
  ],
  "flow.devopsGit@1": [
    "integrate",
    "Git integration",
    "How can a conflict-free merge fail before any test runs?",
  ],
  "flow.devopsBuild@1": [
    "integrate",
    "Git integration",
    "Why might identical source produce different release bytes?",
  ],
  "flow.devopsCi@1": [
    "testwork",
    "Failing test triage",
    "Which evidence must exist before the pipeline may promote?",
  ],
  "flow.devopsDeployment@1": [
    "rollout",
    "Release compatibility",
    "How can the approved revision differ from what is running?",
  ],
  "flow.devopsContainers@1": [
    "dock",
    "Container readiness",
    "Which file survives replacement of the container?",
  ],
  "flow.devopsImageSecurity@1": [
    "reviewwork",
    "Review a change",
    "Why can a small final image still contain an outdated runtime?",
  ],
  "flow.devopsNetworking@1": [
    "transport",
    "Network boundaries",
    "Why does a reachable gateway still produce a failed request?",
  ],
  "flow.devopsConfig@1": [
    "wiring",
    "Spring lifecycle",
    "Why can two copies of the same image enforce different limits?",
  ],
  "flow.devopsIam@1": [
    "access",
    "Security review",
    "Which exact operation does a workload identity permit?",
  ],
  "flow.devopsStorage@1": [
    "rollout",
    "Release compatibility",
    "Why does a file-like name fail to guarantee file-system behavior?",
  ],
  "flow.devopsCompute@1": [
    "tail",
    "API performance",
    "What does scale-to-zero cost the first burst?",
  ],
  "flow.devopsOrchestration@1": [
    "dock",
    "Container readiness",
    "Where do requests go while the controller replaces a pod?",
  ],
  "flow.devopsProbes@1": [
    "dock",
    "Container readiness",
    "Which failed check actually restarts a container?",
  ],
  "flow.devopsRelease@1": [
    "canary",
    "Release triage",
    "Can a small canary hide a large regression?",
  ],
  "flow.devopsIac@1": [
    "rollout",
    "Release compatibility",
    "When should a reviewed infrastructure plan be retired?",
  ],
  "flow.devopsObservability@1": [
    "signal",
    "Latency investigation",
    "How can every health endpoint pass during an outage?",
  ],
  "flow.devopsIncident@1": [
    "escalate",
    "Incident leadership",
    "When is a quiet alert insufficient to close an incident?",
  ],
  "flow.devopsBackup@1": [
    "rollout",
    "Release compatibility",
    "How can a backup pass its checksum but fail to restore service?",
  ],
  "flow.devopsCost@1": [
    "tail",
    "API performance",
    "Why did the bill grow after compute became cheaper?",
  ],
  "flow.devopsDevopsInterview@1": [
    "canary",
    "Release triage",
    "Can a deployment be reversed without reversing history?",
  ],
  "flow.frontendForms@1": [
    "client",
    "Frontend engineering",
    "Which path submits the loan when the borrower never uses a pointer?",
  ],
  "flow.frontendResponsive@1": [
    "client",
    "Frontend engineering",
    "Why does a form overflow even after both columns use fractions?",
  ],
  "flow.frontendFocus@1": [
    "client",
    "Frontend engineering",
    "Where does focus go when the dialog opens and closes?",
  ],
  "flow.frontendClosures@1": [
    "patchwork",
    "Minimal repairs",
    "Which value does a callback see when it finally runs?",
  ],
  "flow.frontendEventLoop@1": [
    "tail",
    "API performance",
    "Why can a zero-delay timer run after a long chain of callbacks?",
  ],
  "flow.frontendPromises@1": [
    "testwork",
    "Failing test triage",
    "Can a rejected combined request prove that its sibling stopped?",
  ],
  "flow.frontendNarrowing@1": [
    "tracework",
    "Reading a service",
    "Where does TypeScript learn that a network value is a number?",
  ],
  "flow.frontendUnions@1": [
    "tracework",
    "Reading a service",
    "How do result types prevent a receipt from appearing on a failed save?",
  ],
  "flow.frontendRendering@1": [
    "tail",
    "API performance",
    "Why does a geometry read make an innocent update expensive?",
  ],
  "flow.frontendHttpCache@1": [
    "freshness",
    "Data freshness",
    "Why can an HTTP response reuse bytes after making a request?",
  ],
  "flow.frontendStorage@1": [
    "client",
    "Frontend engineering",
    "Which draft survives a reload, and which may appear in another tab?",
  ],
  "flow.frontendState@1": [
    "client",
    "Frontend engineering",
    "Why does clicking Add Two count only once?",
  ],
  "flow.frontendEffects@1": [
    "runtime",
    "JVM diagnostics",
    "When does a room subscription stop listening to the old room?",
  ],
  "flow.frontendKeys@1": [
    "client",
    "Frontend engineering",
    "Why does a note move to another item when a row is inserted?",
  ],
  "flow.frontendArchitecture@1": [
    "client",
    "Frontend engineering",
    "Which source owns the filter after Back navigation?",
  ],
  "flow.frontendRaces@1": [
    "client",
    "Frontend engineering",
    "Which response may update the screen after a newer query starts?",
  ],
  "flow.frontendNextRendering@1": [
    "client",
    "Frontend engineering",
    "When is rendered HTML visible before an interactive control works?",
  ],
  "flow.frontendNextCache@1": [
    "freshness",
    "Data freshness",
    "Why does a rerender still show the old catalog?",
  ],
  "flow.frontendNextRouting@1": [
    "client",
    "Frontend engineering",
    "Which parts of the app can survive a link transition?",
  ],
  "flow.frontendPerformance@1": [
    "tail",
    "API performance",
    "Why can a search feel frozen when its HTTP response is fast?",
  ],
  "flow.frontendSecurity@1": [
    "access",
    "Security review",
    "How can a client display user text safely without trusting it?",
  ],
  "flow.frontendTesting@1": [
    "testwork",
    "Failing test triage",
    "Which test would catch success shown before the server confirms a save?",
  ],
  "flow.frontendApiRecovery@1": [
    "client",
    "Frontend engineering",
    "What should the retry preserve after an uncertain save?",
  ],
  "flow.frontendDebugging@1": [
    "client",
    "Frontend engineering",
    "What observation distinguishes a stale reply from a lost update?",
  ],
};
const designLens: Partial<Record<StudioRef, string>> = {
  "flow.lldResponsibilities@1":
    "Single responsibility · Change receipt layout without touching tax arithmetic. Which test should stay green?",
  "flow.lldStrategy@1":
    "Open/closed · Add a second instant payment policy without changing checkout. Would a delayed settlement still fit that extension point?",
  "flow.lldBoundaries@1":
    "Dependency inversion · Let checkout own the stock contract. Sketch an adapter swap that leaves the decision unchanged.",
  "flow.lldRepository@1":
    "Interface segregation · Give a listing client only a scoped read operation. Would this caller ever need delete or save?",
  "flow.lldFactory@1":
    "Liskov substitution · Replace a fresh-session factory with a caching one. Which identity or isolation promises would a client lose?",
};
export function TraceLab({
  edition,
  open,
}: {
  edition: StudioRef;
  open: () => void;
}) {
  const [choice, set] = useState([0, 0, 0]),
    [show, reveal] = useState(false);
  const architecture = /^(hld|devops|frontend):/.test(studioRoutes[edition][1]);
  const [baseline, pin] = useState<number[]>();
  const bridge = practice[edition];
  const { ask, controls, boundary } = trials[edition];
  return (
    <>
      <WatchFilm
        key={edition}
        title={ask}
        subject=""
        embedded
        hideHeading
        showCode
        resumeKey={edition}
        chapters={stories[edition]}
        visual={(i, progress, still) => (
          <Scene {...{ edition, i, progress, still }} />
        )}
      />
      <section className="trace-trial" aria-label="Experiment">
        <h2>{ask}</h2>
        <p>{boundary}</p>
        <div className={architecture ? "architecture-inputs" : undefined}>
          {controls.map(([name, ...values], i) => (
            <fieldset key={name}>
              <legend>{name}</legend>
              {values.map((s, k) => (
                <button
                  type="button"
                  key={s}
                  aria-pressed={choice[i] === k}
                  onClick={() => {
                    set(choice.map((v, j) => (i === j ? k : v)));
                    reveal(false);
                  }}
                >
                  {s}
                </button>
              ))}
            </fieldset>
          ))}
        </div>
        <pre className="film-code">
          <code>{excerpt(edition, choice)}</code>
        </pre>
        <p>
          Predict the result aloud. Change one input and explain the difference.
          This guided experiment resets on exit.
        </p>
        <button
          type="button"
          className="primary-btn"
          onClick={() => reveal(!show)}
          aria-expanded={show}
        >
          {show ? "Hide trace" : "Trace my choices"}
        </button>
        <div aria-live="polite">
          {show && (
            <ol>
              {simulate(edition, choice).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          )}
        </div>
        {architecture && show && (
          <button type="button" onClick={() => pin(choice)}>
            Pin this run
          </button>
        )}
        {baseline && (
          <aside className="architecture-pin" aria-label="Pinned experiment">
            <strong>Compare with the pinned run</strong>
            <p>{excerpt(edition, baseline)}</p>
            <p>{simulate(edition, baseline).join(" → ")}</p>
            <button type="button" onClick={() => pin(undefined)}>
              Clear comparison
            </button>
          </aside>
        )}
        <button type="button" onClick={open}>
          Open independent check
        </button>

        <aside aria-label="Apply the idea">
          <h3>Explain it in an interview</h3>
          <p>{bridge[2]}</p>
          {designLens[edition] && <p>{designLens[edition]}</p>}
          <p>
            <a href={"#engineering/" + bridge[0]}>{bridge[1]}</a> ·{" "}
            <a href="#career/assessments">Build an assessment</a> ·{" "}
            <a href={"#knowledge/" + studioRoutes[edition][1]}>Knowledge map</a>{" "}
            · <a href="#tutor">Study tutor</a>
            {/^(spring|lld|hld|devops|frontend):/.test(
              studioRoutes[edition][1],
            ) && (
              <>
                {" · "}
                <a href="#career/projects">Apply in Project Studio</a>
                {" · "}
                <a href="#career/interviews">Interview Lab</a>
              </>
            )}
          </p>
        </aside>
      </section>
    </>
  );
}
