import {assessedSkill,caseVersion,type Stage} from "../../../api/theory/assessmentPolicy";
import {productionRoutes} from "../../../api/theory/javaPilot";
import { DraftAlternatives } from "../../../components/DraftAlternatives";
import { continuation, remember } from "../../continuation";
import { useState, useEffect } from "react";
import { draftSlot, readLocal, writeLocal } from "../../../utils/drafts";
import { api } from "../../../utils/storageUtils";
import type {
  CaseFile,
  TransferRef,
  Prediction,
} from "../../../api/theory/javaPilot";
import type { Change } from "../../../api/theory/contract";

const confidence = ["Guessing", "Fairly sure", "Very sure"];
function Options({
  legend,
  values,
  selected,
  choose,
}: {
  legend: string;
  values: string[];
  selected?: number;
  choose: (n: number) => void;
}) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      {values.map((v, i) => (
        <label key={v}>
          <input
            type="radio"
            name={legend}
            value={i}
            required
            checked={selected === i}
            onChange={() => choose(i)}
          />
          {v}
        </label>
      ))}
    </fieldset>
  );
}
type Props = { edition: TransferRef; explore: () => void };
function currentStage() {
  const step=location.hash.split("/")[4];
  return step==="repair" || step==="delayed" || step==="reassessment" || step==="retention"?step:"initial";
}
export function Transfer(props: Props) {
  const [stage, set] = useState<Stage>(currentStage);
  useEffect(() => {
    const sync = () => set(currentStage());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function toggle() {
    const next = stage !== "delayed" ? "delayed" : "initial";
    const base = location.hash.split("/").slice(0, 4).join("/");
    const hash = base + (next === "delayed" ? "/delayed" : "") + (location.hash.endsWith("/reference") ? "/reference" : "");
    if (base.startsWith("#learn/topic/")) { const state=history.state; location.hash = hash; history.replaceState(state,""); return; }
    history.replaceState(history.state, "", hash);
    remember(hash, continuation()?.title ?? props.edition);
    set(next);
  }
  return (
    <CaseForm
      {...props}
      key={stage}
      stage={stage}
      switchCase={toggle}
    />
  );
}
function CaseForm({
  edition,
  explore,
  stage,
  switchCase,
}: Props & { stage: Stage; switchCase: () => void }) {
  const base = "/api/theory/" + edition;
  const url = base + "/transfer/" + stage;
  const [slot] = useState(() => draftSlot(url+(caseVersion(edition,stage) ? "/v2" : "")));
  const [draft, edit] = useState<Prediction>(
    () =>
      readLocal<Prediction>(slot) ?? {
        prediction: -1,
        mechanism: -1,
        before: -1,
        assisted: false,
        explanation: "",
      },
  );
  const [requestSlot] = useState(() => draftSlot(url + (caseVersion(edition,stage) ? "/v2" : "") + "/request"));
  const [file, load] = useState<CaseFile>();
  const [busy, lock] = useState(false);
  const [error, fail] = useState("");
  const [volatile, warn] = useState(false);
  const [reviewFirst, showFirst] = useState(false);
  const [retry, refresh] = useState(0);
  useEffect(() => {
    let live = true;
    api<CaseFile>(url)
      .then((value) => {
        if (live) {
          load(value);
          fail("");
        }
      })
      .catch(() => {
        if (live) fail(stage==="repair"?"This case requires a missed or assisted check. Complete any due retrieval first or reconnect to retry.":"Could not check saved work. Reconnect and retry.");
      });
    return () => {
      live = false;
    };
  }, [url, retry]);
  function update(patch: Partial<Prediction>) {
    const value = { ...draft, ...patch };
    edit(value);
    warn(!writeLocal(slot, value));
  }
  async function save(transfer: Change["transfer"]) {
    if (!file || busy) return;
    lock(true);
    fail("");
    const change = { transfer: transfer?.first && file.caseVersion ? {...transfer,caseVersion:file.caseVersion} : transfer };
    const pending = readLocal<{
      operation: string;
      expected: string | null;
      change: Change;
    }>(requestSlot);
    const request =
      pending &&
      pending.expected === file.revision &&
      JSON.stringify(pending.change) === JSON.stringify(change)
        ? pending
        : { operation: crypto.randomUUID(), expected: file.revision, change };
    if (!writeLocal(requestSlot, request)) warn(true);
    try {
      await api(base, {
        method: "PUT",
        body: JSON.stringify(request),
      });
      const next = await api<CaseFile>(url);
      load(next);
      window.dispatchEvent(new Event("learning-progress"));
      if (next.revision === request.operation) {
        writeLocal(requestSlot);
        if (transfer?.first) {
          writeLocal(slot);
          if(!next.saved?.first.assisted && next.review?.outcome && next.review.reason && location.hash.endsWith("/reference"))
            window.dispatchEvent(new Event("recovery-matched"));
        }
      }
    } catch {
      try {
        const next = await api<CaseFile>(url);
        load(next);
        fail(
          next.revision !== file.revision
            ? "Showing the saved response. Check it against your local draft."
            : "Save unconfirmed. Retry when connected.",
        );
      } catch {
        fail(
          "Save unconfirmed. Reconnect and check saved work before retrying.",
        );
      }
    } finally {
      lock(false);
    }
  }
  const saved = file?.saved,
    review = file?.review;
  const message = error && (
    <p role="alert">
      {error}{" "}
      <button onClick={() => refresh(retry + 1)}>Check saved work</button>
    </p>
  );
  if (!file) return message || <p role="status">Opening case…</p>;
  const { prompt, due } = file;
  if (
    (edition.startsWith("flow.") || Object.hasOwn(productionRoutes,edition)) &&
    due &&
    Date.now() >= Date.parse(due) &&
    !reviewFirst
  )
    return (
      <section className="pilot-lab" aria-label="Transfer case">
        <h2>Ready for retrieval</h2>
        <p>
          Try the changed situation before rereading your earlier reasoning.
          Report any help you use.
        </p>
        <button className="primary-btn" onClick={switchCase}>
          Open seven-day follow-up
        </button>
        <button onClick={() => showFirst(true)}>Review first response</button>
      </section>
    );
  return (
    <section className="pilot-lab" aria-label="Transfer case">
      <h2>
        {stage==="repair"?(assessedSkill(edition,stage,file.caseVersion)?"Fresh independent case":"Related practice"):stage==="reassessment"?"Fresh reassessment":stage === "initial" ? "New context" : "Seven-day follow-up"} ·{" "}
        {saved ? "first response" : "predict before feedback"}
      </h2>
      {!assessedSkill(edition,stage,file.caseVersion) && <p>Related practice. The original skill needs its own check.</p>}
      <pre>{prompt.question}</pre>
      {message}
      <DraftAlternatives slot={slot} field="explanation" current={draft.explanation}/>
      {saved && review ? (
        <>
          <p>
            Saved {new Date(saved.at).toLocaleString()} ·{" "}
            <b>
              {saved.first.assisted ? "Assisted" : "No assistance reported"} ·{" "}
              {confidence[saved.first.before]}
            </b>
          </p>
          <p>
            Prediction · {prompt.outcomes[saved.first.prediction]} ·{" "}
            <strong>{review.outcome ? "Matched" : "Revisit"}</strong>
          </p>
          <p>
            Mechanism · {prompt.mechanisms[saved.first.mechanism]} ·{" "}
            <strong>{review.reason ? "Matched" : "Revisit"}</strong>
          </p>
          <blockquote>{saved.first.explanation}</blockquote>
          {draft.explanation &&
            draft.explanation !== saved.first.explanation && (
              <details>
                <summary>Separate local draft</summary>
                <p>{draft.explanation}</p>
              </details>
            )}
          <h3>Check your reasoning</h3>
          <p>
            {review.detail} {review.revisit}
          </p>
          <p>
            Only the two selections were checked. Compare your own explanation
            with this reasoning.
          </p>
          {saved.after === undefined ? (
            <div className="java-study-actions">
              Confidence after feedback
              {confidence.map((v, after) => (
                <button
                  key={v}
                  disabled={busy}
                  className="secondary-btn"
                  onClick={() => save({ stage, after })}
                >
                  {v}
                </button>
              ))}
            </div>
          ) : (
            <p>Confidence after feedback · {confidence[saved.after]}</p>
          )}
          <button className="primary-btn" onClick={explore}>
            Rebuild the mechanism
          </button>
          {due &&
            (Date.now() < Date.parse(due) ? (
              <p>
                Optional new case available {new Date(due).toLocaleString()}.
              </p>
            ) : (
              <button onClick={switchCase}>Open seven-day follow-up</button>
            ))}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.explanation.trim()) void save({ stage, first: draft });
          }}
        >
          <fieldset disabled={busy}>
            <Options
              legend="Predict the outcome"
              values={prompt.outcomes}
              selected={draft.prediction}
              choose={(prediction) => update({ prediction })}
            />
            <label>
              Why? Trace the change in your own words.
              <textarea
                required
                maxLength={1600}
                rows={3}
                value={draft.explanation}
                onChange={(e) => update({ explanation: e.target.value })}
              />
            </label>
            <Options
              legend="Which mechanism fits?"
              values={prompt.mechanisms}
              selected={draft.mechanism}
              choose={(mechanism) => update({ mechanism })}
            />
            <Options
              legend="Confidence before feedback"
              values={confidence}
              selected={draft.before}
              choose={(before) => update({ before })}
            />
            <label>
              <input
                type="checkbox"
                checked={draft.assisted}
                onChange={(e) => update({ assisted: e.target.checked })}
              />
              I used help or had seen this solution
            </label>
            <p>
              {volatile
                ? "Draft available in this tab only."
                : "Draft saved locally while editing."}{" "}
              Submitting locks your first answer and reveals feedback.
            </p>
            <button
              disabled={!draft.explanation.trim()}
              className="primary-btn"
            >
              {busy ? "Checking…" : "Save first response & compare"}
            </button>
          </fieldset>
        </form>
      )}
      {stage === "delayed" && <button disabled={busy} onClick={switchCase}>First case</button>}
    </section>
  );
}
