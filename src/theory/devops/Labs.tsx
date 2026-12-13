import { useState, type ReactNode } from "react";
import { PredictionReveal } from "../../components/PredictionReveal";
import type { DevopsLab } from "./content";
import {
  buildLayers, containerStep, newContainer, orderInContainer, reconcilePods, runPipeline, traceRelease,
  type ContainerAction, type LayerChange, type PipelineFailure, type PodScenario, type ReleaseFault,
  type ReleaseGuard, type RolloutStrategy, type Schema,
} from "./models";

function Pick<T extends string>({ label, value, choose, options }: {
  label: string; value: T; choose: (value: T) => void; options: readonly (readonly [T,string])[];
}) {
  return <label className="design-input">{label}
    <select aria-label={label} value={value} onChange={(event) => choose(event.target.value as T)}>
      {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
    </select>
  </label>;
}
function Facts({ values }: { values: readonly (readonly [string,ReactNode])[] }) {
  return <dl className="design-stats">{values.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

const stageNames = { build:"Compile failed", unit:"Unit test failed", integration:"Integration test failed",
  gate:"Quality review failed", approval:"Needs approval", deployment:"Deployment failed", running:"Deployed in the model" } as const;
function Pipeline() {
  const [failure,setFailure] = useState<PipelineFailure>("integration");
  const [automatic,setAutomatic] = useState(false);
  const [approved,setApproved] = useState(false);
  const result = runPipeline(failure,automatic,approved);
  return <>
    <h2>Choose a change and a release gate</h2>
    <div className="devops-controls">
      <Pick label="Injected failure" value={failure} choose={setFailure} options={[
        ["none","None"],["build","Compile"],["unit","Unit test"],["integration","Integration test"],["gate","Quality review"],["deployment","Deploy"],
      ]} />
      <label><input type="checkbox" checked={automatic} onChange={(e) => setAutomatic(e.target.checked)} /> Automatically deploy after checks</label>
      <label><input type="checkbox" checked={approved} disabled={automatic} onChange={(e) => setApproved(e.target.checked)} /> Grant release approval</label>
    </div>
    <PredictionReveal key={[failure,automatic,approved].join(":")} legend="How far can this commit go?"
      choices={Object.values(stageNames)} answer={stageNames[result.decision]} revealLabel="Run pipeline trace" headingLevel={3}>
      <ol className="devops-steps" aria-label="Pipeline stage results">{result.steps.map(({id,name,state}) => <li key={id} data-state={state}>
        <span>{name}</span><strong>{state}</strong>
      </li>)}</ol>
      {result.image && <p>Image produced for synthetic commit <code>7a1e0c2</code>. Promotion records the digest of the image produced by this build. A tag alone can change.</p>}
    </PredictionReveal>
    <p className="design-assumption">Modelled CI/CD. A build failure skips both tests. Missing manual approval keeps the tested artifact releasable, with deployment pending. No service is deployed.</p>
  </>;
}

function Container() {
  const [change,setChange] = useState<LayerChange>("source");
  const [mounted,setMounted] = useState(false);
  const [action,setAction] = useState<Exclude<ContainerAction,"write">>("replace");
  const [mode,setMode] = useState<"storage"|"build">("storage");
  const layers = buildLayers(change);
  const prior = containerStep(newContainer,"write",mounted);
  const order = orderInContainer(containerStep(prior,action,mounted),mounted);
  return <>
    <h2>Compare build cache and runtime state</h2>
    <div className="devops-controls">
      <Pick label="Inspect boundary" value={mode} choose={setMode} options={[["storage","Runtime state"],["build","Image build cache"]]} />
      {mode === "storage" ? <>
        <Pick label="Container operation" value={action} choose={setAction} options={[["replace","Remove and recreate"],["stop-start","Stop and start the same instance"]]} />
        <label><input type="checkbox" checked={mounted} onChange={(e) => setMounted(e.target.checked)} /> Mount a named volume at the data path</label>
      </> : <Pick label="Changed input" value={change} choose={setChange} options={[
        ["none","No change"],["base","Base image"],["dependencies","Dependency files"],["source","Application code"],["runtime","Runtime environment only"],
      ]} />}
    </div>
    {mode === "build" ? <>
      <pre className="film-code"><code>{"# Teaching sketch, base digest abbreviated\nFROM <pinned-runtime-digest>\nCOPY pom.xml …\nCOPY src/ …\nRUN <packaging command>"}</code></pre>
      <PredictionReveal key={change} legend="How many of these cache stages rebuild?" choices={["0","1","2","3","4"]}
        answer={String(layers.filter((layer) => layer.rebuilt).length)} revealLabel="Inspect image stages" headingLevel={3}>
        <ol className="devops-steps">{layers.map(({name,rebuilt}) => <li key={name} data-state={rebuilt ? "awaiting" : "passed"}>
          <span>{name}</span><strong>{rebuilt ? "Rebuild" : "Reuse"}</strong>
        </li>)}</ol>
        <p>This linear Dockerfile model assumes unchanged context except for the selected input and an available cache. Dockerfile instructions and cache policy determine the actual result.</p>
      </PredictionReveal>
    </> : <>
      <pre className="film-code"><code>{`# Local teaching configuration. No commands are executed.\nports: ["127.0.0.1:8081:8080"]\nenvironment: { ORDER_MODE: demo }\n${mounted ? 'volumes: ["order-data:/var/lib/orders"]' : '# /var/lib/orders is on the writable container layer'}`}</code></pre>
      <PredictionReveal key={action + mounted} legend="Order 17 was written. Can the app still read it?" choices={["Order remains","Order lost"]}
        answer={order ? "Order remains" : "Order lost"} revealLabel="Show container lifecycle" headingLevel={3}>
        <Facts values={[["Image","Unchanged"],["Writable layer",action === "replace" ? "Recreated" : "Retained"],
          ["Named volume",mounted ? "Remounted" : "None"],["Data path",order ?? "Empty"]]} />
        <p>Stopping and starting keeps the same container layer. Removing the container discards that layer. A retained named volume survives and can be mounted into the replacement. Never remove storage as part of a real drill.</p>
      </PredictionReveal>
    </>}
    <p className="design-assumption">Simulation, without a live Docker daemon. A published loopback host port routes to the container port. The app must listen at the right address inside the container.</p>
  </>;
}

const podScenarios = [["readiness","Readiness fails"],["liveness","Liveness threshold reached"],["deleted","Pod disappears"],["startup","Replacement starts slowly"],["rolling","Rolling image update"]] as const;
function Kubernetes() {
  const [desired,setDesired] = useState(3);
  const [scenario,setScenario] = useState<PodScenario>("readiness");
  const [step,setStep] = useState(1);
  const frames = reconcilePods(desired,scenario);
  const index = Math.min(step,frames.length-1);
  const frame = frames[index];
  const next = frames[Math.min(index+1,frames.length-1)];
  const ready = frame.pods.filter((pod) => pod.state === "Ready").length;
  return <>
    <h2>Inspect the Deployment and its Pods</h2>
    <div className="devops-controls">
      <label className="design-input">Desired replicas
        <input type="range" min={1} max={5} value={desired} aria-label="Desired replicas" onChange={(e) => {setDesired(Number(e.target.value));setStep(1);}} />
        <output>{desired}</output>
      </label>
      <Pick label="Kubernetes event" value={scenario} choose={(value) => {setScenario(value);setStep(1);}} options={podScenarios} />
    </div>
    <div className="devops-trace">
      <h3>{frame.title}</h3>
      <Facts values={[["Desired",desired],["Existing Pods",frame.pods.length],["Ready endpoints",ready]]} />
      <ul className="devops-pods" aria-label="Pod inventory">{frame.pods.map((pod) => <li key={pod.id} data-ready={pod.state === "Ready"}>
        <strong>Pod {pod.id}</strong><span>v{pod.rev} · {pod.state}</span><small>Container restarts · {pod.restarts}</small>
      </li>)}</ul>
      <div className="devops-actions">
        <button className="secondary-btn" disabled={index === 0} onClick={() => setStep(index-1)}>Previous state</button>
        <span>{index+1} of {frames.length}</span>
        <button className="secondary-btn" disabled={index+1 === frames.length} onClick={() => setStep(index+1)}>Next state</button>
      </div>
    </div>
    {index+1 < frames.length && <PredictionReveal key={[desired,scenario,index].join(":")} legend="How many endpoints serve after the next transition?"
      choices={Array.from({length:desired+1},(_,i) => String(i))} answer={String(next.pods.filter((pod) => pod.state === "Ready").length)}
      revealLabel="Check next state" headingLevel={3}><p>{next.title}. Watch the Pod identifier and restart count as well as readiness.</p></PredictionReveal>}
    <p className="design-assumption">One container per Pod, no scheduling delays beyond the displayed states, and ordinary Service endpoint eligibility. The rolling model has maxSurge 1 and maxUnavailable 0. This is a sequence of snapshots, with no cluster or timing guarantee.</p>
  </>;
}

const phases = { complete:"Rollout complete", "probe-blocked":"Candidate blocked by readiness", "error-gate":"Paused at the error gate" } as const;
const percentage = (basisPoints: number) => (basisPoints / 100).toFixed(2) + "%";
function Release() {
  const [strategy,setStrategy] = useState<RolloutStrategy>("canary");
  const [fault,setFault] = useState<ReleaseFault>("errors");
  const [guard,setGuard] = useState<ReleaseGuard>("candidate");
  const [schema,setSchema] = useState<Schema>("compatible");
  const [rolledBack,setRolledBack] = useState(false);
  const trace = traceRelease(strategy,fault,guard,schema);
  function reset() { setRolledBack(false); }
  return <>
    <h2>Decide whether to promote or recover</h2>
    <div className="devops-controls">
      <Pick label="Release strategy" value={strategy} choose={(value) => {setStrategy(value);reset();}}
        options={[["rolling","Rolling"],["blue-green","Blue-green"],["canary","Canary"]]} />
      <Pick label="Candidate behaviour" value={fault} choose={(value) => {setFault(value);reset();}}
        options={[["none","Healthy"],["probe","Readiness fails"],["errors","Error rate increases"]]} />
      <Pick label="Error gate compares" value={guard} choose={(value) => {setGuard(value);reset();}}
        options={[["candidate","New version cohort"],["overall","Entire service"]]} />
      <Pick label="Database migration" value={schema} choose={(value) => {setSchema(value);reset();}}
        options={[["compatible","Additive and compatible"],["incompatible","Old readers depend on removed field"]]} />
    </div>
    <PredictionReveal key={[strategy,fault,guard,schema].join(":")} legend="Will the release advance?"
      choices={Object.values(phases)} answer={phases[trace.phase]} revealLabel="Inspect release evidence" headingLevel={3}>
      <div className="devops-trace">
        <h4>Metrics · observed windows</h4>
        {trace.samples.length ? <table className="devops-metrics">
          <thead><tr><th scope="col">Traffic on new</th><th scope="col">New errors</th><th scope="col">Overall errors</th></tr></thead>
          <tbody>{trace.samples.map(({weight,newBp,overallBp}) => <tr key={weight}><td>{weight}%</td><td>{percentage(newBp)}</td><td>{percentage(overallBp)}</td></tr>)}</tbody>
        </table> : <p>The candidate received no traffic. The existing service is still serving.</p>}
        <h4>Logs and deployment events</h4>
        <ul><li>{fault === "probe" ? "Candidate endpoint failed readiness." : "Candidate endpoints are ready."}</li>
          <li>{fault === "errors" ? "Candidate traces show failed order writes." : "No injected write errors in the candidate."}</li>
          <li>{schema === "compatible" ? "The previous binary is compatible with the migrated order schema." : "A removed field is still required by the previous binary."}</li>
        </ul>
      </div>
      <button className="secondary-btn" disabled={rolledBack || trace.weight === 0} onClick={() => setRolledBack(true)}>Attempt traffic rollback</button>
      {rolledBack && <p role="status">{trace.canRollback ? "Traffic returned to the previous version. Check order success and queue lag." :
        "Rollback blocked by incompatible schema. Pause and restore compatibility or plan a forward repair."}</p>}
      <Facts values={[["Traffic on new",(rolledBack ? trace.rollbackWeight : trace.weight)+"%"],["Error gate","5.00%"]]}/>
    </PredictionReveal>
    <p className="design-assumption">Fixed synthetic healthy baseline of 1% errors, unhealthy cohort of 30%, full old capacity during the exercise, and fixed traffic percentages per strategy. A real rollout also depends on volume, schema, saturation and reversible data effects.</p>
  </>;
}

const labs = { pipeline:Pipeline, container:Container, kubernetes:Kubernetes, release:Release };
export default function DevopsExperiment({lab}: {lab: DevopsLab}) {
  const Experiment = labs[lab];
  return <section className="devops-lab"><Experiment /></section>;
}
