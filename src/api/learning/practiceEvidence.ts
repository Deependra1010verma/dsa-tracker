import { receiptTransfers } from "../boot/catalog.js";
import { jdbcPilot, jdbcTransfers } from "../persistence/catalog.js";
import {describeBoard,readBoard} from "./board.js";
import {inventory,studyKeys} from "./practiceCatalog.js";
import {exerciseFor} from "./lessons.js";
import {view as engineeringView} from "../engineering/service.js";
import {journey} from "./catalog.js";
import {indexEvidence} from "../knowledge/evidence.js";
import {interpret} from "../knowledge/reason.js";
import {topicProgress} from "./progress.js";
import {lessonQuestion,canonicalInterviewQuestion} from "./questionIds.js";
import {javaEqualityRef} from "./identity.js";
import {keyTasks,keyTask,labQuestion} from "./keyLab.js";
import {keyView,eligibleForRepair,repairState} from "./keyWork.js";
import {stages, assessedSkill} from "../theory/assessmentPolicy.js";
import {delay} from "../theory/javaPilot.js";
import {canRepair,caseFile} from "../theory/javaFeedback.js";
import {isPilotRef} from "../theory/javaPilot.js";
import {labOf} from "../engineering/contract.js";
import {questionFor} from "../interview/banks.js";
import {latestAnswers} from "../interview/record.js";
import {dsaInterviewRef} from "../interview/contract.js";
import type {Evidence} from "../tutor/engine.js";
import type {Session} from "../tutor/contract.js";
import type {Entry,Status} from "./hub.js";

// Project source receipts. No score, reference answer, draft, or unseen assessment body is authored here.
export function practiceEvidence(input:Evidence,tutor:Session[],now:Date,selected?:string,sql:import("./sql.js").SqlAttempt[]=[], progressByTopic?: Map<string,ReturnType<typeof topicProgress>>) {
  const ledger=indexEvidence(input,now);
  const status:Record<string,Status>=Object.create(null);
  const history:Entry[]=[];
  let unmapped=0;
  const info=(id:string)=>status[id]??={count:0};
  const annotations=new Map<string,Partial<Entry>>();
  const annotate=(source:string,response?:string,confidence?:string,explanation?:string)=>annotations.set(source,{response,confidence,explanation});
  function log(id:string,e:Entry) {
    if(!inventory.has(id)) {if(!id.includes("dsa:")) unmapped++;return;}
    if(selected===id) history.push(e);
    const s=info(id);
    s.seen=true;
    if(e.outcome==="Mismatch") s.incorrect=true;
    if(e.counted) {
      s.count++;
      if(!s.last || (e.at??"")>=s.last) {
        s.last=e.at;
        s.outcome=e.outcome;
        s.confidence=e.confidence;
      }
    }
    if(e.outcome==="Independent match" || e.outcome==="Delayed match") s.independent=true;
    if(e.outcome==="Delayed match") s.held=true;
  }
  for(const attempt of sql) log(attempt.id,{source:"sql/"+attempt.operation,at:attempt.at,
    outcome:"Ungraded",label:(attempt.id.startsWith("ui-")?"Frontend":attempt.id.startsWith("ops-")?"Delivery":attempt.id.startsWith("arch-")?"Architecture":attempt.id.startsWith("pattern-")?"Java design":attempt.id.startsWith("systems-")?"Systems":attempt.id.startsWith("boot35-")?"Spring":attempt.id.startsWith("orm66-")?"Hibernate":"PostgreSQL")+" · saved for self-review",counted:true,
    ...(selected===attempt.id?{response:attempt.id.startsWith("arch-") && attempt.id.endsWith("/write")?describeBoard(readBoard(attempt.answer)!):attempt.answer}:{})});
  function schedule(id:string,date:string|undefined,review?:string) {
    if(!date || !inventory.has(id)) return;
    const s=info(id);
    if(!s.due || s.due>date) {s.due=date;s.review=review;}
  }
  function gate(id:string,due:string|undefined,submitted:boolean) {
    if(submitted || !inventory.has(id)) return;
    if(!due) info(id).lock="Complete the earlier activity first.";
    else {
      schedule(id,due);
      if(Date.parse(due)>+now) info(id).lock="Available after the scheduled delay.";
    }
  }
  if (!selected) {
    const implementations = input.implementations ?? [];
    for(const [base, transfer] of [[jdbcPilot[0],jdbcTransfers],["web-transactions",receiptTransfers]] as const) {
      const original = implementations.find(row => row.id === base);
      const changed = implementations.find(row => row.id === transfer[0][0]);
      const retained = implementations.find(row => row.id === transfer[1][0]);
      if (!original?.passed) info(transfer[0][2]).lock = "Pass the original implementation first.";
      gate(transfer[1][2], changed?.designDue ? new Date(changed.designDue).toISOString() : undefined, !!retained?.designRetained);
    }
  }
  const keys=input.java.find(r=>r._id===javaEqualityRef);
  const work=keys?.keyWork??[];
  const repair=repairState(work,+now);
  const byRef=new Map(input.theory.map(row=>[row._id,row]));
  const complete:string[]=[];
  const receipts=[...(input.implementations??[]),...(input.sqlWork??[])];
  if(!selected) for(const t of journey.topics.values()) {
    const row=byRef.get(t.edition);
    const progress=topicProgress(t,row,keys??null,+now,receipts);
    progressByTopic?.set(t.id,progress);
    gate(t.edition+"/reassessment",progress.nextRecoveryAt,!!row?.pilot?.reassessment);
    gate(t.edition+"/retention",progress.retentionAt,!!row?.pilot?.retention);
    if (progress.needsReassessment) {
      const stage = stages.filter(s=>row?.pilot?.[s] && assessedSkill(t.edition,s,row.pilot[s]?.caseVersion))
        .sort((a,b)=>row!.pilot![a]!.at.localeCompare(row!.pilot![b]!.at)).at(-1);
      if (stage && inventory.has(t.edition+"/"+stage)) {
        const state = info(t.edition+"/"+stage);
        state.weak=true;
        if (progress.nextCheck) state.fresh=t.edition+"/"+progress.nextCheck;
        else state.review="#learn/topic/"+t.id+"/trace/reference";
      }
    }
    if(progress.complete) complete.push(t.id);
    const initial=row?.pilot?.initial;
    const id=t.edition+"/delayed";
    if(!initial || t.id==="java:equality" && repair.match && !row?.pilot?.delayed)
      info(id).lock=initial?"Use the changed follow-up in Key lab.":"Take the independent check first.";
    else gate(id,new Date(Date.parse(row?.pilot?.repair?.at??initial.at)+delay).toISOString(),!!row?.pilot?.delayed);
    const extra=t.edition+"/repair";
    if(inventory.has(extra) && !row?.pilot?.repair) {
      if(progress.freshCheck) {
        const source=t.edition+(row?.pilot?.delayed?"/delayed":"/initial");
        info(source).fresh=extra;
        info(source).weak=true;
      } else if (!canRepair(t.edition,row,+now)) info(extra).lock="Reserved for a missed or assisted check. Take any due follow-up first.";
    }
    if(row?.pilot?.repair && progress.repairExhausted) {
      const latest=row.pilot.delayed && row.pilot.delayed.at>row.pilot.repair.at ? id : extra;
      info(latest).exhausted=true;
      info(latest).weak=true;
    }
    if(progress.repairTask) {
      const fresh=labQuestion(progress.repairTask);
      const source=t.edition+(row?.pilot?.delayed?"/delayed":"/initial");
      info(source).fresh=fresh;
    }
    for(const concern of progress.concerns) for(const e of work) {
      if(keyTask(e.id)?.[2]!==concern.group || !["miss","assisted","revealed"].includes(e.verdict)) continue;
      const state=info(labQuestion(e.id));
      state.weak=true;
      if(concern.next) state.fresh=labQuestion(concern.next);
    }
    for(const concern of progress.concerns) for(const a of keys?.attempts??[]) {
      if(a.exerciseId!==concern.group || a.evidence!=="incorrect") continue;
      const state=info(lessonQuestion(javaEqualityRef,a.exerciseId,a.seed));
      state.weak=true;
      if(concern.next) state.fresh=labQuestion(concern.next);
    }
  }
  if(!selected) for(const [task] of keyTasks) {
    const view=keyView(task,keys??null,+now,eligibleForRepair(byRef.get("flow.keys@1"),+now,work));
    const s=info(labQuestion(task));
    if(view.locked) s.lock=view.locked;
    if(view.next && view.history.length && !["build","solo"].includes(task)) s.fresh=labQuestion(view.next);
  }
  if(repair.due && !repair.recall) schedule(labQuestion("recall"),new Date(repair.due).toISOString());
  if(!selected) for(const q of inventory.values()) {
    if(q.engine==="engineering" && q.variation==="changed case") {
      const w=byRef.get(q.family as keyof typeof import("../theory/contract.js").editions)?.lab;
      gate(q.id,w?.due,!!w?.return?.submitted);
    }
    if(q.engine==="visual" && q.variation==="changed case") {
      const v=input.theory.find(r=>r.visual?.edition===q.id.split("/")[0])?.visual;
      gate(q.id,v?.dueAt,!!v?.attempts.delayed?.submittedAt);
    }
  }
  for(const row of input.java) {
    for(const a of row.attempts) {
      const id=lessonQuestion(row._id,a.exerciseId,a.seed);
      if(selected===id) annotate(row._id+"/"+a.operationId,a.answer,undefined,
        exerciseFor(row._id,a.exerciseId,a.seed)?.explanation);
      if(row.nextReviewAttemptId===a.operationId) schedule(id,row.nextReviewAt??undefined,
        (row._id===javaEqualityRef?"#learn/topic/java:equality":"#learn/lesson/"+row._id)+"/Review/reference");
    }
    for(const e of row.keyWork??[]) {
      if(selected!==labQuestion(e.id)) continue;
      const view=keyView(e.id,row,+now,eligibleForRepair(byRef.get("flow.keys@1"),+now,work));
      const details=[view.options?.[e.choice??-1],view.reasons?.[e.reason??-1],e.text,e.result && "Local report · "+e.result+" · unverified",e.log,e.help && "Help reported"];
      annotate(row._id+"/"+e.operationId,details.filter(Boolean).join("\n"),undefined,view.feedback);
    }
  }
  for(const r of input.theory) {
    const ref=r._id;
    if(isPilotRef(ref) && r.pilot) for(const stage of stages) {
      const first=r.pilot[stage]?.first;
      if(!first) continue;
      const file=selected===ref+"/"+stage?caseFile(ref,stage,r,+now):undefined;
      annotate(ref+"/"+stage,file?.review?[file.prompt.outcomes[first.prediction],file.prompt.mechanisms[first.mechanism],first.explanation].join("\n"):undefined,
        ["Guessing","Fairly sure","Very sure"][first.before],file?.review?.detail);
    }
    const lab=labOf(ref);
    if(lab && r.lab) for(const stage of ["initial","return"] as const) {
      const e=r.lab[stage];
      if(!e) continue;
      const id=ref+"/"+stage;
      if(e.hint) log(id,{source:id+"/hint",outcome:"Assisted",label:"Diagnostic hint opened",at:e.hint,counted:false});
      if(selected===id && e.answer && e.submitted) {
        const describe=(a:Partial<NonNullable<typeof e.answer>>)=>[a.first,a.second,a.hypothesis,a.diagnosis,a.evidence,a.correction,a.tradeoff,a.test].filter(Boolean).join("\n");
        for(const [index,retry] of (e.practice??[]).entries())
          annotate(id+"/practice/"+index,describe(retry.response),retry.response.confidence);
        annotate(id,describe(e.answer),e.answer.confidence,
          engineeringView(lab,r,now,stage)?.review?.explanation);
      }
    }
    for(const attempt of Object.values(r.visual?.attempts??{}))
      if(attempt?.submittedAt) annotate(ref+"/"+attempt.id,attempt.answers.join("\n"));
    for(const [name,p] of Object.entries(r.predictions??{}))
      log(ref+"/predictions/"+name,{source:ref+"/"+name,at:p.at,label:"Episode prediction",outcome:"Practice",counted:true,response:"Choice "+(p.choice+1)});
    for(const [name,value] of Object.entries(r.recall??{})) if(value)
      log(ref+"/recall/"+name,{source:ref+"/"+name,label:"Latest episode writing · no submission timestamp",outcome:"Saved writing",counted:false,response:value});
  }
  for(const r of input.interviews) {
    if(!r.completion || r.content===dsaInterviewRef) continue;
    for(const a of (r.writes?latestAnswers(r).values():[])) {
      const q=questionFor(r.content,a.questionId);
      if(!q) {unmapped++;continue;}
      const id=canonicalInterviewQuestion(r.content,q);
      annotate(r._id+"/"+a.questionId,a.answer);
      if(selected===id) info(id).resume="#learn/interview/"+r.content+"/"+r._id+"/"+r.questionIds.indexOf(a.questionId);
    }
  }
  for(const r of input.career?.rounds??[]) for(const key of r.ids) {
    const d=r.defense;
    const id=d?(d.external?"external/v1/":"decision/v1/")+key:key;
    if(!inventory.has(id)) {if(!key.startsWith("dsa:")) unmapped++;continue;}
    const source=r.id+"/"+key;
    const a=r.answers[key];
    const route="#career/interviews/round/"+r.id+"/"+r.ids.indexOf(key);
    if(!r.finished) info(id).resume=route;
    if(d) {
      if(!r.finished) continue;
      for(const [name,v] of [["Decision",a],["Implementation",d.external?.run],["Follow-up",d.follow]] as const)
        if(v) annotate(source+"/"+name,v.text,v.confidence);
      if(ledger.get(key)?.reminders.some(m=>m.id==="defense/"+r.id)) schedule(id,r.finished,route);
    } else {
      if(a) annotate(source,[a.text,r.followups[key],r.reviews[key]].filter(Boolean).join("\n"),a.confidence);
      if(r.hints.includes(key)) log(id,{source:source+"/hint",outcome:"Assisted",label:"Interview hint requested",counted:false});
    }
  }
  for(const row of ledger.values()) {
    const issue=interpret(row,now).concern;
    for(const event of row.events) {
      const id=event.questionId;
      if(!id || id.includes("dsa:")) continue;
      const counted=!(event.kind==="Exposure" || event.kind==="Revision" || event.label.endsWith(" · hint"));
      const data=annotations.get(event.source);
      log(id,{source:event.source,at:event.at,outcome:event.kind,label:event.label,counted,
        ...(counted?data:{})});
      if(!inventory.has(id)) continue;
      if(issue===event || event.kind==="Mismatch" && !row.events.some(e=>e.scope===event.scope && (e.at??"")>(event.at??"") &&
        (e.resolvedByFreshPractice || e.kind==="Independent match" || e.kind==="Delayed match"))) info(id).weak=true;
    }
  }
  const question=selected && inventory.get(selected);
  if(question) {
    const keys=studyKeys(question);
    for(const session of tutor) for(const item of session.items) {
      if(item.state!=="done" || !keys.includes(item.key)) continue;
      history.push({source:session._id+"/"+item.key,at:item.at,outcome:"Tutor",label:"Related study step · ungraded",counted:false});
    }
  }
  if(!selected) {
    const unused=new Map<string,string>();
    for(const item of inventory.values()) {
      if(item.engine==="lesson" && !item.id.includes("/implement-") && !status[item.id]?.seen && !unused.has(item.family)) unused.set(item.family,item.id);
    }
    for(const [id,s] of Object.entries(status)) {
      const q=inventory.get(id);
      if(q?.engine==="lesson" && s.count && !s.fresh) s.fresh=unused.get(q.family);
    }
  }
  return {status,complete,unmapped,now:+now,history:history.sort((a,b)=>(b.at??"").localeCompare(a.at??""))};
}
