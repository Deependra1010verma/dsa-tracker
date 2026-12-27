import { advancedJavaPilots } from "../api/learning/advancedJavaPractice";
import { foundationPilots, foundationSteps, type FoundationTopic } from "../api/learning/javaFoundations";
import {designTopics} from "../api/learning/designTrace";
import {simulations} from "../api/learning/simulation";
import {incidentTopics} from "../api/learning/incidents";
import {writtenRoutes} from "./writtenRoutes";
import { keyTask, labPath } from "../api/learning/keyLab";
import { coreLessonCatalog } from "../api/learning/coreCatalog";
import { javaEqualityRef, isLearningReference, type LearningReference } from "../api/learning/identity";
import type { Section } from "../components/JavaLearningView";
import { devicePosition, setPosition, syncState, type Cursor } from "./positionSync";
import { capstoneRef, coreCapstoneRef, interviewCurricula } from "../api/interview/contract";
import { isReviewOperationId } from "../api/reviewOutcome";
import { conceptRoute } from "./curriculumRoutes";

export const courseTopic = (id: string) => "#learn/topic/" + id;
export const inCourse = () => location.hash.startsWith("#learn/topic/");
export const courseLesson = (route: string) => route.replace("#learn/lesson/" + javaEqualityRef, courseTopic("java:equality"));
export const withDetour = (hash: string) => hash + (location.hash.endsWith("/reference") ? "/reference" : "");

export function interviewPosition(hash:string) {
  const [,kind,content,id,index,...rest]=hash.split("/");
  if (hash.startsWith("#learn/") && kind==="interview" && (content===capstoneRef || content===coreCapstoneRef) &&
    isReviewOperationId(id) && /^([0-9]|1[01])$/.test(index) && Number(index)<interviewCurricula[content].questionCount && !rest.length) return {content,id,index:Number(index)};
}
export function lessonRoute(ref: LearningReference, section: Section, activity?: string) {
  return "#learn/lesson/" + ref + "/" + section + (activity ? "/" + activity : "");
}
export function lessonPosition(hash: string) {
  hash = hash.replace(courseTopic("java:equality") + "/", "#learn/lesson/" + javaEqualityRef + "/");
  const match = /^#learn\/lesson\/([a-z0-9-]+@\d+)\/(Learn|Visual|Practice|Review|Notes)(?:\/([a-z0-9-]+)(?:\/([0-2]))?)?$/.exec(hash.replace(/\/reference$/, ""));
  if (!match || !isLearningReference(match[1])) return;
  const [,ref,section,activity,seed] = match;
  if (section === "Visual" && ref !== coreLessonCatalog.values.ref && ref !== coreLessonCatalog.records.ref) return;
  if (activity && !(section === "Learn" && /^\d+$/.test(activity) && !seed || section === "Practice" && seed)) return;
  return { ref: ref as LearningReference, section: section as Section, activity, seed: Number(seed ?? 0) };
}
function writtenPosition(hash:string,id:string){
  return hash.startsWith(courseTopic(id)+"/") && /-(write|debug)$/.test(hash) &&
    writtenRoutes.includes(hash.slice("#learn/topic/".length).replace(/-(write|debug)$/,""));
}
function valid(hash: string) {
  if (hash.startsWith(labPath)) return !!keyTask(hash.slice(labPath.length));
  if (lessonPosition(hash) || interviewPosition(hash)) return true;
  const id = hash.split("/")[2];
  const base = hash.startsWith("#learn/topic/") ? courseTopic(id) : conceptRoute(id ?? "");
  if (hash.startsWith(courseTopic(id)+"/begin-"))
    return foundationSteps[id as FoundationTopic]?.some(([step])=>hash===courseTopic(id)+"/begin-"+step) ?? false;
  if (/\/(?:foundation|java)-[a-z-]+$/.test(hash))
    return [...foundationPilots,...advancedJavaPilots].some(([code,topic])=>topic===id && hash===courseTopic(id)+"/"+code);
  if(hash===courseTopic(id)+"/design") return designTopics.includes(id);
  if(hash===courseTopic(id)+"/simulate") return !!simulations[id]||id.startsWith("frontend:");
  if(hash.endsWith("/incident")) return incidentTopics.includes(id) && hash===courseTopic(id)+"/incident";
  if(hash.endsWith("/request")) return (id==="spring:mvc" || id==="spring:spring-interview") && hash===courseTopic(id)+"/request";
  if(/^(db|hibernate|spring|os|net|lld|hld|devops|frontend):/.test(id) && /^(sql|orm|spring|systems|pattern|arch|ops|ui)-/.test(hash.split("/")[3])) return writtenPosition(hash,id);
  return !!id && /^[a-z]+:[a-z0-9-]+$/.test(id) && hash.startsWith(base) &&
    /^(?:\/(?:overview|watch|explore|trace|quick|interview|transfer(?:\/(?:delayed|repair|reassessment|retention))?))?$/.test(hash.slice(base.length));
}
export function continuation() {
  const cursor = devicePosition();
  return cursor && typeof cursor.title === "string" && typeof cursor.hash === "string" && valid(cursor.hash)
    ? cursor : undefined;
}
const activity = (hash:string) => /\/(Practice|Review|transfer|interview|quick|lab|(?:foundation|java|sql|orm|spring|systems|pattern|arch|ops|ui)-[a-z0-9-]+)(?:\/|$)/.test(hash);
const lesson = (hash:string) => hash.split("/").slice(0,3).join("/");
// Match the original visual and written URLs to the integrated course without losing a bookmark.
export function canonicalPlace(hash:string) {
  return courseLesson(hash).replace(/^#theory\/[a-z]+\/([a-z]+:[a-z0-9-]+)/,"#learn/topic/$1");
}
export function remember(hash:string,title:string,attempt?:string) {
  if (typeof history!=="undefined" && history.state?.hubReturn) return;
  if (hash.endsWith("/reference") || hash.endsWith("/Notes") || !valid(hash)) return;
  const previous=continuation();
  if (previous?.hash===hash) {
    if (attempt && previous.attempt!==attempt) setPosition({...previous,attempt});
    else syncState()?.adoptLegacy(previous);
    return;
  }
  const next:Cursor={hash,title,attempt};
  if (previous && canonicalPlace(previous.hash)===canonicalPlace(hash)) {
    setPosition({...previous,hash,title});
    return;
  }
  if (previous && (interviewPosition(hash) || activity(hash) && lesson(previous.hash)===lesson(hash))) {
    const continuing=interviewPosition(previous.hash) || !interviewPosition(hash) && activity(previous.hash);
    next.returnHash=continuing ? previous.returnHash : previous.hash;
    next.returnChapter=continuing ? previous.returnChapter : previous.chapter;
  }
  if (hash===previous?.returnHash) next.chapter=previous.returnChapter;
  if (next.returnHash===hash) {delete next.returnHash;delete next.returnChapter;}
  setPosition(next);
}
export function rememberChapter(hash:string,chapter:number) {
  const cursor=continuation();
  if (cursor?.hash===hash && /\/(watch|trace|request|incident|simulate|design)$/.test(hash) && (cursor.chapter ?? 0)!==chapter)
    setPosition({...cursor,chapter});
}
export function previewResult(hash:string) {
  const cursor=continuation();
  if (!cursor) return hash;
  const target=canonicalPlace(hash);
  return target.startsWith("#learn/topic/") && cursor.hash!==target ? target+"/reference" : hash;
}
export function continueConcept(id: string) {
  const base = conceptRoute(id), hash = continuation()?.hash;
  if (hash?.startsWith(courseTopic(id) + "/")) return hash;
  return hash?.startsWith(base + "/") ? hash : base;
}
export function referenceClick(event: React.MouseEvent) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
  const target = (event.target as Element).closest("a")?.getAttribute("href");
  if (target && valid(target)) {
    event.preventDefault();
    location.hash = (inCourse() ? target.replace(/^#theory\/[a-z]+\//, "#learn/topic/") : target) + "/reference";
  }
}
