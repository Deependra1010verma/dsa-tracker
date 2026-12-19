import type { LearningReference } from "./identity.js";

export const lessonQuestion = (ref: LearningReference, exercise: string, seed: number) =>
  ref + "/" + exercise + "/" + seed;
export const interviewQuestion = (ref: string, id: string) => ref + "/" + id;
export function canonicalInterviewQuestion(ref: string, q: {
  id: string; topic: LearningReference; from?: { exercise: string; seed: number };
}) {
  return q.from ? lessonQuestion(q.topic, q.from.exercise, q.from.seed) : interviewQuestion(ref, q.id);
}
