import { ParkingDiagrams } from "./ParkingDiagrams";
import { useState, type ReactNode } from "react";
import { PredictionReveal } from "../../components/PredictionReveal";
import { StoryDiagram } from "../film/StoryDiagram";
import type { DesignLab } from "./content";
import {
  bays, changeCache, claimCode, coldCache, deliveryScenarios, deliveryTrace, estimateLinks,
  parkingAction, parkingTrace, paymentCode, paymentMethods, paymentOutcome, resolveLink,
  routeTraffic, takeToken, type CacheAction, type Delivery, type Dispatch, type Fit, type PaymentMethod, type Price,
} from "./models";

function Choice<T extends string>({ label, options, value, set }: {
  label: string; options: readonly (readonly [T, string])[]; value: T; set: (value: T) => void;
}) {
  return <label className="design-input">{label}
    <select aria-label={label} value={value} onChange={(event) => set(event.target.value as T)}>
      {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select>
  </label>;
}

function Range({ label, value, set, min = 0, max, step, unit }: {
  label: string; value: number; set: (n: number) => void; min?: number; max: number; step?: number; unit?: string;
}) {
  return <label className="design-input">{label}
    <input aria-label={label} aria-valuetext={value + (unit ?? "")} type="range" min={min} max={max} step={step}
      value={value} onChange={(event) => set(Number(event.target.value))} />
    <output aria-hidden="true">{value.toLocaleString()}{unit}</output>
  </label>;
}

function Stats({ values }: { values: readonly (readonly [string, ReactNode])[] }) {
  return <dl className="design-stats">{values.map(([label, value]) =>
    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

function Code({ children }: { children: string }) {
  return <pre className="film-code"><code>{children}</code></pre>;
}

function Payments() {
  const [dispatch, setDispatch] = useState<Dispatch>("registry");
  const [method, setMethod] = useState<PaymentMethod>("voucher");
  const [vouchers, setVouchers] = useState(false);
  const [approve, setApprove] = useState(true);
  const outcome = paymentOutcome(dispatch, method, vouchers, approve);
  return <>
    <h2>Wire the payment boundary</h2>
    <div className="design-controls">
      <Choice label="Dispatch design" value={dispatch} set={setDispatch}
        options={[["switch", "Conditional dispatch"], ["registry", "Injected strategy registry"]]} />
      <Choice label="Payment method" value={method} set={setMethod}
        options={paymentMethods.map((item) => [item, item[0].toUpperCase() + item.slice(1)] as const)} />
      <label><input type="checkbox" checked={vouchers} onChange={(e) => setVouchers(e.target.checked)} /> Register a fake voucher adapter</label>
      <label><input type="checkbox" checked={approve} onChange={(e) => setApprove(e.target.checked)} /> Inject an approving fake</label>
    </div>
    <StoryDiagram diagram={{
      labels: ["Checkout", dispatch === "switch" ? "Method switch" : "Registry.get(method)", "Gateway interface", "Fake adapter"],
      links: [[0,1],[2,3]], active: dispatch === "switch" ? 1 : 2, result: "Selection and execution have separate responsibilities",
    }} />
    <Code>{paymentCode[dispatch]}</Code>
    <PredictionReveal key={[dispatch, method, vouchers, approve].join("-")} legend="Predict a 5-credit charge"
      choices={["Approved", "Declined", "Unsupported method"]} answer={outcome.status} revealLabel="Run fake payment" headingLevel={3}>
      <Stats values={[["Selected adapter", outcome.calls ? method : "None"], ["Fake calls", outcome.calls]]} />
      <p>{outcome.calls ? "The selected fake returns the injected outcome. Checkout keeps the same contract for card, wallet and voucher."
        : "Selection stopped before the gateway. Registering a strategy only changes the registry path. A fixed switch needs a new branch."}</p>
    </PredictionReveal>
  </>;
}

function Parking() {
  const [fit, setFit] = useState<Fit>("smallest");
  const [price, setPrice] = useState<Price>("hourly");
  const [step, setStep] = useState(1);
  const trace = parkingTrace(fit, price);
  const before = trace[step - 1]?.lot;
  const result = trace[step];
  return <>
    <h2>Allocate and release a bay</h2>
    <div className="design-controls">
      <Choice label="Allocation policy" value={fit} set={setFit}
        options={[["smallest", "Smallest compatible bay"], ["first", "First listed fit"]]} />
      <Choice label="Pricing policy" value={price} set={setPrice}
        options={[["hourly", "3 credits per started hour"], ["flat", "Flat 5 credits"]]} />
      <Choice label="Parking event" value={parkingAction[step].id} set={(id) => setStep(parkingAction.findIndex((event) => event.id === id))}
        options={parkingAction.map(({ id, label }) => [id,label] as const)} />
    </div>
    <StoryDiagram diagram={{
      labels: ["1 Lot", "1..* Bays", "0..1 active Ticket / bay", "1 Vehicle / ticket"],
      links: [[0,1],[1,2],[2,3]], result: "Ticket and bay change under one state owner",
    }} />
    <details className="design-extra"><summary>Inspect class and sequence diagrams</summary><ParkingDiagrams /></details>
    <h3>Before this event</h3>
    <Stats values={bays.map((bay) => [`Bay ${bay.id} · ${bay.kind}`, before?.tickets.find((ticket) => ticket.bay === bay.id && ticket.active)?.plate ?? "Free"])} />
    <Code>{step === 2 || step === 4 ? "Ticket ticket = tickets.get(id);\nif (ticket == null) return \"Unknown ticket\";\nif (!ticket.active()) return \"Ticket already closed\";\n// Close this ticket and release its bay under the same lock."
      : "synchronized String enter(String plate, String kind, boolean smallest) {\n    // Check vehicle identity and choose a compatible free bay.\n    // Record the new ticket before leaving the monitor.\n}"}</Code>
    <PredictionReveal key={[fit, price, step].join("-")} legend="Predict the parking result"
      choices={step === 2 ? ["Released A · 6 credits","Released B · 6 credits","Released A · 5 credits","Released B · 5 credits"]
        : step === 4 ? ["Ticket already closed","Released A · 5 credits","Unknown ticket"]
          : ["Allocated A","Allocated B","No compatible bay"]} answer={result.result} revealLabel="Show state transition" headingLevel={3}>
      <Stats values={bays.map((bay) => [`Bay ${bay.id}`, result.lot.tickets.find((ticket) => ticket.bay === bay.id && ticket.active)?.plate ?? "Free"])} />
      <p>Active tickets are the source of occupancy. Choosing the smallest suitable bay preserves space for larger vehicles. An exit for a closed ticket leaves later allocations untouched.</p>
    </PredictionReveal>
  </>;
}

function Traffic() {
  const [offered, setOffered] = useState(350);
  const [instances, setInstances] = useState(3);
  const [hitPercent, setHitPercent] = useState(40);
  const [dbLimit, setDbLimit] = useState(140);
  const [failure, setFailure] = useState<"none" | "app" | "cache" | "database">("none");
  const result = routeTraffic({ offered, instances, hitPercent, dbLimit, failure });
  const bottleneck = result.rejectedAtApp > 0 && result.rejectedAtDb > 0 ? "App and database" :
    result.rejectedAtApp > 0 ? "Application fleet" : result.rejectedAtDb > 0 ? "Database" : "No rejection";
  return <>
    <h2>Change the architecture under load</h2>
    <div className="design-controls">
      <Range label="Incoming traffic" value={offered} set={setOffered} max={800} step={10} unit=" req/s" />
      <Range label="Application instances" value={instances} set={setInstances} min={1} max={6} />
      <Range label="Cache hit ratio" value={hitPercent} set={setHitPercent} max={100} step={5} unit="%" />
      <Range label="Database capacity" value={dbLimit} set={setDbLimit} max={600} step={10} unit=" req/s" />
      <Choice label="Failed component" value={failure} set={setFailure} options={[["none","None"],["app","One app instance"],["cache","Cache bypassed"],["database","Database unavailable"]]} />
    </div>
    <ol className="design-route" aria-label="Requests follow this route">
      <li>Client</li><li>Load balancer</li><li>Application fleet</li><li>Cache</li><li>Database on miss</li>
    </ol>
    <PredictionReveal key={[offered, instances, hitPercent, dbLimit, failure].join("-")} legend="Where are requests rejected?"
      choices={["No rejection","Application fleet","Database","App and database"]} answer={bottleneck} revealLabel="Calculate request flow" headingLevel={3}>
      <Stats values={[["Completed (req/s)",result.completed],["Cache hits (req/s)",result.cacheHits],
        ["Database misses offered (req/s)",result.dbOffered],["DB completions (req/s)",result.dbDone],
        ["App rejects (req/s)",result.rejectedAtApp],["DB rejects (req/s)",result.rejectedAtDb]]} />
      <ul className="design-load" aria-label="Requests admitted per healthy instance">
        {result.perNode.map((count, i) => <li key={i}><span>Instance {i+1}</span><meter min={0} max={100} value={count} aria-label={`Instance ${i+1} admitted of 100 req/s`} /> <span>{count} req/s</span></li>)}
        {result.perNode.length === 0 && <li>No healthy app instances</li>}
      </ul>
    </PredictionReveal>
    <p className="design-assumption">One modeled second, uniform requests, 100 req/s per healthy app instance and evenly distributed admissions. Cache hits are rounded down. Misses consume one database operation each. No queue or latency model.</p>
  </>;
}

const cacheActions: [CacheAction, string][] = [["read","Read value"],["write","Update database"],["advance","Advance by TTL"],["burst","Burst of four reads"]];
function CacheLab() {
  const [state, setState] = useState(coldCache);
  const [ttl, setTtl] = useState(5);
  const [invalidate, setInvalidate] = useState(false);
  const [coalesce, setCoalesce] = useState(false);
  const [action, setAction] = useState<CacheAction>("read");
  const [last, setLast] = useState<{ message: string; dbReads: number }>();
  const change = changeCache(state, action, ttl, invalidate, coalesce);
  function apply() {
    setState(change.state);
    setLast(change);
  }
  return <>
    <h2>Replay reads, writes and expiry</h2>
    <div className="design-controls">
      <Choice label="Cache operation" value={action} set={setAction} options={cacheActions} />
      <Range label="TTL for next fill" min={1} max={10} unit=" s" value={ttl} set={setTtl} />
      <label><input type="checkbox" checked={invalidate} onChange={(e) => setInvalidate(e.target.checked)} /> Invalidate on write</label>
      <label><input type="checkbox" checked={coalesce} onChange={(e) => setCoalesce(e.target.checked)} /> Coalesce simultaneous misses</label>
    </div>
    <Stats values={[["Time", state.time + " s"],["Database",state.stored],
      ["Cache",state.cache ? `${state.cache.value} · expires at ${state.cache.expires} s` : "Empty"]]} />
    {last && <p role="status">{last.message} · {last.dbReads} origin reads</p>}
    {(action === "read" || action === "burst") ? <PredictionReveal
      key={[JSON.stringify(state), action, ttl, invalidate, coalesce].join("-")}
      legend="How many origin reads will this operation make?" choices={["0","1","4"]}
      answer={String(change.dbReads)} revealLabel="Reveal origin reads" headingLevel={3}>
      <p>{change.message}</p>
      <button className="primary-btn" onClick={apply}>Apply cache operation</button>
    </PredictionReveal> : <button className="primary-btn" onClick={apply}>Apply cache operation</button>}
    <button className="secondary-btn design-reset" onClick={() => {setState(coldCache); setLast(undefined);}}>Reset cache trace</button>
    <p className="design-assumption">Changing TTL only affects the next fill. The burst starts all four reads before a miss can fill the cache. The model assumes one key and serial writes. An authoritative read or versioned protocol is needed for stronger freshness.</p>
  </>;
}

function DeliveryLab() {
  const [scenario, setScenario] = useState<Delivery>("ack");
  const [dedupe, setDedupe] = useState(true);
  const [limitBurst, setLimitBurst] = useState(2);
  const trace = deliveryTrace(scenario, dedupe);
  let bucket = { tokens: limitBurst, time: 0 };
  const admission = [0,0,0,1].map((time) => {
    const result = takeToken(bucket, time, limitBurst, 1);
    bucket = result.bucket;
    return result.allowed ? "Admit" : "Reject 429";
  });
  return <>
    <h2>Trace the failure and recovery</h2>
    <div className="design-controls">
      <Choice label="Delivery scenario" value={scenario} set={setScenario} options={deliveryScenarios} />
      <label><input type="checkbox" checked={dedupe} onChange={(e) => setDedupe(e.target.checked)} /> Commit consumer receipt with effect</label>
    </div>
    <ol className="design-route" aria-label="Order delivery path"><li>Order service</li><li>Inventory service</li><li>Queue</li><li>Worker</li></ol>
    <PredictionReveal key={scenario + dedupe} legend="How many worker effects commit?" choices={["0","1","2"]}
      answer={String(trace.effects)} revealLabel="Reveal delivery trace" headingLevel={3}>
      <ol className="design-trace">{trace.events.map((event, i) => <li key={i}>{event}</li>)}</ol>
      <Stats values={[["Deliveries",trace.deliveries],["Reservations",trace.reservations],["Effects",trace.effects],
        ["Dead letters",trace.deadLetters],["Rejected before work",trace.rejected]]} />
    </PredictionReveal>
    <details className="design-extra">
      <summary>Compare rate limiting with a full queue</summary>
      <Range label="Token bucket burst" min={1} max={3} value={limitBurst} set={setLimitBurst} />
      <p>Four requests arrive at 0, 0, 0 and 1 second. Start full and refill one token per second.</p>
      <p>Admission in order: {admission.join(" → ")}.</p>
    </details>
    <p className="design-assumption">Synthetic timeline. Retry waits start at 100 ms, double to a capped base and add a fixed 25 ms trace offset. Real jitter would vary. An operator inspects a dead letter and deliberately replays it after repair. Atomic deduplication models one local effect.</p>
  </>;
}

function Shortener() {
  const [creates, setCreates] = useState(100000);
  const [resolves, setResolves] = useState(10000000);
  const [days, setDays] = useState(30);
  const [strategy, setStrategy] = useState<"sequence" | "candidate">("candidate");
  const [route, setRoute] = useState<"hit" | "miss" | "missing" | "outage">("miss");
  const [permanent, setPermanent] = useState(false);
  const estimate = estimateLinks(creates, resolves, days, 500, 4);
  const claim = claimCode(strategy, new Set(["H","10"]));
  const redirect = resolveLink(route !== "missing", route === "hit", route !== "outage", permanent);
  return <>
    <h2>Design create and resolve separately</h2>
    <p>Create a public short link and resolve an active code. Plan redirect latency and availability separately from writes. Private links need an owner check on every resolve.</p>
    <div className="design-controls">
      <Range label="Daily creates" value={creates} set={setCreates} max={1000000} step={10000} />
      <Range label="Daily resolves" value={resolves} set={setResolves} max={20000000} step={100000} />
      <Range label="Retention" value={days} set={setDays} min={1} max={90} unit=" days" />
      <Choice label="Identifier strategy" value={strategy} set={setStrategy}
        options={[["sequence","Sequence + Base62"],["candidate","Random candidate trace + unique claim"]]} />
      <Choice label="Resolve scenario" value={route} set={setRoute}
        options={[["hit","Public cache hit"],["miss","Cache miss"],["missing","Unknown code"],["outage","Origin down on cache miss"]]} />
      <label><input type="checkbox" checked={permanent} onChange={(e) => setPermanent(e.target.checked)} /> Send a permanent redirect</label>
    </div>
    <Stats values={[["Peak create req/s",estimate.createPeak.toFixed(2)],["Peak resolve req/s",estimate.resolvePeak.toFixed(2)],
      ["Logical storage",(estimate.logicalBytes / 1e9).toFixed(3) + " GB"]]} />
    <Code>{"POST /links  { destination, expiresAt? } → 201\nGET /{code} → redirect, 404, or 503\nlinks(code PRIMARY KEY, destination, owner_id, expires_at)"}</Code>
    <PredictionReveal key={[strategy, route, permanent].join("-")} legend="Which status does the resolver return?"
      choices={["307","308","404","503"]} answer={String(redirect.status)} revealLabel="Show identifier and redirect result" headingLevel={3}>
      <Stats values={[["Tried codes",claim.tried.join(" → ")],["Assigned code",claim.code ?? "Exhausted"],["Resolve path",redirect.path]]} />
      <p>H and 10 are already taken. The simulated sequence skips occupied codes after existing data. A real sequence owns a unique namespace. A random candidate needs an atomic uniqueness claim and a bound on retries. Short identifiers alone provide no access control.</p>
    </PredictionReveal>
    <details className="design-extra">
      <summary>Discuss scale, expiry and abuse</summary>
      <p>Put interchangeable resolver instances behind a load balancer. Route a cache miss by code to the owning shard. Cache public redirects within the expiry and revocation contract. Prefer temporary redirects for links expected to change. Validate allowed URL schemes, apply per-owner creation quotas, and provide reporting and revocation. Unknown codes return 404 in this model. A failed origin on a miss returns 503.</p>
    </details>
    <p className="design-assumption">Four times average traffic, 500 bytes per created mapping, decimal GB, no indexes or replicas. Candidate draws are fixed for reproducibility. No destination is contacted.</p>
  </>;
}

const labs = { payments: Payments, parking: Parking, traffic: Traffic, cache: CacheLab, delivery: DeliveryLab, shortener: Shortener };
export default function DesignExperiment({ lab }: { lab: DesignLab }) {
  const Experiment = labs[lab];
  return <section className="design-experiment"><Experiment /></section>;
}
