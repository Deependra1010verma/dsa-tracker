import { receiptTransfers } from "../boot/catalog.js";
import { jdbcPilot, jdbcTransfers } from "../persistence/catalog.js";
import { advancedJavaPilots } from "./advancedJavaPractice.js";
import { foundationPilots } from "./javaFoundations.js";
import {machineFor} from "../career/machineIndex.js";
import {sqlSteps} from "./sql.js";
import { journey } from "./catalog.js";
import { questionIndex } from "./questions.js";
import { isLearningReference } from "./identity.js";
import { exerciseFor } from "./lessons.js";
import { keyTasks,labQuestion,labPath } from "./keyLab.js";
import { defenseCases } from "../career/defense.js";
import { externalCases } from "../career/external.js";
import { bank } from "../career/domain.js";
import { nodes } from "../knowledge/catalog.js";
import { assessedConcept,episodeMap } from "../knowledge/episodes.js";
import { cases } from "../engineering/cases.js";
import { labOf } from "../engineering/contract.js";
import { editions,recallEdition,type EpisodeRef } from "../theory/contract.js";
import { activities,visualEdition } from "../theory/visualRecall.js";
import { capstoneRef,coreCapstoneRef } from "../interview/contract.js";
import type { Item } from "./hub.js";

// This allowlist is also used to validate saved session references. Never serialize a bank item.
export const canonical=questionIndex(journey.topics);
export const inventory=new Map<string,Item>();
const roles=["Backend Software Engineer","Product-company Software Engineer"];
const sizes:Record<string,number>={assessment:8,debugging:8,coding:25,application:10,interview:5,revision:4};
function add(item:Item) {
  if (inventory.has(item.id) || !nodes.has(item.topic)) throw Error("Invalid practice mapping "+item.id);
  inventory.set(item.id,item);
}
export const careerRoute=(key:string)=>"#career/interviews/practice/"+key;
const foundations = new Map([...foundationPilots,...advancedJavaPilots].map(item=>[String(item[2]),item]));
const keyIds=new Map(keyTasks.map(t=>[labQuestion(t[0]),t]));
const numbers=new Map<string,number>();
for(const q of new Set(canonical.values())) {
  const {id,family,topic,kind,level,variation}=q;
  const t=journey.topics.get(topic)!;
  const item={id,family,topic,kind,level,variation,roles:q.roles,minutes:sizes[kind]??4,
    ...(q.prerequisites.length > t.prereqs.length ? {prerequisites:q.prerequisites} : {}),
    ...(q.company?{company:q.company}:{})};
  const key=keyIds.get(id);
  const lab=labOf(family);
  const [ref]=family.split("/");
  const foundation = foundations.get(id);
  const jdbc = [jdbcPilot,...jdbcTransfers].find(row=>row[2]===id);
  const receipt = receiptTransfers.find(row=>row[2]===id);
  if(receipt) add({...item,engine:"spring",title:receipt[3],route:"#learn/topic/spring:transactions/overview/reference"});
  else if (jdbc) add({...item, engine:"orm", title:jdbc[3],route:"#learn/topic/db:transactions/overview/reference"});
  else if (foundation) add({...item,engine:foundation[0].startsWith("foundation-")?"foundation":"java-practical",title:foundation[3],route:"#learn/topic/"+topic+"/"+foundation[0]+"/reference"});
  else if(/^(pg17|orm66|boot35|systems|pattern|arch|ops|ui)-/.test(family)) {
    const task=sqlSteps(topic).find(s=>s.question===id)!;
    add({...item,engine:family.startsWith("ui-")?"frontend":family.startsWith("ops-")?"delivery":family.startsWith("arch-")?"architecture":family.startsWith("pattern-")?"pattern":family.startsWith("systems-")?"systems":family.startsWith("boot35-")?"spring":family.startsWith("orm66-")?"orm":"sql",title:task.label,route:"#learn/topic/"+topic+"/"+task.step+"/reference"});
  } else if (key) add({...item,engine:"key",title:key[1],route:labPath+key[0]+"/reference"});
  else if (isLearningReference(ref)) {
    const activity=id.split("/")[1];
    const question=exerciseFor(ref,activity,Number(q.variant))!;
    add({...item,engine:"lesson",title:question.title+(Number(q.variant)?" · seed "+q.variant:""),
      aliases:q.interviewAliases.length?q.interviewAliases:undefined,
      route:(ref==="java-equality@1"?"#learn/topic/java:equality":"#learn/lesson/"+ref)+"/Practice/"+activity+"/"+q.variant+"/reference"});
  } else if (ref===capstoneRef || ref===coreCapstoneRef) {
    const n=(numbers.get(family)??0)+1;
    numbers.set(family,n);
    add({...item,engine:"interview",title:t.title+" · "+(variation==="follow-up"?"Follow-up":"Interview item")+" "+n,
      route:"#learn/interview/"+ref});
  } else if (lab) {
    const c=cases[lab], follow=q.variant==="return";
    add({...item,engine:"engineering",level:c.level==="Advanced"?"advanced":"practical",kind:"engineering",minutes:c.minutes,
      title:c.initial.title+(follow?" · changed case":""),prerequisites:c.requires,route:"#engineering/"+lab+(follow?"/return":"")});
  } else if (family===t.edition) {
    const follow=q.variant==="delayed";
    add({...item,engine:"transfer",title:q.variant==="repair"?"Fresh independent case":follow?"Delayed check":"Independent check",
      route:"#learn/topic/"+topic+"/transfer"+(q.variant==="repair"?"/repair":follow?"/delayed":"")+"/reference"});
  } else if(id.startsWith("external/v1/")) {
    add({...item,engine:"external",minutes:machineFor(topic)?.minutes??45,title:externalCases.find(c=>c.key===topic)!.area,
      route:"#career/interviews/external/"+topic});
  } else {
    const source=bank.get(id)!;
    add({...item,engine:"career",title:source.kind==="public-practice"?source.prompt:
      id==="hld:case-export"?"System design · export service":"Object design · lending desk",route:careerRoute(id)});
  }
}
for(const [id,q] of bank) {
  if(inventory.has(id)) continue;
  if(!/^(project|behavior):/.test(id)) throw Error("Unmapped career question "+id);
  add({id,topic:id,family:id,title:nodes.get(id)!.name,kind:"interview",engine:"career",level:q.level==="advanced"?"advanced":"practical",
    variation:"original",minutes:6,roles,route:careerRoute(id)});
}
for(const {key,area} of defenseCases) {
  if(key.startsWith("dsa:")) continue;
  const id="decision/v1/"+key;
  add({id,family:id,topic:key,kind:"application",level:"advanced",title:area+" · decision",engine:"decision",
    variation:"original",roles,minutes:15,route:"#career/interviews/decision/"+key});
}
for(const ref of Object.keys(editions) as EpisodeRef[]) {
  const [path,topic]=episodeMap[ref];
  if(!topic) continue;
  const edition=recallEdition(ref);
  if(edition) for(const task of activities) {
    if(task==="delayed" && edition!==visualEdition) continue;
    const target=assessedConcept(ref,task);
    const follow=task==="delayed";
    add({id:edition+"/"+task,family:edition+"/"+(follow?"diagram":task),topic:target,
      kind:task==="interview"?"interview":"revision",level:journey.topics.get(target)!.level,
      title:journey.topics.get(target)!.title+" · visual "+(follow?"follow-up":task),engine:"visual",
      variation:follow?"changed case":"original",minutes:6,roles,
      route:"#theory/recall/"+(path==="journey"?"":path+"/")+task});
  }
  for(const part of ["predictions","recall"] as const) for (const name of editions[ref][part]) {
    const id=ref+"/"+part+"/"+name;
    add({id,family:id,topic,title:journey.topics.get(topic)!.title+" · "+name.replaceAll("-"," "),
      kind:part==="recall"?"revision":"prediction",level:journey.topics.get(topic)!.level,
      engine:"episode",variation:"original",roles,minutes:8,route:"#theory/"+path});
  }
}
export const standaloneTopics=[...nodes.values()].filter(n=>/^(project|behavior):/.test(n.id)).map(n=>({id:n.id,title:n.name}));
for(const t of journey.topics.values()) for (const stage of ["reassessment","retention"] as const) {
  const step = t.steps.find(s=>s.id===stage);
  if(!step) continue;
  const id = t.edition+"/"+stage;
  add({ id, family:t.edition, topic:t.id, engine:"transfer", title:step.title,
    level:t.level, kind:stage==="retention"?"revision":"assessment",
    variation:"changed case", roles, minutes:8, route:"#learn/topic/"+t.id+"/transfer/"+stage+"/reference" });
}
export const visibleItems=[...inventory.values()];


// A Tutor plan can point to a concept or lesson, not necessarily a graded attempt.
export function studyKeys(item:Item) {
  const keys=["question/"+item.id,"concept/"+item.topic,"bookmark/"+item.topic];
  const [ref,stage]=item.id.split("/");
  if(item.engine==="lesson") keys.push("java/"+ref);
  if(item.engine==="transfer" && stage==="delayed") keys.push("pilot/"+ref);
  if(item.engine==="engineering") keys.push("engineering/"+labOf(ref)+"/"+stage);
  if(item.engine==="visual") {
    const episode=(Object.keys(editions) as EpisodeRef[]).find(id=>recallEdition(id)===ref);
    if(episode) keys.push("studio/"+episode+"/"+stage);
  }
  return keys;
}
