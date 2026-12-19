import { coreLessonCatalog } from "../api/learning/coreCatalog";
import { javaEqualityRef, isLearningReference, type LearningReference } from "../api/learning/identity";
import type { Section } from "../components/JavaLearningView";
import { localKey, readLocal, writeLocal } from "../utils/drafts";
import { conceptRoute } from "./curriculumRoutes";

export const courseTopic = (id: string) => "#learn/topic/" + id;
export const inCourse = () => location.hash.startsWith("#learn/topic/");
export const courseLesson = (route: string) => route.replace("#learn/lesson/" + javaEqualityRef, courseTopic("java:equality"));
export const withDetour = (hash: string) => hash + (location.hash.endsWith("/reference") ? "/reference" : "");

type Cursor = { hash: string; title: string };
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
function valid(hash: string) {
  if (lessonPosition(hash)) return true;
  const id = hash.split("/")[2];
  const base = hash.startsWith("#learn/topic/") ? courseTopic(id) : conceptRoute(id ?? "");
  return !!id && /^[a-z]+:[a-z0-9-]+$/.test(id) && hash.startsWith(base) &&
    /^(?:\/(?:overview|watch|explore|trace|quick|interview|transfer(?:\/delayed)?))?$/.test(hash.slice(base.length));
}
export function continuation() {
  const cursor = readLocal<Cursor>(localKey("learning-position-v1"));
  return cursor && typeof cursor.title === "string" && typeof cursor.hash === "string" && valid(cursor.hash)
    ? cursor : undefined;
}
export function remember(hash: string, title: string) {
  if (!hash.endsWith("/reference") && !hash.endsWith("/Notes") && valid(hash))
    writeLocal(localKey("learning-position-v1"), { hash, title });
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
