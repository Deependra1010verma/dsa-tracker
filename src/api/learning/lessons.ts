import { exercise, exerciseIds, javaCollections, workedCases, type Exercise } from "./javaCollections.js";
import { equalityExercise, equalityExerciseIds, javaEquality } from "./javaEquality.js";
import { javaCollectionsRef, javaEqualityRef, type LearningReference } from "./identity.js";

type Lesson = {
  content: typeof javaCollections | typeof javaEquality;
  exerciseIds: readonly string[];
  seededExercise: string;
  exercise: (id: string, seed: number) => Exercise | undefined;
  workedCases: ReadonlyArray<typeof workedCases[number]>;
  heading: string;
  description: string;
};

export const lessons: Record<LearningReference, Lesson> = {
  [javaCollectionsRef]: {
    content: javaCollections,
    exerciseIds,
    seededExercise: "seeded-counter",
    exercise: (id, seed) => {
      const key = exerciseIds.find((entry) => entry === id);
      return key && exercise(key, seed);
    },
    workedCases,
    heading: "Choose the right collection.",
    description: "Build an interview-ready explanation of ordering, lookup, and the cost of everyday collection operations.",
  },
  [javaEqualityRef]: {
    content: javaEquality,
    exerciseIds: equalityExerciseIds,
    seededExercise: "collision-invoices",
    exercise: (id, seed) => {
      const key = equalityExerciseIds.find((entry) => entry === id);
      return key && equalityExercise(key, seed);
    },
    workedCases: [],
    heading: "Make collection keys you can trust.",
    description: "Trace a missing lookup, predict what colliding keys do, and fix a cache that loses track of edited profiles.",
  },
};

export function exerciseFor(ref: LearningReference, id: string, seed: number) {
  const lesson = lessons[ref];
  if (!Number.isInteger(seed) || seed < 0 || seed > (id === lesson.seededExercise ? 2 : 0)) return undefined;
  return lesson.exercise(id, seed);
}
