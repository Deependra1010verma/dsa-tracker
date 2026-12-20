import { isDeepStrictEqual } from "node:util";
import { caseFile } from "../theory/javaFeedback.js";
import type { Progress } from "../theory/contract.js";
import { delay } from "../theory/javaPilot.js";
import { isReviewOperationId } from "../reviewOutcome.js";
import { javaEqualityRef } from "./identity.js";
import { cases, programs } from "./keyFeedback.js";
import { keyTask, keyTasks, type KeyEvent, type KeyInput, type KeyView, type TaskId } from "./keyLab.js";
import { LearningError, type LearningRecord } from "./record.js";

const isBuild=(id:TaskId)=>id==="build" || id==="solo";
const family=(id:TaskId)=>keyTask(id)![2];
function sameCase(events:KeyEvent[],id:TaskId) {return events.filter(e=>e.id===id);}
export function fresh(events:KeyEvent[],group:string) {
  return keyTasks.find(([id,,,kind])=>family(id)===group && id!=="recall" && kind!=="coding" && !events.some(e=>e.id===id))?.[0];
}
export function repairState(events:KeyEvent[],now:number) {
  const live=events.filter(e=>Date.parse(e.at)<=now);
  const match=live.filter(e=>(e.id==="claim" || e.id==="adjust") && e.verdict==="independent").at(-1);
  const due=match && Date.parse(match.at)+delay;
  const recall=live.find(e=>e.id==="recall" && e.kind==="answer");
  return {match,due,recall,ready:!!due && now>=due && !recall,retained:!!due && !!recall && Date.parse(recall.at)>=due && recall.verdict==="independent"};
}
function locked(id:TaskId,events:KeyEvent[],now:number,missed:boolean) {
  if (id==="recall") {
    const {due}=repairState(events,now);
    if (!due || now<due) return "A new follow-up opens seven days after an independent repair.";
  } else if (family(id)==="flow.keys@1" && !missed && !events.some(e=>e.id===id))
    return "This repair is reserved for a missed or assisted independent check.";
}
function evaluate(input:KeyInput,events:KeyEvent[],at:string):KeyEvent {
  const {id,kind,text,choice,reason,help,result,log}=input;
  const prior=sameCase(events,id);
  const valid=(keys:string[])=>Object.keys(input).every(k=>["id","kind","operationId",...keys].includes(k));
  const canHelp=prior.every(e=>e.kind==="hint");
  if (kind==="hint" && canHelp && valid([]) && prior.filter(e=>e.kind==="hint").length<2)
    return {...input,at,verdict:"hint"};
  if (kind==="reveal" && canHelp && valid([]) && family(id)!=="flow.keys@1")
    return {...input,at,verdict:"revealed"};
  if (typeof text==="string" && text.trim() && text.length<=8000 && typeof help==="boolean") {
    if (kind==="report" && isBuild(id) && valid(["text","help","log","result"]) &&
      (result==="passed" || result==="failed" || result==="not-run") && typeof log==="string" && log.length<=1500 && log.trim())
      return {...input,at,verdict:"reported"};
    if (kind==="answer" && !isBuild(id) && valid(["text","help","choice","reason"]) &&
      typeof choice==="number" && typeof reason==="number" && cases[id].options[choice] && cases[id].reasons[reason]) {
      const [answer,mechanism]=cases[id].key;
      const matched=answer===choice && reason===mechanism;
      return {...input,at,matched,verdict:prior.some(e=>e.kind==="answer") ? "repeat" :
        prior.length || help ? "assisted" : matched ? "independent" : "miss"};
    }
  }
  throw new LearningError("Check the response, explanation or available hints.",400);
}
// A saved assessment cannot predate the protected miss which opened its repair.
export function eligibleForRepair(record:Progress|undefined,now:number,events:KeyEvent[]=[]) {
  if (record?._id!=="flow.keys@1") return false;
  const {match}=repairState(events,now);
  return (["initial","delayed"] as const).some(stage=>{
    const attempt=record.pilot?.[stage];
    if (!attempt || !(Date.parse(attempt.at)<=now) || match && match.at>=attempt.at) return false;
    const check=caseFile("flow.keys@1",stage,record,now)?.review;
    return !!check && (attempt.first.assisted || !check.outcome || !check.reason);
  });
}
export function validKeyWork(row:LearningRecord,record?:Progress) {
  if (row.keyWork===undefined) return true;
  if (row._id!==javaEqualityRef || !Array.isArray(row.keyWork) || !row.keyWork.length || row.keyWork.length>180) return false;
  const seen=new Set([...row.attempts,...row.reviews].map(a=>a.operationId));
  const prior:KeyEvent[]=[];
  try {
    for(const e of row.keyWork) {
      const {at,verdict:_v,matched:_m,...input}=e;
      if (!keyTask(input.id) || !isReviewOperationId(input.operationId) || seen.has(input.operationId) ||
        new Date(at).toISOString()!==at || at<(prior.at(-1)?.at ?? "") || locked(input.id,prior,Date.parse(at),eligibleForRepair(record,Date.parse(at),prior)) ||
        !isDeepStrictEqual(e,evaluate(input,prior,at))) return false;
      seen.add(input.operationId);
      prior.push(e);
    }
    return true;
  } catch {return false;}
}
export function recordKeyWork(current:LearningRecord|null,input:KeyInput,expected:number,now:number,missed:boolean):LearningRecord {
  if (!input || !keyTask(input.id) || !isReviewOperationId(input.operationId))
    throw new LearningError("Unknown practice activity.",400);
  const row:LearningRecord=current ?? {_id:javaEqualityRef,version:0,attempts:[],reviews:[],nextReviewAt:null,nextReviewAttemptId:null};
  const events=row.keyWork ?? [];
  const prior=events.find(e=>e.operationId===input.operationId);
  if (prior) {
    const {at:_at,verdict:_v,matched:_m,...saved}=prior;
    if (isDeepStrictEqual(saved,input)) return row;
    throw new LearningError("This operation was already used.",409);
  }
  if (row._id!==javaEqualityRef || expected!==row.version || [...row.attempts,...row.reviews].some(e=>e.operationId===input.operationId))
    throw new LearningError("Saved work changed. Refresh and compare your draft.",409);
  const blocked=locked(input.id,events,now,missed);
  if (blocked) throw new LearningError(blocked,409);
  if (events.length>=180 || Date.parse(events.at(-1)?.at ?? "")>now)
    throw new LearningError("Cannot append another entry. Saved history is unchanged.",409);
  return {...row,version:row.version+1,keyWork:[...events,evaluate(input,events,new Date(now).toISOString())]};
}
export function keyView(id:TaskId,row:LearningRecord|null,now:number,missed:boolean):KeyView {
  const events=row?.keyWork ?? [];
  const history=sameCase(events,id);
  const blocked=locked(id,events,now,missed);
  const base={version:row?.version ?? 0,history,hints:[],exhausted:false};
  if (blocked) return {...base,prompt:"",locked:blocked};
  const task=isBuild(id)?programs[id]:cases[id];
  const last=history.filter(e=>e.kind!=="hint").at(-1);
  const hints=task.hints.slice(0,history.filter(e=>e.kind==="hint").length);
  const common={...base,prompt:task.prompt,hints,feedback:last?task.feedback:undefined};
  if ("starter" in task) return {...common,code:task.starter,defect:id==="build" ? programs.build.broken : undefined,solution:last?task.solution:undefined,next:id==="build"?"solo":"range"};
  const {match,due}=repairState(events,now);
  const first=history.find(e=>e.kind==="answer");
  const passed=first?.verdict==="independent" || (!!last && id!=="recall" && events.some(e=>
    e.verdict==="independent" && family(e.id)===family(id) && e.at>=(first?.at??last.at)));
  const next=!!last && !passed && id!=="recall" && (family(id)!=="flow.keys@1" || missed) ? fresh(events,family(id)) : undefined;
  const correction=last && (last.choice!==task.key[0] ? "Revisit the outcome. " : last.reason!==task.key[1] ? "Revisit the mechanism. " : "");
  const group=family(id);
  const prerequisite=["compare-identity","hash-contract","debug-customer"].includes(group)?"oop:object-contracts":"java:collections";
  return {...common,options:task.options,reasons:task.reasons,code:task.code,next,
    exhausted:!!last && !passed && !next,prerequisite:last && !passed?prerequisite:undefined,
    correction:last ? correction+task.options[task.key[0]]+" · "+task.reasons[task.key[1]] : undefined,
    due:match?.id===id && due && now<due ? new Date(due).toISOString():undefined};
}
