import DsaFoundations from "./DsaFoundations";
import { PatternGuide } from "./PatternGuide";
import { MixedReminder } from "./MixedReminder";
import { useEffect, useRef, useState } from "react";
import type { DsaSnapshot } from "../api/dsaChallenge/insights";
import { api } from "../utils/storageUtils";
import type { Classification } from "../api/dsaChallenge/classification";
type Match = {
  info?: Classification;
  id: string;
  title: string;
  set: string;
  topic: string;
};
const ratings = {
  correctConfident: "Correct and confident",
  correctUncertain: "Correct and uncertain",
  incorrectConfident: "Incorrect and confident",
  incorrectUncertain: "Incorrect and uncertain",
} as const;

function FamilyProblems({
  name,
  onOpen,
}: {
  name: string;
  onOpen: (id: string) => void;
}) {
  const [members, setMembers] = useState<Match[]>();
  const [error, setError] = useState("");
  const [limit, setLimit] = useState(12);
  const [loading, setLoading] = useState(false);
  async function load() {
    setLoading(true);
    setError("");
    try {
      setMembers(
        (
          await api<{ members: Match[] }>(
            "/api/dsa-evidence/pattern?name=" + encodeURIComponent(name),
          )
        ).members,
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not load this family.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <details
      onToggle={(event) => {
        if (event.currentTarget.open && !members && !loading) void load();
      }}
    >
      <summary>Browse {name.toLowerCase()}</summary>
      {loading && <p role="status">Loading occurrences…</p>}
      {error && (
        <p role="alert">
          {error} <button onClick={() => void load()}>Retry</button>
        </p>
      )}
      {members && (
        <>
          <ul className="family-placements">
            {members.slice(0, limit).map((m) => (
              <li key={m.id}>
                <button onClick={() => onOpen(m.id)}>
                  {m.title} · {m.set}
                </button>
                {m.info && (
                  <details>
                    <summary>
                      {m.info.status} · {m.info.primary ?? "Unknown"}
                      {m.info.secondary.length
                        ? " + " + m.info.secondary.join(", ")
                        : ""}
                    </summary>
                    {m.info.identity && (
                      <p>
                        <strong>Check the destination</strong> ·{" "}
                        {m.info.identity}
                      </p>
                    )}
                    {m.info.primary && (
                      <small>
                        Suggested foundation · {m.info.prerequisites.join(", ")}
                      </small>
                    )}
                    <p>
                      {m.info.technique && (
                        <strong>{m.info.technique} · </strong>
                      )}
                      {m.info.insight}
                    </p>
                    {m.info.constraint && (
                      <p>Condition · {m.info.constraint}</p>
                    )}
                    {m.info.complexity && <p>{m.info.complexity}</p>}
                    <small>
                      {m.info.evidence} · {m.info.uncertainty}
                    </small>
                    {m.info.structure && <p>Structure · {m.info.structure}</p>}
                    {m.info.alternative && (
                      <p>Alternative · {m.info.alternative}</p>
                    )}
                    <small>
                      Linked exercise · {m.info.address} · {m.topic}
                    </small>
                  </details>
                )}
              </li>
            ))}
          </ul>
          {members.length > limit && (
            <button onClick={() => setLimit((size) => size + 12)}>
              Show more occurrences
            </button>
          )}
        </>
      )}
    </details>
  );
}

export function DsaInsights({
  onOpen,
  onInterview,
  onChallenge,
  revision = 0,
}: {
  onOpen: (id: string) => void;
  onInterview: () => void;
  onChallenge: (id: string) => void;
  revision?: number;
}) {
  const [snapshot, setSnapshot] = useState<DsaSnapshot>();
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [url, setUrl] = useState("");
  const [matches, setMatches] = useState<Match[]>();
  const [lookupError, setLookupError] = useState("");
  const serial = useRef(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    void api<DsaSnapshot>("/api/dsa-evidence/summary", {
      signal: controller.signal,
    })
      .then((s) => {
        if (!controller.signal.aborted) setSnapshot(s);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [refresh, revision]);
  async function lookup() {
    const token = ++serial.current;
    setMatches(undefined);
    setLookupError("");
    try {
      const address = new URL(url.trim());
      if (
        address.username ||
        address.password ||
        !["http:", "https:"].includes(address.protocol)
      )
        throw new Error("Paste a public problem URL.");
      address.search = "";
      address.hash = "";
      const data = await api<{ matches: Match[] }>(
        "/api/dsa-evidence/lookup?url=" + encodeURIComponent(address.href),
      );
      if (token === serial.current) setMatches(data.matches);
    } catch (e) {
      if (token === serial.current)
        setLookupError(e instanceof Error ? e.message : "Lookup unavailable.");
    }
  }
  const target = snapshot?.actions.find((a) => a.state !== "insufficient");
  useEffect(() => {
    const revisit = () => {
      if (document.visibilityState === "visible") setRefresh((r) => r + 1);
    };
    window.addEventListener("focus", revisit);
    return () => window.removeEventListener("focus", revisit);
  }, []);
  const count = snapshot
    ? Object.values(snapshot.calibration).reduce((a, b) => a + b, 0)
    : 0;
  return (
    <section className="dsa-insights" aria-label="DSA Intelligence overview">
      {error && (
        <p role="alert">
          {error}{" "}
          <button onClick={() => setRefresh((r) => r + 1)}>Retry</button>
        </p>
      )}
      {!snapshot && !error && <p role="status">Loading practice evidence…</p>}
      {snapshot && (
        <>
          <button
            className="secondary-btn"
            onClick={() => {
              location.hash = "dsa/mixed";
            }}
          >
            Open mixed practice
          </button>
          <div className="dsa-totals">
            {[
              [snapshot.total, "Tracked occurrences"],
              [snapshot.solved, "Marked solved"],
              [snapshot.independent, "Independent reports¹"],
              [snapshot.assisted, "Assisted reports¹"],
              [snapshot.due, "Scheduled through today"],
            ].map(([n, label]) => (
              <div key={label}>
                <strong>{n}</strong>
                <small>{label}</small>
              </div>
            ))}
          </div>
          <small>
            {snapshot.uniqueLinks} distinct provider addresses · Quick log on
            each placement · 10 contextual challenges and 23 mixed practice
            families. ¹Distinct occurrences with a learner report. A problem can
            appear in both groups.
          </small>
          {!target && (
            <p>
              Start with today’s study plan. Record an attempt on a challenge
              occurrence to get an evidence-based follow-up here.
            </p>
          )}
          {target && (
            <div className="java-recap">
              <strong>{target.title}</strong>
              <p>{target.reason}</p>
              <button
                className="secondary-btn"
                onClick={() =>
                  ["blind", "transfer"].includes(target.next)
                    ? onChallenge(target.id)
                    : onOpen(target.id)
                }
              >
                {["blind", "transfer"].includes(target.next)
                  ? "Open recommended challenge"
                  : "Open recommended workspace"}
              </button>
            </div>
          )}
          <button type="button" className="secondary-btn" onClick={onInterview}>
            Open timed DSA interview
          </button>
          <DsaFoundations/>
          <details>
            <summary>Recognition, retention and confidence</summary>
            <MixedReminder summary />
            <p>
              {snapshot.recognized} unassisted contextual checks passed ·{" "}
              {snapshot.delayed} qualifying delayed recalls ·{" "}
              {snapshot.transferred} linked transfer checks passed.
            </p>
            <dl className="dsa-totals">
              {Object.entries(ratings).map(([key, label]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>{snapshot.calibration[key as keyof typeof ratings]}</dd>
                </div>
              ))}
            </dl>
            <p>
              {count} rated first-pass answers.{" "}
              {count < 3
                ? "Insufficient evidence for a calibration trend."
                : snapshot.calibration.incorrectConfident
                  ? "Before the next confident answer, test the invariant on a counterexample."
                  : "Keep predicting before feedback to compare judgment across different patterns."}{" "}
              Hinted checks and replays are excluded.
            </p>
            <p>
              Interview readiness requires a separate assessment. These counts
              describe specific recorded checks.
            </p>
          </details>
          <details>
            <summary>Patterns to revisit</summary>
            {snapshot.actions.some(
              (a) => a.state === "needs-practice" && a.repeated,
            ) ? (
              snapshot.actions
                .filter((a) => a.state === "needs-practice" && a.repeated)
                .map((a) => (
                  <p key={a.id}>
                    <strong>{a.pattern}</strong> · {a.reason}{" "}
                    <button onClick={() => onOpen(a.id)}>{a.title}</button>
                  </p>
                ))
            ) : (
              <p>
                Insufficient repeated evidence to flag a pattern. A single
                missed check can still guide the next practice session.
              </p>
            )}
          </details>
          <details>
            <summary>Pattern knowledge map</summary>
            <p>
              {snapshot.coverage.reviewed} reviewed placements ·{" "}
              {snapshot.coverage.inferred} inferred from curriculum notes ·{" "}
              {snapshot.coverage.unverified} unverified. Families describe the
              linked exercise. Local titles can differ and a placement can
              appear in multiple families. Practice counts record attempts on
              mapped occurrences. Objective checks are available in the
              challenge lab.
            </p>
            <FamilyProblems name="Unverified" onOpen={onOpen} />
            <ul className="dsa-map">
              {snapshot.patterns.map((p) => (
                <li key={p.name}>
                  <strong>{p.name}</strong>
                  <small>
                    After {p.prerequisite} · {p.occurrences} mapped (
                    {p.reviewed} reviewed) ·{" "}
                    {p.practiced
                      ? p.practiced + " practiced"
                      : "No recorded practice"}
                  </small>
                  <PatternGuide family={p.name} onOpen={onOpen} />
                  {p.occurrences > 0 && (
                    <FamilyProblems name={p.name} onOpen={onOpen} />
                  )}
                </li>
              ))}
            </ul>
            <details>
              <summary>Coverage by curriculum topic</summary>
              <ul>
                {snapshot.topics.map((t) => (
                  <li key={t.set + t.name}>
                    {t.set} · {t.name} · {t.practiced} practiced /{" "}
                    {t.occurrences} tracked
                  </li>
                ))}
              </ul>
            </details>
            <p>
              Related theory ·{" "}
              <a href="#theory/java/java:equality">Hash keys and equality</a> ·{" "}
              <a href="#theory/java/java:collections">Choosing a collection</a>{" "}
              ·{" "}
              <a href="#theory/java/java:comparators">
                Ordering and priority queues
              </a>
            </p>
          </details>
          <details>
            <summary>Recent practice and improvement</summary>
            {!snapshot.recent.length && <p>No recorded attempts yet.</p>}
            <ul>
              {snapshot.recent.map((a, i) => (
                <li key={i}>
                  <button onClick={() => onOpen(a.id)}>{a.title}</button> ·{" "}
                  {a.outcome} · {new Date(a.at).toLocaleDateString()}
                </li>
              ))}
            </ul>
            <p>
              {snapshot.improvements.length
                ? "Latest independent reports following earlier assisted solves"
                : "Insufficient repeated evidence to show an assisted-to-independent change."}
            </p>
            {snapshot.improvements.map((a) => (
              <button key={a.id} onClick={() => onOpen(a.id)}>
                {a.title}
              </button>
            ))}
          </details>
        </>
      )}
      <details>
        <summary>Find my external practice problem</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void lookup();
          }}
        >
          <label>
            Problem URL
            <input
              type="url"
              required
              maxLength={2048}
              value={url}
              onChange={(e) => {
                serial.current++;
                setUrl(e.target.value);
                setMatches(undefined);
                setLookupError("");
              }}
              placeholder="https://leetcode.com/problems/…"
            />
          </label>
          <button className="secondary-btn">Find catalog matches</button>
        </form>
        <p>
          Choose the original occurrence, then record your attempt. Lookup
          searches your workspace only.
        </p>
        {lookupError && <p role="alert">{lookupError}</p>}
        {matches && (
          <div role="status">
            {matches.length
              ? matches.length + " matching occurrences"
              : "No catalog match. Use Add problem to create a custom entry or correct the URL."}
          </div>
        )}
        {matches?.map((m) => (
          <button key={m.id} onClick={() => onOpen(m.id)}>
            {m.title} · {m.set} · {m.topic}
          </button>
        ))}
      </details>
    </section>
  );
}
