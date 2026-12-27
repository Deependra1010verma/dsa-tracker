import workshop from "../../learning/exercises/receipt_import.py?raw";
import { assistantCases, compareRetrieval, disposition, summarizeAssistant, visiblePolicies } from "../../learning/supportAssistant";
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
    "Turn one decision into a contract. Compare integrating a vendor with owning a small adapter. Estimate request costs and instrument latency across hops. Measure the end-to-end p95 from full request observations. A prototype may use a captured response. Production also needs access checks, ownership, observability and rollback.",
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
function PythonWorkshop() {
  return <details>
    <summary>Run the receipt import workshop locally</summary>
    <ol>
      <li>Trace a Python loop and function first. Indentation defines blocks, <code>None</code> represents missing data, and assignment can share mutable objects. Use lists for rows, dictionaries for field lookups, sets for unique values and a tuple for a stable tenant/reference key.</li>
      <li>Download the standard-library script and run <code>python3 receipt_import.py --self-test</code>. Split a normalization function into its own module, then use <code>venv</code> before adding any external dependency. The supplied run needs no package install.</li>
      <li>Run the synthetic CSV and JSON examples. Follow <code>with</code> for file closing, dictionary lookups for field validation and a list comprehension to extract rejected rows. Keep references as strings and money in integer cents.</li>
      <li>Change the script to accept a saved local API response object containing <code>items</code> and <code>nextCursor</code>. Decide whether to reject bad pages or keep accepted rows. Test a missing cursor, a duplicate and a transport error from a fake client. Add a redacted report to the engagement evidence.</li>
    </ol>
    <p lang="hi-Latn">Pehle ek row normalize karo. Phir tenant aur reference se duplicate check karo, aur jo reject hua uska reason alag rakho.</p>
    <p>The workspace displays traces. Run this exercise with your local Python 3.9 or later and record the actual command and result in your own notes.</p>
    <a download="receipt_import.py" href={"data:text/x-python;charset=utf-8,"+encodeURIComponent(workshop)}>Download the Python workshop</a>
  </details>;
}

function Model() {
  const [test, choose] = useState("0");
  const [pick, set] = useState("");
  const [evidence, showEvidence] = useState(false);
  const sample=assistantCases[Number(test)];
  const judge=pick ? disposition(sample) : undefined;
  const stats=summarizeAssistant();
  const retrieval=compareRetrieval(sample);
  const labels=["Current","Stale","Different tenant","Missing evidence","Conflicting policies","Incorrect answer","Invalid shape","Unavailable"];
  return <>
    <p>Deterministic policy-assistant simulation using synthetic documents and captured drafts. Requests do not call a model or perform actions.</p>
    <label htmlFor="assistant-response">Response</label>
    <select id="assistant-response" value={test} onChange={e=>{choose(e.target.value);set("");showEvidence(false);}}>
        {labels.map((label,index)=><option key={label} value={index}>{label}</option>)}
    </select>
    <p>{sample.question}</p>
    <pre>{sample.raw}</pre>
    <button type="button" aria-expanded={evidence} onClick={()=>showEvidence(!evidence)}>{evidence?"Hide source evidence":"Inspect source evidence"}</button>
    {evidence && <ol>{visiblePolicies(sample).length ? visiblePolicies(sample).map(row=>
      <li key={row.id}>{row.id} · {row.title} · {row.days} days</li>) : <li>No permitted current result.</li>}</ol>}
    <p><button type="button" onClick={()=>set("approval")}>Request human approval</button>{" "}
      <button type="button" onClick={()=>set("manual")}>Route to manual review</button></p>
    {judge && <p role="status">{pick===judge.decision ? "Appropriate." : "Recheck the evidence."} {judge.reason}</p>}
    <details><summary>Evaluate retrieval and answer quality</summary>
      <p>Compare an exact keyword baseline with permission-filtered retrieval. A search for “returns” can find old P1 or another tenant before relevant P2 if ranking ignores access and versions. Apply access and current-version filters before similarity scoring. Count appropriate abstentions, unsupported answers and false approvals separately.</p>
      <p>For the selected case, keyword matches after filtering {retrieval.keyword.join(", ")||"none"}.
        Synthetic vector matches {retrieval.vector.join(", ")||"none"}.
        {retrieval.relevant ? " The relevant current source is "+retrieval.relevant+"." : " There is no single relevant current source."}
        Compare hit at one and whether a conflict needs a human decision.</p>
      <p>Use a fixed corpus split into sections with owner, source version and effective date. A model API predicts tokens from the supplied context. Its context budget includes instructions, retrieved passages and output. Similarity retrieves candidates and does not prove their claims. Treat retrieved text as data, verify citations and permit only scoped read tools before human approval.</p>
      <p>The deterministic decision rule matches {stats.correct} of {stats.total} labeled fixtures with {stats.falseApprovals} false approvals. Fixture p95 is {stats.p95} ms using nearest rank. For a real integration, measure upstream and retrieval timing, record input and output tokens separately and apply the corresponding prices. Omit secrets, minimize customer fields and fall back to a human when evidence conflicts or the deadline expires.</p>
      <p lang="hi-Latn">Access check pehle, search baad mein. Source purana ya conflicting ho toh answer approve mat karo. Customer ko batao ki manual review kyun chahiye.</p>
    </details>
  </>;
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
          {i === 3 && <><Trace /><PythonWorkshop /></>}
          {i === 4 && <Model />}
        </details>
      ))}
    </details>
  );
}
