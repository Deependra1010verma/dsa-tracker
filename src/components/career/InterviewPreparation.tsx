import type { Milestone } from "../../api/career/studio";
import { useDraft } from "./shared";

const topics = [
  ["Introduction and career transition", "Describe your current scope and one transferable skill. Why this role and why now?"],
  ["Technical challenge and ownership", "Name a decision you made, a constraint you inherited and evidence for the result."],
  ["Failure, feedback and missed deadlines", "Explain when you raised the risk, what you changed, and what result or follow-up you can verify."],
  ["Conflict, collaboration and initiative", "Represent the other view fairly. Say what you tried, what the team chose and what you did next."],
  ["Production and customer communication", "State the impact in plain English. Distinguish what you observed, what you suspect and when you will update the customer."],
] as const;

export function InterviewPreparation() {
  const [rehearsal, setRehearsal] = useDraft("interview-rehearsal", "");
  return <details>
    <summary>Prepare an introduction or a STAR response</summary>
    <p>Use your own experience. A classroom or personal project is valid when you describe its scope honestly. Replace the bracketed fields in your response, and report an outcome only if you observed it.</p>
    <ol>{topics.map(([title, prompt])=><li key={title}><strong>{title}</strong><p>{prompt}</p></li>)}</ol>
    <p>Try this opening aloud. “I currently work on [your actual scope]. One example is [your decision and evidence]. I’m looking for [kind of work] because [reason grounded in that experience].”</p>
    <p>For STAR, name the situation and your task briefly. Spend most of your answer on your actions and the reason for them. Close with the observed result and what remains uncertain. Ask a listener to identify your contribution and the evidence behind it.</p>
    <p lang="hi-Latn">Situation aur apni zimmedari short rakho. Phir batao aapne khud kya kiya, kyun kiya, aur kya evidence mila. Outcome verify nahi hua toh seedha batao.</p>
    <div className="career-buttons">
      <button type="button" disabled={!!rehearsal.trim()} onClick={()=>setRehearsal("Current scope: [my responsibilities]\nExample: [my decision and evidence]\nNext role: [what I want to do and why]")}>Use introduction framework</button>
      <button type="button" disabled={!!rehearsal.trim()} onClick={()=>setRehearsal("Situation: [what happened]\nTask: [my responsibility]\nAction: [what I did and why]\nResult: [what I observed and what remains uncertain]")}>Use STAR framework</button>
    </div>
    <label htmlFor="interview-rehearsal">Rehearsal draft on this device</label>
    <textarea id="interview-rehearsal" value={rehearsal} rows={5} maxLength={5000} onChange={event=>setRehearsal(event.target.value)} />
    <p>This rehearsal is self-reviewed. Consider clarity, ownership, evidence and how well you answer a follow-up.</p>
  </details>;
}

export function ProjectDefenseEvidence({ project, stages }: { project: string; stages: readonly Milestone[] }) {
  const candidates=stages.filter(stage=>!stage.removed).flatMap(stage=>stage.artifacts.flatMap(artifact=>{
    const latest=artifact.versions.at(-1);
    return artifact.removed || !latest ? [] : [{stage, latest}];
  }));
  const evidence=candidates.sort((a,b)=>b.latest.at.localeCompare(a.latest.at)).slice(0,3);
  if(!evidence.length)return <p>Choose a real decision or test from your project when you explain your contribution.</p>;
  return <details>
    <summary>Use your saved project artifacts</summary>
    <p>Choose an item and describe what it actually shows. Keep private details in your workspace.</p>
    <ul>{evidence.map(({stage,latest})=><li key={latest.id}>
      <a href={"#career/projects/"+project+"/"+stage.id}>{latest.value.title || stage.spec.name}</a>
      {" · "+latest.value.kind}
      <p>{latest.value.kind==="Test report" || latest.value.kind==="Debugging record"
        ? "Which observed result ruled out your first explanation? What did the test leave unchecked?"
        : "Which constraint drove this decision? Name a change that would make you choose a different design."}</p>
    </li>)}</ul>
  </details>;
}
