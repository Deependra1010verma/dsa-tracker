import type { Exercise } from "./javaCollections.js";
import type { JavaTypeFixture } from "./javaGenerics.js";
import type { LearningReference } from "./identity.js";

export type LessonStage = {
  title: string; intro: string; example: string; tradeoff: string;
  diagram?: readonly (readonly [label: string, state: string])[];
  experiment?: TraceExperiment;
};
export type TraceExperiment = {
  title: string; prompt: string; assumptions: string;
  cases: readonly {
    label: string; fixture: string; choices: readonly string[]; answer: string;
    steps: readonly (readonly [label: string, state: string])[];
  }[];
};
type AuthoredExercise = Exercise & { fixture?: string };
export type LessonExercise = {
  id: string; variants: readonly [AuthoredExercise] | readonly [AuthoredExercise, AuthoredExercise, AuthoredExercise];
};
export type StandardLesson = {
  ref: LearningReference;
  heading: string; description: string; prerequisiteRefs: readonly LearningReference[];
  relatedRefs?: readonly LearningReference[];
  content: {
    id: string; version: number; title: string; javaRelease: 21; license: "MIT";
    prerequisites: string; objectives: readonly string[]; sources: readonly (readonly [string, string])[];
    stages: readonly LessonStage[]; summary: readonly string[];
  };
  exercises: readonly LessonExercise[];
  fixtures: Readonly<Record<string, JavaTypeFixture>>;
};

export function resolveStandardExercise(lesson: StandardLesson, id: string, seed: number): Exercise | undefined {
  const authored = lesson.exercises.find((exercise) => exercise.id === id)?.variants[seed];
  if (!authored) return;
  const { fixture, ...question } = authored;
  const example = fixture ? lesson.fixtures[fixture] : undefined;
  if (!example) return question;
  return {
    ...question, source: example.source,
    expected: question.mode === "output" && example.expected.compile === "success" ? example.expected.output : question.expected,
  };
}

export function runExample(className: string, source: string, output: string): JavaTypeFixture {
  return { className, source, expected: { compile: "success", warnings: [], output } };
}
export function rejectExample(className: string, source: string, diagnostic: string): JavaTypeFixture {
  return { className, source, expected: { compile: "error", diagnostic } };
}
