import { lazy, Suspense, useLayoutEffect, useState } from "react";
import {
  indexQueries,
  isIndexQuery,
  scanFrames,
  treeFrames,
  type IndexQuery,
} from "../../api/theory/indexIdentity";
import { Timeline, useTimeline } from "../Timeline";
import { PredictionReveal } from "../../components/PredictionReveal";
import { NarrationBoundary } from "../narration/NarrationBoundary";
import type { PlayerPractice } from "../PlayerPractice";
import { cueVersion, cues, indexTitle } from "./story";
import {
  leaves,
  queries,
  root,
  sql,
  table,
  tableIds,
  trace,
  type Page,
  type Plan,
} from "./tree";
import "../studio.css";
import "./indexes.css";

const Narration = lazy(() => import("../narration/SceneNarration"));
const labels: Record<string, string> = {
  intro: "Brief",
  root: "Root",
  first: "Leaf",
  next: "Right link",
  last: "Last leaf",
  result: "Result",
};
const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
function predictionFor(query: IndexQuery, frame: string) {
  if (query === "separator" && frame === "root")
    return {
      id: "separator-child",
      question: "Which child receives a key equal to separator 50?",
      choices: ["L1", "L2", "L3"],
      correct: "L2",
      explanation:
        "In this fixture 50 is the first key of the right child’s interval. Equality goes right.",
    };
  if (query === "range" && frame === "first")
    return {
      id: "next-leaf",
      question: "This leaf ends at 42. Where should the scan go next?",
      choices: [
        "Read the linked leaf L2",
        "Restart at the root",
        "Stop the scan",
      ],
      correct: "Read the linked leaf L2",
      explanation:
        "The upper bound 84 has not been reached. Follow the right link without descending again.",
    };
}
export default function IndexEpisode({
  practice,
  onRecall,
}: {
  practice?: PlayerPractice;
  onRecall?: () => void;
}) {
  const initial = practice?.initial;
  const [queryId, setQuery] = useState<IndexQuery>(
    isIndexQuery(initial?.scenario) ? initial.scenario : "hit",
  );
  const [plan, setPlan] = useState<Plan>(
    initial?.scene === "index" ? "index" : "table",
  );
  const [step, setStep] = useState(() => {
    const frames = plan === "index" ? treeFrames(queryId) : scanFrames;
    return Math.max(
      0,
      frames.findIndex((frame) => frame === initial?.frame),
    );
  });
  const [warm, setWarm] = useState(false);
  const [inspect, setInspect] = useState<Page>();
  const [narration, setNarration] = useState(false);
  const [interrupt, setInterrupt] = useState(0);
  const [localPredictions, setLocalPredictions] = useState<
    Record<string, number>
  >({});
  const query = queries[queryId].query;
  const frames = plan === "index" ? treeFrames(queryId) : scanFrames;
  const frame = frames[step];
  const predicted =
    plan === "index" ? predictionFor(queryId, frame) : undefined;
  const choice = predicted
    ? practice
      ? practice.predictions[predicted.id]?.choice
      : localPredictions[predicted.id]
    : undefined;
  const hold = !!predicted && choice === undefined;
  const checkpoint =
    plan === "index"
      ? queryId === "separator"
        ? 1
        : queryId === "range"
          ? 2
          : -1
      : -1;
  const controls = useTimeline(
    step,
    frames.length - 1,
    setStep,
    checkpoint,
    !hold,
  );
  const model = trace(query, plan);
  const shown = model.visits.slice(0, step);
  const active = frame === "result" ? undefined : shown.at(-1);
  // At a prediction, leave the destination and any future page highlights out of the rendered UI.
  const visited = shown.map((v) => v.page);
  const checks = shown.reduce((sum, v) => sum + v.checked.length, 0);
  const mark = inspect ?? active?.page;
  const childRead = visited.some((page) => page === model.child);
  const onPosition = practice?.onPosition;
  useLayoutEffect(() => {
    onPosition?.({ scene: plan, scenario: queryId, frame });
  }, [onPosition, plan, queryId, frame]);
  function seek(next: number) {
    setInspect(undefined);
    setInterrupt((n) => n + 1);
    controls.seek(next);
  }
  function change(nextPlan: Plan, nextQuery: IndexQuery) {
    const nextFrames =
      nextPlan === "index" ? treeFrames(nextQuery) : scanFrames;
    const same = nextFrames.findIndex((f) => f === frame);
    controls.pause();
    setInterrupt((n) => n + 1);
    setInspect(undefined);
    setPlan(nextPlan);
    setQuery(nextQuery);
    setStep(
      same >= 0
        ? same
        : nextPlan === plan
          ? Math.min(step, nextFrames.length - 2)
          : 1,
    );
  }
  const range = "low" in query;
  const cue =
    frame === "intro"
      ? "intro"
      : frame === "result"
        ? "result"
        : hold
          ? "predict"
          : plan === "table"
            ? "table"
            : frame === "root"
              ? "root"
              : range
                ? "range"
                : "first";
  const heading =
    frame === "intro"
      ? "An order number and a support ticket"
      : frame === "result"
        ? "The rows match. The route changes."
        : plan === "table"
          ? "Read a table page"
          : frame === "root"
            ? "Find the right key window"
            : frame === "first"
              ? "Open the candidate leaf"
              : "Follow the right link";
  const compareKey = "key" in query ? query.key : query.low;
  const detail =
    frame === "intro"
      ? "Compare a full table scan with a two-level index. Your SQL and result set stay the same."
      : frame === "result"
        ? model.rows.length
          ? "Matching order IDs: " + model.rows.join(", ") + "."
          : "No orders match this query."
        : active?.page === "I0"
          ? hold
            ? "Use the routing intervals printed below to predict the next page."
            : active.checked
                .map(
                  (key) =>
                    compareKey +
                    (compareKey < key
                      ? " < "
                      : compareKey === key
                        ? " = "
                        : " > ") +
                    key,
                )
                .join(" · ") +
              " → " +
              model.child +
              "."
          : (active?.matches.length
              ? "This page contributes " + active.matches.join(", ") + "."
              : "This page contributes no matching keys.") +
            (active?.stopped === undefined
              ? ""
              : active.stopped === ("high" in query ? query.high : query.key)
                ? " Stop at the excluded upper bound " + active.stopped + "."
                : " Stop at " + active.stopped + ", past the search bound.");
  function page(
    id: Page,
    heading: string,
    keys: readonly number[],
    foot?: string,
  ) {
    const log = shown.find((v) => v.page === id);
    return (
      <button
        type="button"
        className="index-page"
        key={id}
        data-active={active?.page === id || undefined}
        data-visited={!!log || undefined}
        data-child={(childRead && model.child === id) || undefined}
        aria-pressed={mark === id}
        onClick={() => setInspect(id)}
      >
        <span>
          {id} <small>{heading}</small>
        </span>
        <span className="index-keys">
          {keys.map((key) => (
            <b
              key={key}
              data-match={
                (id !== "I0" && log?.matches.includes(key)) || undefined
              }
            >
              {key}
            </b>
          ))}
        </span>
        {foot && <small>{foot}</small>}
      </button>
    );
  }
  return (
    <article className="index-episode">
      <header>
        <p className="index-kicker">Database indexes · Order lookup</p>
        <h1>{indexTitle}</h1>
        <p>
          Support has an order number. Which pages does the database need to
          open?
        </p>
      </header>
      <div className="index-controls">
        <label>
          Search scenario{" "}
          <select
            value={queryId}
            onChange={(event) => {
              if (isIndexQuery(event.target.value))
                change(plan, event.target.value);
            }}
          >
            {indexQueries.map((id) => (
              <option key={id} value={id}>
                {queries[id].label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Access path{" "}
          <select
            value={plan}
            onChange={(event) =>
              change(
                event.target.value === "index" ? "index" : "table",
                queryId,
              )
            }
          >
            <option value="table">Sequential table scan</option>
            <option value="index">B+ tree index</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={warm}
            onChange={(e) => setWarm(e.target.checked)}
          />{" "}
          Assume visited pages are cached
        </label>
      </div>
      <div className="index-layout">
        <section className="index-map" aria-label="Page map">
          {plan === "index" && (
            <div className="index-root">
              {page(
                "I0",
                "Internal page",
                root.separators,
                "< 50 → L1 · 50–72 → L2 · ≥ 73 → L3",
              )}
            </div>
          )}
          <div
            className={plan === "index" ? "index-leaves" : "index-table"}
            >
            {plan === "index"
              ? root.children.map((id) =>
                  page(
                    id,
                    "Leaf",
                    leaves[id].rows.map((r) => r.key),
                    leaves[id].next
                      ? "Right link → " + leaves[id].next
                      : "End of leaf chain",
                  ),
                )
              : tableIds.map((id) => page(id, "Table page", table[id]))}
          </div>
          <p className="index-inspect">
            {!mark ? (
              "Select a page to inspect it."
            ) : mark === "I0" ? (
              "I0 routes by separator. Equal keys go to the right-hand interval here."
            ) : mark.startsWith("L") ? (
              <>
                {mark} row locators (page:slot) ·{" "}
                {leaves[mark as keyof typeof leaves].rows
                  .map((r) => r.key + " → " + r.page + ":" + r.slot)
                  .join(", ")}
              </>
            ) : (
              mark +
              " stores table rows together, in this fixture’s physical page order."
            )}
          </p>
          <dl className="index-counts">
            <div>
              <dt>Logical page visits</dt>
              <dd>{visited.length}</dd>
            </div>
            <div>
              <dt>Key inspections</dt>
              <dd>{checks}</dd>
            </div>
          </dl>
          <p className="index-ledger" aria-live="polite">
            <strong>Visited</strong> {visited.join(" → ") || "None yet"}
            <br />
            {warm
              ? "Cache assumption: each visited page is a hit."
              : "Cache state unspecified."}{" "}
            Physical I/O is outside the model.
          </p>
        </section>
        <section className="index-query" aria-label="SQL and scene">
          <pre aria-label="SQL query">
            <code>{sql(query)}</code>
          </pre>
          <h2>{heading}</h2>
          <p>{detail}</p>
          {frame === "result" && (
            <p>
              {plan === "index"
                ? "The leaves supply these IDs in order. PostgreSQL may still visit the heap to check row visibility or fetch other columns."
                : "The scan visits all four table pages. ORDER BY sorts the matching IDs for display. Sorting work is outside the counters."}
            </p>
          )}
          {step < frames.length - 1 ? (
            <button className="index-action" onClick={() => seek(step + 1)}>
              {step === 0 ? "Run query" : "Next page or result"}
            </button>
          ) : (
            <button
              className="index-action"
              onClick={() => {
                change(plan === "index" ? "table" : "index", queryId);
                setStep(0);
              }}
            >
              Compare {plan === "index" ? "table scan" : "index lookup"}
            </button>
          )}
          {frame === "result" && onRecall && (
            <button onClick={onRecall}>Try independent recall</button>
          )}
        </section>
      </div>
      <Timeline
        step={step}
        last={frames.length - 1}
        playing={controls.playing}
        seek={seek}
        toggle={() => {
          setInspect(undefined);
          setInterrupt((n) => n + 1);
          controls.toggle();
        }}
        hold={hold}
        markers={frames.map((id, step) => ({ step, label: labels[id] ?? id }))}
      />
      {predicted && (
        <section
          className="index-prediction"
          aria-label="Predict the next page"
        >
          <PredictionReveal
            key={predicted.id}
            legend={predicted.question}
            choices={predicted.choices}
            answer={predicted.correct}
            savedChoice={choice}
            onCheck={(i) =>
              practice
                ? practice.onPredict(predicted.id, i)
                : setLocalPredictions((prior) => ({
                    ...prior,
                    [predicted.id]: i,
                  }))
            }
            revealLabel="Check prediction"
          >
            <p>{predicted.explanation}</p>
          </PredictionReveal>
        </section>
      )}
      <details>
        <summary>When would a database skip the index?</summary>
        <p>
          A short or broadly matching table scan can cost less than opening an
          index and fetching scattered rows. The planner estimates work using
          statistics, selectivity and I/O costs. This simulator forces both
          paths for comparison.
        </p>
        <p>
          The index occupies extra pages. Inserts and changes to indexed keys
          maintain those pages. An overflowing leaf can split and require a new
          entry in its parent. This fixture uses unique keys, one root and three
          linked leaves, with a maximum of four shown entries per leaf. It
          excludes actual page sizes, visibility checks, cache eviction and
          physical I/O.
        </p>
      </details>
      {isLocal && (
        <div className="index-narration">
          <button
            aria-expanded={narration}
            onClick={() => {
              controls.pause();
              setNarration((v) => !v);
            }}
          >
            {narration ? "Close narration" : "Narration and captions"}
          </button>
          {narration && (
            <NarrationBoundary>
              <Suspense fallback={<p>Opening narration…</p>}>
                <Narration
                  lines={[cues[cue]]}
                  scope={[cueVersion, plan, queryId, frame, cue].join("/")}
                  interrupted={interrupt}
                  stopVisual={controls.pause}
                />
              </Suspense>
            </NarrationBoundary>
          )}
        </div>
      )}
    </article>
  );
}
