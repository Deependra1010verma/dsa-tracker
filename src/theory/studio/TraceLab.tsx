import { useState } from "react";
import type { StudioRef } from "../../api/theory/javaPilot";
import WatchFilm from "../film/WatchFilm";
import { Scene } from "./Scene";
import { excerpt, simulate, trials } from "./model";
import { stories } from "./stories";
import "./trace.css";
import { studioRoutes } from "../../api/theory/javaPilot";
import type { Investigation } from "../../api/engineering/contract";
const practice: Record<StudioRef, [Investigation, string, string]> = {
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
        <button type="button" onClick={open}>
          Open independent check
        </button>

        <aside aria-label="Apply the idea">
          <h3>Explain it in an interview</h3>
          <p>{bridge[2]}</p>
          <p>
            <a href={"#engineering/" + bridge[0]}>{bridge[1]}</a> ·{" "}
            <a href="#career/assessments">Build an assessment</a> ·{" "}
            <a href={"#knowledge/" + studioRoutes[edition][1]}>Knowledge map</a>{" "}
            · <a href="#tutor">Study tutor</a>
          </p>
        </aside>
      </section>
    </>
  );
}
