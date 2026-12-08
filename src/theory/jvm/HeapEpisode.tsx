import { lazy, Suspense, useEffect, useId, useState } from "react";
import { heapFrames } from "../../api/theory/contract";
import { Timeline, useTimeline } from "../Timeline";
import { PredictionReveal } from "../../components/PredictionReveal";
import { NarrationBoundary } from "../narration/NarrationBoundary";
import type { PlayerPractice } from "../PlayerPractice";
import {
  graphAt,
  retainingPaths,
  roots,
  sceneAt,
  narrationRef,
  type Case,
  type Graph,
  type Root,
  type ObjectId,
} from "./graph";
import "../studio.css";
import "./heap.css";
const Narration = lazy(() => import("../narration/SceneNarration"));
const markers = [
  "Start",
  "Allocate",
  "Alias",
  "Link",
  "Registry",
  "Clear",
  "Return",
  "Evict",
].map((label, step) => ({ label, step }));
const names = {
  job: "J1 · Export job",
  buffer: "B1 · Buffer",
  request: "request",
  alias: "alias",
  latest: "Registry.latest",
};
const rootY = { request: 78, alias: 122, latest: 208 };
function HeapMap({
  graph,
  focus,
  returned,
}: {
  graph: Graph;
  focus: Root | "all";
  returned: boolean;
}) {
  const [inspect, setInspect] = useState<ObjectId>("job");
  const arrow = useId().replaceAll(":", "");
  const live = retainingPaths(graph);
  const traced = retainingPaths(graph, focus === "all" ? roots : [focus]);
  const selected = graph.nodes.includes(inspect) ? inspect : graph.nodes[0];
  function edge(d: string, bright: boolean, key: string) {
    return (
      <path
        key={key}
        className={bright ? "strong-edge" : "dim-edge"}
        d={d}
        fill="none"
        markerEnd={"url(#" + arrow + (bright ? "on" : "off") + ")"}
      />
    );
  }
  return (
    <figure className="heap-figure">
      <svg
        viewBox="0 0 520 263"
        role="img"
        aria-label="Strong-reference graph. Root paths and object status are listed below."
      >
        <defs>
          {["on", "off"].map((state) => (
            <marker
              key={state}
              id={arrow + state}
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3.5"
              orient="auto"
            >
              <path
                d="M0 0 L7 3.5 L0 7 Z"
                fill={state === "on" ? "#97efcb" : "#879aaa"}
              />
            </marker>
          ))}
        </defs>
        <rect
          className="container"
          x="9"
          y="22"
          width="150"
          height="127"
          rx="13"
        />
        <rect
          className="container"
          x="9"
          y="160"
          width="150"
          height="80"
          rx="13"
        />
        <text className="map-label" x="22" y="46">
          {returned ? "Frame returned" : "Thread frame"}
        </text>
        <text className="map-label" x="22" y="184">
          Live registry
        </text>
        <text className="map-label" x="230" y="44">
          Heap objects
        </text>
        {roots
          .filter((r) => !returned || r === "latest")
          .map((r) => (
            <g key={r}>
              <text x="22" y={rootY[r] + 5}>
                {r === "latest" ? "latest" : r}
              </text>
              <circle
                cx="148"
                cy={rootY[r]}
                r="4"
                fill={graph.roots[r] ? "#97efcb" : "#8997a9"}
              />
              {graph.roots[r] &&
                edge(
                  "M153 " + rootY[r] + " C190 " + rootY[r] + " 185 103 223 103",
                  focus === "all" || focus === r,
                  r,
                )}
            </g>
          ))}
        {returned && (
          <text x="22" y="87">
            No live locals
          </text>
        )}
        {graph.edges.job?.length && (
          <>
            {edge("M322 102 C355 102 355 184 385 184", !!traced.job, "buffer")}{" "}
            {edge(
              "M384 199 C325 232 272 182 272 143",
              !!traced.buffer,
              "owner",
            )}
            <text className="edge-label" x="348" y="136">
              buffer
            </text>
            <text className="edge-label" x="276" y="208">
              owner
            </text>
          </>
        )}
        {graph.nodes.map((node) => {
          const x = node === "job" ? 226 : 389,
            y = node === "job" ? 76 : 160;
          return (
            <g key={node} className={live[node] ? "live-node" : "island-node"}>
              <rect x={x} y={y} width="93" height="61" rx="10" />
              <text x={x + 13} y={y + 25}>
                {node === "job" ? "J1" : "B1"}
              </text>
              <text className="edge-label" x={x + 13} y={y + 46}>
                {node === "job" ? "Export job" : "Buffer"}
              </text>
            </g>
          );
        })}
        {!graph.nodes.length && (
          <text x="230" y="115">
            No job allocated yet
          </text>
        )}
      </svg>
      <figcaption>
        {graph.nodes.length > 0 ? (
          <>
            <div className="heap-inspect">
              {graph.nodes.map((n) => (
                <button
                  key={n}
                  aria-pressed={selected === n}
                  onClick={() => setInspect(n)}
                >
                  Inspect {n === "job" ? "J1" : "B1"}
                </button>
              ))}
            </div>
            <strong>{names[selected]}</strong> ·{" "}
            {live[selected]
              ? "strongly reachable"
              : "unreachable in this model"}
            <br />
            {traced[selected]
              ? traced[selected]!.map(
                  (s) => names[s as keyof typeof names],
                ).join(" → ")
              : focus === "all"
                ? "No path from any modeled root."
                : "No path from this selected root."}
          </>
        ) : (
          "Allocate a job to inspect its identity and retaining path."
        )}
      </figcaption>
    </figure>
  );
}
export default function HeapEpisode({
  practice,
  onRecall,
}: {
  practice?: PlayerPractice;
  onRecall?: () => void;
}) {
  const [step, setStep] = useState(() =>
    Math.max(
      0,
      heapFrames.findIndex((f) => f === practice?.initial?.frame),
    ),
  );
  const [scenario, setScenario] = useState<Case>(
    practice?.initial?.scenario === "local" ? "local" : "pinned",
  );
  const [focus, setFocus] = useState<Root | "all">("all");
  const [speaking, setSpeaking] = useState(false),
    [interruption, interrupt] = useState(0);
  const frame = heapFrames[step],
    scene = sceneAt(frame, scenario);
  const predId = "after-return-" + scenario;
  const [localPred, setLocalPred] = useState<Partial<Record<Case, number>>>({});
  const choice = practice
    ? practice.predictions[predId]?.choice
    : localPred[scenario];
  const hold = frame === "release" && choice === undefined;
  const controls = useTimeline(step, 7, setStep, 5, !hold);
  const onPosition = practice?.onPosition;
  useEffect(() => {
    onPosition?.({ scene: "trace", scenario, frame });
  }, [onPosition, scenario, frame]);
  const options = [
    "Still reachable",
    "Eligible for collection",
    "Already reclaimed",
  ];
  function seek(i: number) {
    interrupt((n) => n + 1);
    controls.seek(i);
  }
  return (
    <article className="heap-episode">
      <header>
        <p>Core Java · Object lifetime</p>
        <h1>
          Why is this object <em>still reachable?</em>
        </h1>
      </header>
      <div className="heap-console">
        <div className="heap-tools">
          <label>
            Ownership{" "}
            <select
              value={scenario}
              onChange={(e) => {
                seek(step);
                setScenario(e.target.value as Case);
              }}
            >
              <option value="pinned">Request + service registry</option>
              <option value="local">Request only</option>
            </select>
          </label>
          <label>
            Trace from{" "}
            <select
              value={focus}
              onChange={(e) => setFocus(e.target.value as Root | "all")}
            >
              <option value="all">All roots</option>
              {roots.map((r) => (
                <option key={r} value={r}>
                  {names[r]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="heap-stage">
          <HeapMap
            graph={graphAt(frame, scenario)}
            focus={focus}
            returned={step >= 6}
          />
          <section className="heap-story" aria-label="Scene explanation">
            <small>Scene {step + 1} of 8</small>
            <h2>{scene.title}</h2>
            <pre>
              <code>{scene.code}</code>
            </pre>
            <p>{scene.caption}</p>
            {step < 7 && (
              <button className="heap-next" onClick={() => seek(step + 1)}>
                {
                  [
                    "Create the job",
                    "Copy its reference",
                    "Attach the buffer",
                    "Inspect registry ownership",
                    "Clear request",
                    "Return from export",
                    scenario === "pinned"
                      ? "Clear the registry"
                      : "Compare lifetimes",
                  ][step]
                }{" "}
                →
              </button>
            )}
            {step === 7 && onRecall && (
              <button className="heap-next" onClick={onRecall}>
                Try independent recall
              </button>
            )}
          </section>
        </div>
        <Timeline
          step={step}
          last={7}
          playing={controls.playing}
          toggle={() => {
            interrupt((n) => n + 1);
            controls.toggle();
          }}
          seek={seek}
          markers={markers}
          hold={hold}
        />
      </div>
      {frame === "release" && (
        <div className="heap-predict">
          <PredictionReveal
            key={predId}
            legend="After this method returns, what can we say about B1?"
            choices={options}
            answer={options[scenario === "pinned" ? 0 : 1]}
            savedChoice={choice}
            revealLabel="Check prediction"
            onCheck={(i) =>
              practice
                ? practice.onPredict(predId, i)
                : setLocalPred((v) => ({ ...v, [scenario]: i }))
            }
          >
            <p>
              {scenario === "pinned"
                ? "The registry still reaches the job and its buffer."
                : "The frame was the final external path. Collection timing is unknown."}
            </p>
          </PredictionReveal>
        </div>
      )}
      <details>
        <summary>What this model assumes</summary>
        <p>
          A thread has a JVM stack with frames for method calls. A frame holds
          local values and an operand stack. The shared heap models objects. GC
          roots are starting points for finding live objects. Follow ordinary
          strong references from each root, visiting each object once. The
          service class stays live, and the depicted locals are live until their
          indicated last use. “Registry.latest” abbreviates a path through that
          class. The frame boxes and identities are conceptual. A GC root path
          can keep data live after the application has finished using it. This
          registry holds one last export. An unbounded registry could accumulate
          many such jobs.
        </p>
        <p>
          The graph excludes other roots, reference objects and finalization. A
          real JVM may optimize locals and allocation. Unreachable objects
          remain visible here so you can inspect the cycle. System.gc() requests
          collection and gives no guarantee about a particular object.
        </p>
      </details>
      {["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && (
        <>
          <button
            aria-expanded={speaking}
            onClick={() => {
              controls.pause();
              setSpeaking(!speaking);
            }}
          >
            {speaking ? "Close narration" : "Narration and captions"}
          </button>
          {speaking && (
            <NarrationBoundary>
              <Suspense fallback={<p>Opening narration…</p>}>
                <Narration
                  lines={[[scene.caption, scene.hi]]}
                  scope={narrationRef + scenario + frame}
                  interrupted={interruption}
                  stopVisual={controls.pause}
                />
              </Suspense>
            </NarrationBoundary>
          )}
        </>
      )}
    </article>
  );
}
