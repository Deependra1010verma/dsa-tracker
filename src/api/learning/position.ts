import {designChapter} from "./designTrace.js";
import {decodeSimulation} from "./simulation.js";
import {incidentSteps} from "./incidents.js";
import {validRequestChapter} from "./requestTrace.js";
import { keyTask, keyLabEdition, labPath } from "./keyLab.js";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { journey } from "./catalog.js";
import { hashMap } from "./journey.js";
import { exerciseFor, lessons } from "./lessons.js";
import { isLearningReference, javaEqualityRef } from "./identity.js";
import { coreLessonCatalog } from "./coreCatalog.js";
import { capstoneRef, coreCapstoneRef, interviewCurricula } from "../interview/contract.js";
import { validPreferenceVersion as uuid } from "../studyPreferences.js";

// One authenticated workspace per database, like study preferences. No evidence or answer fields.
export type Place = { hash:string; chapter?:number; returnHash?:string; returnChapter?:number; attempt?:string };
export type Position = Place & { title:string; edition:string; returnEdition?:string };
export type SavedPosition = { _id:"course"; version:string; position:Position };
export const PositionModel = mongoose.model<SavedPosition>("LearningPosition",new mongoose.Schema<SavedPosition>({
  _id:String, version:String, position:mongoose.Schema.Types.Mixed
},{versionKey:false,strict:"throw"}));

function resolve(hash:unknown, chapter:unknown) {
  if (typeof hash!=="string" || hash.length>190) return;
  const [,area,id,mode,part,seed] = hash.split("/");
  if (chapter!==undefined && (typeof chapter!=="number" || !Number.isInteger(chapter) || chapter<0 || (mode==="design"?!designChapter(chapter):mode==="simulate"?!decodeSimulation(id,chapter):chapter>100) ||
    !["trace","watch","request","incident","simulate","design"].includes(mode))) return;
  if(mode==="incident" && typeof chapter==="number" && chapter>=incidentSteps)return;
  if(mode==="request" && typeof chapter==="number" && !validRequestChapter(chapter)) return;
  if (hash.startsWith("#learn/interview/") && (id===capstoneRef || id===coreCapstoneRef) && uuid(mode) &&
    /^(0|[1-9]\d?)$/.test(part) && Number(part)<interviewCurricula[id].questionCount && hash.split("/").length===5)
    return {title:interviewCurricula[id].title+" interview",edition:id};
  if (hash.startsWith(labPath) && keyTask(hash.slice(labPath.length))) return {title:"HashMap lookup and collisions",edition:keyLabEdition};
  const topic = journey.topics.get(id);
  const ref = hash.startsWith("#learn/lesson/") ? id :
    hash.startsWith("#learn/topic/"+hashMap+"/") && /^[A-Z]/.test(mode) ? javaEqualityRef : undefined;
  if (ref && isLearningReference(ref)) {
    const {content,exerciseIds} = lessons[ref];
    const path = hash.split("/").slice(3).join("/");
    if (path==="Review" || path==="Visual" && (ref===coreLessonCatalog.values.ref || ref===coreLessonCatalog.records.ref) ||
      /^Learn\/\d{1,2}$/.test(path) && Number(part)<content.stages.length ||
      /^Practice\/[a-z0-9-]+\/[012]$/.test(path) && exerciseIds.includes(part) && exerciseFor(ref,part,Number(seed)))
      return {title:topic?.title ?? content.title,edition:ref};
    return;
  }
  if (!topic) return;
  const source = area==="topic" ? hash.replace("#learn/topic/"+id,topic.route) : hash;
  if (source!==topic.route && !topic.steps.some(s=>s.route===source && source.startsWith(topic.route+"/"))) return;
  return {title:topic.title,edition:topic.edition};
}

export function positionFor(input:unknown):Position | undefined {
  if (!input || typeof input!=="object" || Array.isArray(input) ||
    Object.keys(input).some(key=>!["hash","chapter","returnHash","returnChapter","attempt"].includes(key))) return;
  const place = input as Place;
  const target = resolve(place.hash,place.chapter);
  if (!target || place.attempt!==undefined && (!uuid(place.attempt) || !place.hash.includes("/Practice/"))) return;
  if (place.returnHash===undefined) return place.returnChapter===undefined ? {...place,...target} : undefined;
  const back = resolve(place.returnHash,place.returnChapter);
  if (!back || place.hash===place.returnHash || place.returnHash.startsWith("#learn/interview/")) return;
  return {...place,...target,returnEdition:back.edition};
}
export function validPosition(row:unknown):row is SavedPosition {
  if (!row || typeof row!=="object" || Object.keys(row).length!==3) return false;
  const {_id,version,position} = row as SavedPosition;
  if (_id!=="course" || !uuid(version) || !position) return false;
  const {edition:_edition,title:_title,returnEdition:_back,...place} = position;
  return isDeepStrictEqual(positionFor(place),position);
}
export const memoryPositions = new Map<string,SavedPosition>();
export async function loadPosition(memory:boolean):Promise<SavedPosition|null> {
  return memory ? memoryPositions.get("course") ?? null : PositionModel.findById("course").lean<SavedPosition>();
}
export function snapshot(row:SavedPosition|null) {
  return {version:row?.version ?? null,position:validPosition(row) ? row.position : null};
}
export async function savePosition(memory:boolean,expected:string|null,position:Position) {
  const current = await loadPosition(memory);
  if (isDeepStrictEqual(current?.position,position)) return current;
  if ((current?.version ?? null)!==expected) return;
  const next:SavedPosition = {_id:"course",version:randomUUID(),position};
  if (memory) {
    if ((memoryPositions.get("course")?.version ?? null)===expected) {
      memoryPositions.set("course",next);
      return next;
    }
  } else if (expected) {
    const saved = await PositionModel.findOneAndUpdate({_id:"course",version:expected},
      {$set:{version:next.version,position}}, {returnDocument:"after"}).lean<SavedPosition>();
    if (saved) return saved;
  } else {
    try { await PositionModel.create(next); return next; }
    catch (e) { if ((e as {code?:number}).code!==11000) throw e; }
  }
  const latest = await loadPosition(memory);
  if (isDeepStrictEqual(latest?.position,position)) return latest;
}
