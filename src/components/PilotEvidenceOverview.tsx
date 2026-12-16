import { lazy, Suspense, useEffect, useState } from "react";
import { mistakeCategories, type MistakeCategory } from "../api/attempt";
import type { PilotPractice } from "../api/practiceEvidence";
import { mistakeFollowUps } from "../utils/studyRecommendations";
import { api } from "../utils/storageUtils";

import { DsaInsights } from "./DsaInsights";

const ChallengeLab = lazy(() => import("./DsaChallengeLab").then(({ DsaChallengeLab }) => ({ default: DsaChallengeLab })));

export function PilotEvidenceOverview({ mode, onOpen, onInterview }: {
  mode?: "patterns" | "mistakes";
  onInterview: () => void;
  onOpen: (id: string, attempt?: string) => void;
}) {
  const [showChallenges, setShowChallenges] = useState(mode === "patterns");
  const [preferred,setPreferred]=useState<string>();
  const [summaryRevision,setSummaryRevision]=useState(0);
  const [filter, setFilter] = useState<MistakeCategory | "">("");
  const [occurrences, setOccurrences] = useState<PilotPractice[]>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (mode === "patterns") return;
    const controller = new AbortController();
    setError("");
    setOccurrences(undefined);
    void api<{ occurrences: PilotPractice[] }>("/api/dsa-evidence/pilot", { signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) setOccurrences(result.occurrences); })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "The evidence summary is unavailable.");
      });
    return () => controller.abort();
  }, [mode, retry]);

  const followUps = mistakeFollowUps(occurrences ?? []);
  const visible = filter ? followUps.filter(({ category }) => category === filter) : followUps;
  const reported = occurrences?.filter(({ reports }) => reports > 0).length ?? 0;
  const recommended = visible.find(({ attempts }) => attempts >= 2);

  return <>
      {mode !== "mistakes" && <>
      <DsaInsights onChallenge={id=>{setPreferred(id);setShowChallenges(true);}} onOpen={onOpen} onInterview={onInterview} revision={retry+summaryRevision}/>
      <details open={showChallenges} onToggle={(event) => {setShowChallenges(event.currentTarget.open); if (!event.currentTarget.open) {setPreferred(undefined);setRetry(v=>v+1);}}}>
        <summary>Mastery evidence and pattern challenges</summary>
        {showChallenges && <Suspense fallback={<p role="status">Opening pattern challenges…</p>}>
          <ChallengeLab key={preferred??"all"} preferred={preferred} onEvidenceChange={()=>setSummaryRevision(v=>v+1)} onOpenProblem={onOpen} />
        </Suspense>}
      </details>
      </>}
      {mode !== "patterns" && (error ? <p role="alert">{error} <button type="button" onClick={() => setRetry((value) => value + 1)}>Retry evidence summary</button></p> :
        !occurrences ? <p role="status">Loading attempt evidence…</p> : <>
          <p>{reported} of {occurrences.length} available pilot problems have a learner report.
            {reported < occurrences.length ? " The others have insufficient attempt evidence." : ""}</p>
          {!followUps.length ? <p>No confirmed mistake labels yet.</p> : <>
            <label>Filter confirmed mistakes
              <select value={filter} onChange={(event) => setFilter(event.target.value as MistakeCategory | "")}>
                <option value="">All categories</option>
                {followUps.map(({ category }) => <option value={category} key={category}>{mistakeCategories[category][0]}</option>)}
              </select>
            </label>
            {recommended && <aside className="java-recap">
              <strong>Suggested follow-up · {recommended.target.title}</strong>
              <p>{mistakeCategories[recommended.category][0]} was confirmed on {recommended.attempts} separate attempts.
                {" "}{mistakeCategories[recommended.category][1]}</p>
              <button type="button" className="secondary-btn" onClick={() => onOpen(recommended.target.id, recommended.target.mistakes.find(({ category }) => category === recommended.category)?.lastAttemptId)}>Open suggested practice</button>
            </aside>}
            <ul className="pilot-mistake-summary">{visible.map(({ category, attempts, occurrences: affected }) => <li key={category}>
              <strong>{mistakeCategories[category][0]}</strong>
              <p>{attempts} {attempts === 1 ? "confirmed attempt" : "confirmed attempts"} · {affected.length} {affected.length === 1 ? "problem" : "problems"}</p>
              {affected.map(({ id, title, mistakes }) => {
                const latest = mistakes.find((entry) => entry.category === category)!;
                return <div key={id}><button type="button" onClick={() => onOpen(id, latest.lastAttemptId)}>{title}</button>
                  <small> Latest confirmation · {new Date(latest.lastAt).toLocaleDateString()}</small></div>;
              })}
            </li>)}</ul>
          </>}
        </>)}
  </>;
}
