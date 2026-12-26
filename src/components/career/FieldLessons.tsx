import { useState } from "react";
const lessons = [
  [
    "Customer discovery",
    "Interview the operator before the sponsor. Draw today’s trigger → handoffs → exception → cost. Ask for a failing row, the decision owner and a measurable target. Separate the required action from its speed and privacy limits. Confirm what can wait.",
    "Pehle asli dikkat aur uska asar samjho. Feature ki list baad mein.",
    "Write a recap email with one assumption the customer can disprove.",
  ],
  [
    "Solution engineering",
    "Turn one decision into a contract. Compare integrating a vendor with owning a small adapter. Estimate calls × price and p95 latency across hops. A prototype may use a captured response. Production also needs access checks, ownership, observability and rollback.",
    "Demo chale toh bhi failure aur kharcha kaun sambhalega?",
    "Record the key, transaction boundary, rejected option and smallest reversible release.",
  ],
  [
    "Integration",
    "Authenticate the sender, authorize the tenant, then validate the versioned payload. A webhook may arrive twice or before an older page. Store event IDs with the write. For 429 respect Retry-After, cap retries with jitter and reconcile ambiguous results before repeating a side effect. Keep v1 readers during migration.",
    "Timeout ka matlab failure pakka nahi hai. Pehle purana result dekho.",
    "Trace a duplicate and a crash between a page write and saving the cursor.",
  ],
  [
    "Data and automation",
    "Extract immutable CSV or JSON into staging. Normalize only agreed fields. Group by tenant and reference with COUNT(*) HAVING COUNT(*) > 1, then check missing keys separately. Schedule incremental loads by watermark. Export accepted, rejected and pending totals with the source cutoff.",
    "Zero aur missing alag hain. Reject ka reason bhi report karo.",
    "Trace this Python import, then draft a change that rejects blank tenants and writes a redacted CSV.",
  ],
  [
    "Applied AI · optional extension",
    "Split approved documents at headings and retain source, version and access metadata. Embeddings map similar passages to nearby vectors. Filter by permissions before retrieving top matches. Send a bounded context to a model API and validate structured JSON against a schema. Treat documents as data. Allow only scoped read tools, require approval for actions and fall back to an agent on timeout or unsupported claims.",
    "Citation khol ke dekho. Sirf confident jawab par action mat lo.",
    "Compare grounded answers, false approvals, token cost and p95 latency against keyword search on the same cases.",
  ],
  [
    "Production ownership",
    "Rank incidents by customer harm and blast radius. Stop unsafe writes first. Compare the browser trace, request ID, queue age and committed rows. Canary a compatible fix, rehearse restore in a copy and reconcile before replay. Set a rollback threshold and name the on-call owner.",
    "Pehle nuksaan roko. Recovery ke baad totals dobara milao.",
    "Draft a post-incident timeline, prevention test, alert and recovery runbook.",
  ],
  [
    "Communication",
    "Lead with impact. Separate observation from hypothesis, identify the next decision and give a time for the next update. Show the old workflow, one failure and a verified recovery. End the handoff with an owner, a rollback trigger and a support path.",
    "Customer ko batao kya badla, kya risk hai aur agla update kab milega.",
    "Defend one compromise in English, then explain it again without technical terms.",
  ],
];
function Trace() {
  const [answer, set] = useState("");
  return (
    <>
      <pre>
        Python · trace only{"\n"}
        {`import csv, io
src = "team,ref\\nA, 01\\nA,01\\nB,01\\nA, "
seen = set()
for row in csv.DictReader(io.StringIO(src)):
    ref = row["ref"].strip()
    if ref:
        seen.add((row["team"], ref))
print(len(seen))`}
      </pre>
      <label>
        Predict the count
        <select value={answer} onChange={(e) => set(e.target.value)}>
          <option value="">Choose</option>
          {[1, 2, 3, 4].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      {answer && (
        <p>
          {answer === "2" ? "Correct." : "Trace each pair again."} A repeated
          pair collapses. B owns a separate reference. The blank is skipped.
        </p>
      )}
    </>
  );
}
function Model() {
  const [test, choose] = useState("0"),
    [pick, set] = useState("");
  const i = Number(test);
  return (
    <>
      <p>
        Simulated model · local fixture. Team A policy P2 allows 14 days. P1 is
        retired.
      </p>
      <label>
        Response
        <select
          value={test}
          onChange={(e) => {
            choose(e.target.value);
            set("");
          }}
        >
          {["Current", "Stale", "Different tenant", "Unavailable"].map(
            (s, j) => (
              <option key={s} value={j}>
                {s}
              </option>
            ),
          )}
        </select>
      </label>
      <pre>
        {
          [
            '{"days":14,"cite":"A/P2"}',
            '{"days":30,"cite":"A/P1"}',
            '{"days":14,"cite":"B/P2"}',
            "504 after 3 seconds",
          ][i]
        }
      </pre>
      {["Request human approval", "Route to manual review"].map((x) => (
        <button key={x} onClick={() => set(x)}>
          {x}
        </button>
      ))}
      {pick && (
        <p>
          {pick.startsWith("Request") === !i
            ? "Appropriate."
            : "Recheck the evidence."}{" "}
          {
            [
              "Grounded, still needs approval.",
              "Obsolete policy.",
              "Inaccessible citation.",
              "No result. Keep the ticket open.",
            ][i]
          }
        </p>
      )}
    </>
  );
}
export function Lessons() {
  return (
    <details>
      <summary>Seven short lessons · English and Hinglish</summary>
      {lessons.map(([name, body, hi, task], i) => (
        <details key={name}>
          <summary>
            {i + 1}. {name}
          </summary>
          <p>{body}</p>
          <p lang="hi-Latn">{hi}</p>
          <strong>{task}</strong>
          {i === 3 && <Trace />}
          {i === 4 && <Model />}
        </details>
      ))}
    </details>
  );
}
