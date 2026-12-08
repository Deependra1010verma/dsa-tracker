import type { PlayerPractice } from "../PlayerPractice";
import "../studio.css";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { PredictionReveal } from "../../components/PredictionReveal";
import { Timeline, useTimeline } from "../Timeline";
import { dnsPrediction, protection, recallQuestions } from "./content";
import {
  address,
  journey,
  networkRef,
  nodes,
  recover,
  scenarios,
  start,
  url,
  type Bookmark,
  type NodeId,
  type Scenario,
} from "./trace";
import { NarrationBoundary } from "../narration/NarrationBoundary";
import "./journey.css";

const Narration = lazy(() => import("../narration/JourneyNarration"));
const localPreview = ["localhost", "127.0.0.1", "[::1]"].includes(
  location.hostname,
);
const key = "careeros.theory-preview." + networkRef;
type Frame = ReturnType<typeof journey>[number];
const map = {
  browser: [104, 70],
  os: [308, 70],
  recursive: [514, 70],
  server: [104, 249],
  root: [308, 158],
  tld: [514, 158],
  authority: [514, 249],
} as const;
function route(from: NodeId, to: NodeId) {
  const [ax, ay] = map[from];
  const [bx, by] = map[to];
  if (ay === by) {
    const direction = Math.sign(bx - ax);
    return `M${ax + 80 * direction} ${ay} Q${(ax + bx) / 2} ${ay - 25 * direction} ${bx - 82 * direction} ${by}`;
  }
  const direction = Math.sign(by - ay);
  return `M${ax} ${ay + 27 * direction} C${ax + 22 * direction} ${(ay + by) / 2}, ${bx + 22 * direction} ${(ay + by) / 2}, ${bx} ${by - 30 * direction}`;
}

function NetworkMap({
  frames,
  index,
  animated,
}: {
  frames: Frame[];
  index: number;
  animated: boolean;
}) {
  const frame = frames[index];
  const involved = new Set(frame.messages.flatMap(([from, to]) => [from, to]));
  const seen = new Set(
    frames
      .slice(0, index + 1)
      .flatMap((item) => [
        item.active,
        ...item.messages.flatMap(([from, to]) => [from, to]),
      ]),
  );
  return (
    <figure className="network-map">
      <svg key={frame.id} viewBox="0 0 620 297" aria-hidden="true">
        <defs>
          <pattern
            id="network-grid"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path d="M24 0H0V24" />
          </pattern>
          {(["out", "reply", "error"] as const).map((kind) => (
            <marker
              key={kind}
              id={kind}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path className={"net-fill " + kind} d="M0 0L8 4L0 8Z" />
            </marker>
          ))}
        </defs>
        <rect
          className="net-grid"
          width="620"
          height="297"
          fill="url(#network-grid)"
        />
        {[...seen].map((id) => {
          const [x, y] = map[id];
          return (
            <g
              key={id}
              className={
                id === frame.active
                  ? "network-node active"
                  : involved.has(id)
                    ? "network-node involved"
                    : "network-node"
              }
              transform={`translate(${x} ${y})`}
            >
              <rect x="-78" y="-25" width="156" height="50" rx="8" />
              <circle cx="-60" r="4" />
              <text x="8" y="7" textAnchor="middle">
                {id === "recursive" ? "Recursive" : nodes[id]}
              </text>
            </g>
          );
        })}
        {frame.messages.map(([from, to, label, kind], i) => {
          const d = route(from, to);
          return (
            <g key={label}>
              <path
                className={"net-line " + kind}
                d={d}
                markerEnd={`url(#${kind})`}
              />
              {animated && (
                <circle
                  className={"net-fill " + kind}
                  r="5"
                  visibility="hidden"
                >
                  <set
                    attributeName="visibility"
                    to="visible"
                    begin={i * 0.46 + "s"}
                    dur=".39s"
                  />
                  <animateMotion
                    path={d}
                    begin={i * 0.46 + "s"}
                    dur=".39s"
                    fill="freeze"
                  />
                </circle>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption>
        <strong>{nodes[frame.active]}</strong> <span>Active component</span>
      </figcaption>
      {!!frame.messages.length && (
        <ol className="message-ledger" aria-label="Messages in this step">
          {frame.messages.map(([from, to, label, kind]) => (
            <li key={label} className={kind}>
              <span>
                {nodes[from]} → {nodes[to]}
              </span>
              <strong>{label}</strong>
            </li>
          ))}
        </ol>
      )}
      {frame.id === "render" && (
        <div className="rendered-preview">
          <strong>Release status</strong>
          <span>All systems operational</span>
        </div>
      )}
    </figure>
  );
}

function Recall({ practice }: { practice?: PlayerPractice }) {
  const draftKey = key + ".recall";
  const [drafts, setDrafts] = useState<Record<string, string>>(() => {
    if (practice) return {};
    try {
      return JSON.parse(sessionStorage.getItem(draftKey) ?? "{}") ?? {};
    } catch {
      return {};
    }
  });
  const [review, setReview] = useState(false);
  const [warning, setWarning] = useState(false);
  function update(id: string, value: string) {
    if (practice) {
      practice.onRecall(id, value);
      return;
    }
    const next = { ...drafts, [id]: value };
    setDrafts(next);
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(next));
      setWarning(false);
    } catch {
      setWarning(true);
    }
  }
  return (
    <section className="journey-recall" aria-labelledby="recall-title">
      <p className="network-kicker">Independent recall</p>
      <h2 id="recall-title" tabIndex={-1}>
        Explain the journey yourself.
      </h2>
      <p>
        Answer in English before opening the reference.{" "}
        {practice
          ? "Save your ungraded practice draft to resume on another device."
          : "These are ungraded practice notes kept in this tab."}
      </p>
      {recallQuestions.map((item) => (
        <div className="network-question" key={item.id}>
          <label htmlFor={item.id}>{item.prompt}</label>
          <textarea
            id={item.id}
            rows={3}
            maxLength={2200}
            value={
              (practice ? practice.recall[item.id] : drafts[item.id]) ?? ""
            }
            onChange={(e) => update(item.id, e.target.value)}
          />
          {review && (!practice || practice.recallExposed) && (
            <p className="network-answer">{item.answer}</p>
          )}
        </div>
      ))}
      <button
        onClick={() => {
          if (!review && practice && !practice.recallExposed)
            practice.onRevealRecall();
          setReview(!review);
        }}
        aria-expanded={review && (!practice || practice.recallExposed)}
      >
        {review ? "Hide reference answers" : "Review reference answers"}
      </button>
      {warning && (
        <p role="alert">
          Browser storage is unavailable. Copy your notes before leaving.
        </p>
      )}
      <p className="muted">
        Next concept · Follow a reused connection, compare HTTP versions, or
        trace a failing certificate in developer tools.
      </p>
    </section>
  );
}

export default function Journey({ practice }: { practice?: PlayerPractice }) {
  const Body = practice ? "div" : "main";
  const [position, setPosition] = useState<Bookmark>(() => {
    if (practice) {
      const initial = practice.initial;
      if (!initial) return start;
      const scenario = initial.scenario as Scenario;
      return recover({
        section: initial.scene,
        scenario,
        step: journey(scenario).findIndex(
          (frame) => frame.id === initial.frame,
        ),
      });
    }
    try {
      return recover(JSON.parse(localStorage.getItem(key) ?? "null"));
    } catch {
      return start;
    }
  });
  const [saved, setSaved] = useState(true);
  const [showNarration, setShowNarration] = useState(false);
  const [interrupted, setInterrupted] = useState(0);
  const [checked, setChecked] = useState<Record<string, number>>({});
  const [animated, setAnimated] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const title = useRef<HTMLHeadingElement>(null);
  const section = useRef<HTMLElement>(null);
  const previousSection = useRef(position.section);
  useEffect(() => {
    if (position.section !== previousSection.current) {
      (title.current ?? section.current?.querySelector("h2"))?.focus({
        preventScroll: position.section === "trace",
      });
      previousSection.current = position.section;
    }
  }, [position.section]);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setAnimated(!preference.matches);
    preference.addEventListener("change", apply);
    apply();
    return () => preference.removeEventListener("change", apply);
  }, []);
  const publish = practice?.onPosition;
  useEffect(() => {
    if (publish) {
      publish({
        scene: position.section,
        scenario: position.scenario,
        frame:
          position.section === "opening"
            ? "url"
            : journey(position.scenario)[position.step].id,
      });
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(position));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [position, publish]);
  const { scenario, step } = position;
  const frames = journey(scenario);
  const frame = frames[step];
  const setStep = useCallback(
    (step: number) => setPosition((p) => ({ ...p, step })),
    [],
  );
  const checkpoint =
    frame.id === "tcp" ? "transport-protection" : "dns-" + scenario;
  const savedChoice = practice
    ? practice.predictions[checkpoint]?.choice
    : checked[checkpoint];
  const pendingPrediction =
    (frame.id === "lookup" || frame.id === "tcp") && savedChoice === undefined;
  const nextCheckpoint = frames.findIndex(
    (item, index) =>
      index > step && (item.id === "lookup" || item.id === "tcp"),
  );
  const controls = useTimeline(
    step,
    frames.length - 1,
    setStep,
    nextCheckpoint,
    position.section === "trace",
  );
  const narration = showNarration && position.section !== "recall";
  function interrupt() {
    setInterrupted((value) => value + 1);
  }
  function open(where: Bookmark["section"]) {
    controls.pause();
    setPosition((p) => ({ ...p, section: where }));
  }
  function switchScenario(next: Scenario) {
    controls.pause();
    setPosition({ section: "trace", scenario: next, step: 0 });
  }
  const markers = [
    { step: 0, label: "Enter" },
    { step: 1, label: "DNS" },
    ...frames.flatMap((item, step) =>
      item.id === "tcp"
        ? [{ step, label: "Connect" }]
        : item.id === "http"
          ? [{ step, label: "HTTP" }]
          : item.id === "render"
            ? [{ step, label: "Render" }]
            : item.id === "failed"
              ? [{ step, label: "Stop" }]
              : [],
    ),
  ];
  const prediction =
    frame.id === "lookup"
      ? dnsPrediction(scenario)
      : frame.id === "tcp"
        ? protection
        : undefined;
  return (
    <div className="journey">
      {!practice && (
        <header className="mast">
          <span className="brand">CareerOS / Theory studio</span>
          <a className="episode-link" href="?">
            The Last Ticket ↗
          </a>
        </header>
      )}
      <Body
        ref={(element) => {
          section.current = element;
        }}
        className="theory-body"
      >
        <p className="network-kicker">Networking · HTTPS over TCP</p>
        <h1>
          The Journey <em>of a Click</em>
        </h1>
        {localPreview && position.section !== "recall" && (
          <div className="network-listen">
            <button
              aria-expanded={narration}
              onClick={() => {
                controls.pause();
                setShowNarration(!showNarration);
              }}
            >
              {narration ? "Close narration" : "Narration and captions"}
            </button>
            {narration && (
              <NarrationBoundary>
                <Suspense
                  fallback={<p role="status">Opening narration controls…</p>}
                >
                  <Narration
                    cue={position.section === "opening" ? "opening" : frame.id}
                    scope={position.section + ":" + scenario + ":" + frame.id}
                    stopVisual={controls.pause}
                    interrupted={interrupted}
                  />
                </Suspense>
              </NarrationBoundary>
            )}
          </div>
        )}
        {position.section === "opening" ? (
          <section className="network-opening">
            <div>
              <h2 ref={title} tabIndex={-1}>
                You press Enter. A page appears.
              </h2>
              <p>
                For a moment, the browser has an empty tab and a name. The first
                message has to find out where that name leads.
              </p>
              <button className="network-primary" onClick={() => open("trace")}>
                Press Enter and trace the request ↵
              </button>
            </div>
            <div className="network-window">
              <div className="network-chrome" aria-hidden="true">
                ● ● ●
              </div>
              <code>{url}</code>
              <div className="window-signal" aria-hidden="true">
                <i />
                <i />
                <i />
                <span>↵</span>
              </div>
              <p>Release status page</p>
            </div>
          </section>
        ) : position.section === "recall" ? (
          <>
            <Recall practice={practice} />
            <button onClick={() => open("trace")}>Back to the request</button>
          </>
        ) : (
          <section className="network-stage" aria-label="Request simulation">
            <div className="network-top">
              <label htmlFor="request-path">Scenario</label>
              <select
                id="request-path"
                value={scenario}
                onChange={(e) => switchScenario(e.target.value as Scenario)}
              >
                {Object.entries(scenarios).map(([id, label]) => (
                  <option value={id} key={id}>
                    {label}
                  </option>
                ))}
              </select>
              <span>
                {step + 1} / {frames.length}
              </span>
            </div>
            <div className="network-controls">
              <Timeline
                step={step}
                last={frames.length - 1}
                {...controls}
                hold={pendingPrediction}
                seek={(step) => {
                  interrupt();
                  controls.seek(step);
                }}
                toggle={() => {
                  interrupt();
                  controls.toggle();
                }}
                markers={markers}
              />
            </div>
            <div className="network-trace">
              <div className="network-visual">
                <NetworkMap frames={frames} index={step} animated={animated} />
              </div>
              <div className="network-explain">
                <h2 ref={title} tabIndex={-1}>
                  {frame.title}
                </h2>
                <p
                  className="network-cue"
                  aria-live={controls.playing ? "off" : "polite"}
                >
                  {frame.cue}
                </p>
                {frame.detail && (
                  <details key={frame.id}>
                    <summary>Behind this step</summary>
                    <p>{frame.detail}</p>
                  </details>
                )}
                {prediction && (
                  <div className="network-prediction">
                    <PredictionReveal
                      key={scenario + frame.id}
                      legend={prediction.question}
                      choices={prediction.choices}
                      answer={prediction.answer}
                      revealLabel="Check prediction"
                      savedChoice={savedChoice}
                      onCheck={(choice) => {
                        if (practice) practice.onPredict(checkpoint, choice);
                        else
                          setChecked((current) => ({
                            ...current,
                            [checkpoint]: choice,
                          }));
                      }}
                    >
                      <p>{prediction.explanation}</p>
                    </PredictionReveal>
                  </div>
                )}
                {step === frames.length - 1 && (
                  <div className="network-end">
                    <button
                      className="network-primary"
                      onClick={() => open("recall")}
                    >
                      Try independent recall →
                    </button>
                    {scenario === "cold" && (
                      <button onClick={() => switchScenario("warm")}>
                        Compare a cache hit
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
        <details className="network-assumptions">
          <summary>Model assumptions and other paths</summary>
          <ul>
            <li>
              The successful paths use a synthetic IPv4 address ({address}), a
              new TCP connection, a full TLS 1.3 handshake and HTTP/1.1. The
              examples model direct requests with no proxy, preconnect or
              fallback.
            </li>
            <li>
              Actual cache lookup order varies. This warm trace models a browser
              miss followed by an OS cache hit. An unexpired browser cache can
              avoid even that OS lookup. Recursive resolvers can also remember
              answers and delegations.
            </li>
            <li>
              Connection reuse can skip new TCP and TLS handshakes. TLS session
              resumption can shorten TLS setup. HTTP caching can reuse content
              or revalidate it. HTTP/3 uses QUIC over UDP with TLS integrated
              into setup.
            </li>
            <li>
              Message animation shows sequence at a teaching pace. It is a local
              visualization without a packet capture, request timing or live
              network access.
            </li>
          </ul>
        </details>
        {!practice && (
          <footer>
            <span>CareerOS / Theory studio</span>
            <span>
              {saved
                ? "Position kept on this device"
                : "Position available only while this page is open"}
            </span>
          </footer>
        )}
      </Body>
    </div>
  );
}
