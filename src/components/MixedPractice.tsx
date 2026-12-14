import { PatternGuide } from "./PatternGuide";
import { useEffect, useRef, useState } from "react";
import { api } from "../utils/storageUtils";
import { draftSlot, readLocal, writeLocal } from "../utils/drafts";
import type { Round, Work, Action } from "../api/dsaChallenge/mixed";
import "./mixed-practice.css";

const base = "/api/dsa-evidence/mixed";
const names = ["Recognition", "Transfer", "Delayed"];
type Draft = Work & { answer?: number };
const blank: Draft = {
  reasoning: "",
  output: "",
  confident: false,
  assisted: false,
};
export default function MixedPractice({
  onOpen,
}: {
  onOpen?: (id: string) => void;
}) {
  const [page, set] = useState<Round>();
  const [busy, lock] = useState(false);
  const [error, fail] = useState("");
  const [draft, edit] = useState<Draft>(blank);
  const [volatile, warn] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const slot = (revision: string | null) => draftSlot("mixed-v1/" + revision);
  function display(next: Round) {
    set(next);
    edit(readLocal<Draft>(slot(next.revision)) ?? blank);
  }
  useEffect(() => {
    const controller = new AbortController();
    const reviewIndex = /^#dsa\/mixed\?review=([0-9]{1,2})$/.exec(
      location.hash,
    );
    api<Round>(base + (reviewIndex ? "?review=" + reviewIndex[1] : ""), {
      signal: controller.signal,
    })
      .then((next) => {
        if (!controller.signal.aborted) display(next);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          fail("Unable to load the round. Reopen saved work.");
      });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    heading.current?.focus();
  }, [page]);
  function update(delta: Partial<Draft>) {
    const value = { ...draft, ...delta };
    edit(value);
    warn(!writeLocal(slot(page!.revision), value));
  }
  async function load(review?: number) {
    lock(true);
    fail("");
    try {
      display(
        await api<Round>(
          base + (review === undefined ? "" : "?review=" + review),
        ),
      );
      history.replaceState(null, "", "#dsa/mixed");
    } catch {
      fail("Could not load the saved response. Check your connection.");
    } finally {
      lock(false);
    }
  }
  async function save(action: Action) {
    if (!page || busy) return;
    lock(true);
    fail("");
    try {
      const next = await api<Round>(base, {
        method: "POST",
        body: JSON.stringify({
          revision: page.revision,
          operation: crypto.randomUUID(),
          action,
        }),
      });
      if (typeof action === "object" && "review" in action)
        writeLocal(retrySlot);
      if (
        action === "hint" ||
        (typeof action === "object" && "review" in action)
      ) {
        const resume = readLocal<Draft>(slot(page.revision));
        if (resume) writeLocal(slot(next.revision), resume);
      }
      writeLocal(slot(page.revision));
      display(next);
    } catch (e) {
      fail(
        e instanceof Error ? e.message : "Save unconfirmed. Reopen saved work.",
      );
    } finally {
      lock(false);
    }
  }
  const review = page?.feedback;
  const retrySlot = draftSlot(
    "mixed-retry/" + page?.saved?.at + "/" + page?.reviewIndex,
  );
  const [retry, setRetry] = useState({ reasoning: "", output: "" });
  useEffect(() => {
    setRetry(
      readLocal<{ reasoning: string; output: string }>(retrySlot) ?? {
        reasoning: "",
        output: "",
      },
    );
  }, [page, retrySlot]);
  function revise(delta: Partial<typeof retry>) {
    const value = { ...retry, ...delta };
    setRetry(value);
    warn(!writeLocal(retrySlot, value));
  }
  return (
    <main className="mixed-practice">
      <nav>
        <a href="#dsa">← DSA Intelligence</a>
        <a href="#tutor">Study Tutor</a>
      </nav>
      <header>
        <small>CAREEROS / MIXED PRACTICE</small>
        <h1 tabIndex={-1} ref={heading}>
          {review ? review.family : (page?.phase ?? "Think before choosing")}
        </h1>
        {page && (
          <p>
            {page.completed} of {page.total ?? 9} checked · Your first response
            is preserved
          </p>
        )}
      </header>
      {error && (
        <div role="alert">
          {error} <button onClick={() => load()}>Reopen saved work</button>
        </div>
      )}
      {!page && !error && <p role="status">Loading practice…</p>}
      {page?.stage === "start" && (
        <>
          <h2>Read the case without a topic label.</h2>
          <p>
            First predict the result and explain your plan. Then compare
            approaches, test a changed situation and return for a different case
            after seven days.
          </p>
          <p>
            Start with nine cases, or choose the full rotation. Pause after any
            case. These checks keep their own history and leave your problem
            status and revision dates alone.
          </p>
          <button
            disabled={busy}
            className="primary-btn"
            onClick={() => save("start")}
          >
            Start mixed practice
          </button>
        </>
      )}
      {page &&
        !page.total &&
        (page.stage === "start" ||
          page.stage === "waiting" ||
          page.stage === "finished" ||
          page.stage === "review") && (
          <div className="rotation-invite">
            <strong>Full rotation · 69 cases</strong>
            <p>
              Work one case at a time. Earlier answers carry over. Independent
              matches bring changed constraints sooner. Help or a miss leaves
              more room for fundamentals. A fresh check becomes eligible a week
              after each transfer.
            </p>
            <button
              className="secondary-btn"
              disabled={busy}
              onClick={() => save("expand")}
            >
              Open full rotation
            </button>
          </div>
        )}
      {page?.prompt && <p className="mixed-prompt">{page.prompt}</p>}
      {page?.stage === "predict" && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save({
              reasoning: draft.reasoning,
              output: draft.output,
              confident: draft.confident,
              assisted: draft.assisted,
            });
          }}
        >
          <fieldset disabled={busy}>
            <legend>Make a prediction</legend>
            <label>
              Integer result
              <input
                type="text"
                required
                inputMode="text"
                pattern="-?(0|[1-9][0-9]{0,8})"
                value={draft.output}
                onChange={(e) => update({ output: e.target.value })}
              />
            </label>
            <label>
              How would you solve it?
              <span>
                Give a simple baseline and its bottleneck. Name the decisive
                constraint, your structure and invariant or recurrence. Compare
                a rival approach, time, space and one breaking input.
              </span>
              <textarea
                required
                rows={5}
                maxLength={1600}
                value={draft.reasoning}
                onChange={(e) => update({ reasoning: e.target.value })}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={draft.confident}
                onChange={(e) => update({ confident: e.target.checked })}
              />{" "}
              Confident in my prediction
            </label>
            <label>
              <input
                type="checkbox"
                checked={draft.assisted}
                onChange={(e) => update({ assisted: e.target.checked })}
              />{" "}
              I used help or saw the solution
            </label>
            <p>
              {volatile
                ? "Draft available in this tab only."
                : "Draft stays on this device until saved."}{" "}
              Saving locks this prediction before any alternatives appear.
            </p>
            <button className="primary-btn" disabled={!draft.reasoning.trim()}>
              Save prediction
            </button>
          </fieldset>
        </form>
      )}
      {page?.saved && (
        <details open={page.stage === "compare"}>
          <summary>
            Saved first response ·{" "}
            {page.saved.assisted || page.saved.hintAt
              ? "Assisted"
              : "No help reported"}{" "}
            · {page.saved.confident ? "Confident" : "Uncertain"}
          </summary>
          <p>
            {page.saved.output} · {page.saved.reasoning}
          </p>
        </details>
      )}
      {page?.choices && (
        <fieldset disabled={busy}>
          <legend>
            Choose one approach that works across the stated limits
          </legend>
          {page.hint ? (
            <p role="status">Assisted check · {page.hint}</p>
          ) : (
            <button type="button" onClick={() => save("hint")}>
              Get a hint · marks this check assisted
            </button>
          )}
          {page.choices.map((choice, i) => (
            <label key={i}>
              <input
                type="radio"
                checked={draft.answer === i}
                name="approach"
                onChange={() => update({ answer: i })}
              />
              {choice}
            </label>
          ))}
          <button
            className="primary-btn"
            disabled={draft.answer === undefined}
            onClick={() => save(draft.answer!)}
          >
            Check approach
          </button>
        </fieldset>
      )}
      {review && (
        <>
          <h2>
            {review.result ? "Result matched" : "Revisit your prediction"} ·{" "}
            {review.approach ? "Approach accepted" : "Revisit the approach"}
          </h2>
          <p>
            You chose “{review.choice}”. Expected result · {review.expected}
          </p>
          <p>{review.lesson}</p>
          <h3>Worked example</h3>
          <p>{review.worked}</p>
          <p>{review.complexity}</p>
          <p>
            <b>
              {review.approach && review.result
                ? "Test the boundary"
                : "Try again on paper"}
            </b>{" "}
            · {review.repair}
          </p>
          <details>
            <summary>Accepted approaches and interview prompt</summary>
            <ul>
              {review.valid.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            {review.interview}
          </details>
          <p>
            Only the integer and the selected approach were checked. Compare
            your written reasoning yourself.
          </p>
          <PatternGuide
            key={review.family}
            family={review.family}
            onOpen={onOpen}
          />
          <details key={page.revision}>
            <summary>Reflect or retry after feedback</summary>
            <p>
              Retries are exposed practice. The original grade stays fixed. Save
              confidence alone or include a revised result and explanation.
            </p>
            {page.saved?.after?.map((a, i) => (
              <p key={i}>
                Follow-up {i + 1} · {a.confident ? "Confident" : "Uncertain"}{" "}
                {a.output !== undefined && (
                  <>
                    · {a.output} ·{" "}
                    {a.output === review.expected ? "Matched" : "Revisit"} ·{" "}
                    {a.reasoning}
                  </>
                )}
              </p>
            ))}
            {(page.saved?.after?.length ?? 0) < 5 && (
              <fieldset disabled={busy}>
                <legend>After feedback</legend>
                <label>
                  Revised integer
                  <input
                    type="text"
                    value={retry.output}
                    onChange={(e) => revise({ output: e.target.value })}
                  />
                </label>
                <label>
                  What changed?
                  <textarea
                    value={retry.reasoning}
                    maxLength={1600}
                    onChange={(e) => revise({ reasoning: e.target.value })}
                  />
                </label>
                {volatile && (
                  <p>Keep this tab open. Draft storage is unavailable.</p>
                )}
                {[true, false].map((confident) => (
                  <button
                    key={String(confident)}
                    disabled={
                      !!(retry.reasoning || retry.output) &&
                      (!retry.reasoning.trim() ||
                        !/^-?(0|[1-9][0-9]{0,8})$/.test(retry.output))
                    }
                    onClick={() =>
                      save({
                        review: page.reviewIndex!,
                        confident,
                        ...(retry.output ? retry : {}),
                      })
                    }
                  >
                    {confident ? "Save confident" : "Save uncertain"}
                  </button>
                ))}
              </fieldset>
            )}
          </details>
          <button
            className="primary-btn"
            disabled={busy}
            onClick={() => load()}
          >
            Continue round
          </button>
        </>
      )}
      {page?.totals && (
        <>
          <h2>
            {page.due
              ? "Next round opens " + new Date(page.due).toLocaleString()
              : "All three rounds checked"}
          </h2>
          {page.totals.map((t, i) => (
            <p key={i}>
              {names[i]} · {t.matched} matched of {t.independent} with no help
              reported · {t.assisted} assisted
            </p>
          ))}
          <p>
            These are fixed checks. Keep full implementations and judge results
            on your external platform.
          </p>
          <button disabled={busy} onClick={() => load()}>
            Refresh availability
          </button>
        </>
      )}
      {page && page.completed > 0 && (
        <details>
          <summary>Review saved cases</summary>
          {Array.from({ length: page.completed }, (_, i) => (
            <button
              className="secondary-btn"
              disabled={busy}
              key={i}
              onClick={() => load(i)}
            >
              Review case {i + 1}
            </button>
          ))}
        </details>
      )}
    </main>
  );
}
