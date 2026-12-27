import {caseVersion, assessedSkill} from "../src/api/theory/assessmentPolicy";
import {revisedCase} from "../src/api/theory/reassessment";
import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {journey} from "../src/api/learning/catalog";
import {inventory} from "../src/api/learning/practiceCatalog";
import {practiceEvidence} from "../src/api/learning/practiceEvidence";
import {topicProgress} from "../src/api/learning/progress";
import {caseFile} from "../src/api/theory/javaFeedback";
import {delay} from "../src/api/theory/javaPilot";
import {probes} from "../src/api/theory/repairFeedback";
import {applyProgress} from "../src/api/theory/progress";
import {validProgress,type Progress} from "../src/api/theory/contract";
import {makeBackup,decodeBackup,type Rows} from "../src/api/backup";

const start=Date.UTC(2026,9,1);
const scenarios=Object.keys(probes);
test("all 248 independent repair tracks require a first miss or help, a new unaided pair and full delayed interval",()=>{
  assert.equal(scenarios.length,248);
  for(const id of scenarios) {
    const t=journey.topics.get(id)!,ref=t.edition;
    const attempt=(row:Progress|null,stage:"initial"|"delayed"|"repair",pair:number[],at:number,assisted=false)=>
      applyProgress(ref,row,{operation:randomUUID(),expected:row?.revision??null,change:{transfer:{stage,...(caseVersion(ref,stage)?{caseVersion:2 as const}:{}),first:{
        prediction:pair[0],mechanism:pair[1],explanation:"reason",before:1,assisted,
      }}}},new Date(at));
    const pair=caseVersion(ref,"repair")?revisedCase(ref,"repair")!.key:probes[id].key;
    const aligned = !!assessedSkill(ref,"repair",caseVersion(ref,"repair"));
    assert.equal(caseFile(ref,"repair",null,start),undefined);
    assert.equal(attempt(null,"repair",pair,start),null);
    const row=attempt(null,"initial",[0,1],start,true)!;
    const open=caseFile(ref,"repair",row,start)!;
    assert.ok(open && !open.review && !open.saved,id);
    assert.ok(!JSON.stringify(inventory.get(ref+"/repair")).includes(open.prompt.question));
    assert.equal(topicProgress(t,row,null,start).freshCheck,aligned ? true : undefined);
    const bad=attempt(row,"repair",[pair[0],(pair[1]+1)%3],start+1)!;
    assert.ok(topicProgress(t,bad,null,start+1).repairExhausted);
    assert.ok(!topicProgress(t,bad,null,start+1).complete);
    assert.equal(attempt(bad,"repair",pair,start+2),null);
    const helped=attempt(row,"repair",pair,start+1,true)!;
    assert.equal(topicProgress(t,helped,null,start+1).complete,false);
    const fixed=attempt(row,"repair",pair,start+1)!;
    assert.ok(validProgress(fixed),id);
    const progress=topicProgress(t,fixed,null,start+1);
    assert.ok(!progress.complete && !progress.masteryEvidence,id);
    assert.equal(progress.conceptual,aligned,id);
    assert.deepEqual(fixed.pilot!.initial,row.pilot!.initial);
    assert.equal(caseFile(ref,"delayed",fixed,start+delay),undefined);
    assert.equal(attempt(fixed,"delayed",pair,start+delay),null);
    const due=start+delay+1;
    const follow=caseFile(ref,"delayed",fixed,due)!;
    assert.notEqual(follow.prompt.question,open.prompt.question);
    const all=Array.from({length:9},(_,i)=>attempt(fixed,"delayed",[i%3,Math.floor(i/3)],due)!);
    assert.equal(all.filter(r=>topicProgress(t,r,null,due).masteryEvidence).length,aligned&&assessedSkill(ref,"delayed",caseVersion(ref,"delayed"))?1:0,id);
    assert.equal(topicProgress(t,row,null,due).repairExhausted,false);
    assert.equal(attempt(row,"repair",pair,due),null);
    const lateMiss=attempt(row,"delayed",pair,due,true)!;
    const lateFix=attempt(lateMiss,"repair",pair,due+1)!;
    assert.ok(!topicProgress(t,lateFix,null,due+1).complete);
    assert.equal(topicProgress(t,lateFix,null,due+1).masteryEvidence,false);
    const helpedRecall=attempt(fixed,"delayed",pair,due,true)!;
    const history=practiceEvidence({java:[],interviews:[],problems:[],theory:[helpedRecall],preferences:null},[],new Date(due));
    assert.ok(history.status[ref+"/delayed"].exhausted && history.status[ref+"/delayed"].weak,id);
    assert.ok(!history.status[ref+"/repair"].weak);
    const result=practiceEvidence({java:[],interviews:[],problems:[],theory:[fixed],preferences:null},[],new Date(start+2));
    assert.equal(!!result.status[ref+"/repair"].independent,aligned);
    assert.equal(result.status[ref+"/delayed"].due,new Date(due).toISOString());
    assert.equal(result.status[ref+"/initial"].count,1);
    assert.equal(!!result.status[ref+"/initial"].weak,!aligned);
  }
});
test("v5 replays exact Java repair history and rejects orphaned repairs",()=>{
  const t=journey.topics.get("java:atomicity")!;
  const first={prediction:0,mechanism:0,before:0,explanation:"Reason",assisted:true};
  const initial=applyProgress(t.edition,null,{expected:null,operation:randomUUID(),change:{transfer:{stage:"initial",first}}},new Date(start))!;
  const row=applyProgress(t.edition,initial,{expected:initial.revision,operation:randomUUID(),change:{transfer:{stage:"repair",caseVersion:caseVersion(t.edition,"repair"),first}}},new Date(start+1))!;
  const rows={topics:[],problems:[],notes:[],archives:[],activities:[],tutor:[],preferences:[],learning:[],interviews:[],theory:[row]} as unknown as Rows;
  const file=makeBackup(rows,"memory");
  assert.ok(file.features?.includes("java-repair-v1"));
  assert.deepEqual(decodeBackup(file,"memory").theory,[row]);
  row.pilot!.repair!.at=new Date(start-1).toISOString();
  assert.throws(()=>makeBackup(rows,"memory"));
});
