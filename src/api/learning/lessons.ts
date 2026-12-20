import {work,workIds,task} from "./javaWork.js";
import { exercise, exerciseIds, javaCollections, workedCases, type Exercise } from "./javaCollections.js";
import { equalityExercise, equalityExerciseIds, javaEquality } from "./javaEquality.js";
import { javaOrdering, orderingExercise, orderingExerciseIds } from "./javaOrdering.js";
import { javaGenerics, genericsExercise, genericsExerciseIds } from "./javaGenerics.js";
import { javaViewsAndCopies, viewsExercise, viewsExerciseIds } from "./javaViews.js";
import { javaIteration, iterationExercise, iterationExerciseIds } from "./javaIteration.js";
import { javaStreams, streamExercise, streamExerciseIds } from "./javaStreams.js";
import { javaCollectors, collectorExercise, collectorExerciseIds } from "./javaCollectors.js";
import { javaParallel, parallelExercise, parallelExerciseIds } from "./javaParallel.js";
import { javaCustomCollectors, customCollectorExercise, customCollectorExerciseIds } from "./javaCustomCollectors.js";
import { javaInternals, internalsExercise, internalsExerciseIds } from "./javaInternals.js";
import { javaConcurrentCollections, concurrentExercise, concurrentExerciseIds } from "./javaConcurrentCollections.js";
import { coreLessons } from "./coreLessons.js";
import { resolveStandardExercise, type LessonStage, type StandardLesson } from "./standardLesson.js";
import type { CoreLessonReference } from "./coreCatalog.js";
import type { collectionLessonReferences } from "./identity.js";
import { javaInternalsRef, javaConcurrentCollectionsRef, javaParallelRef, javaCustomCollectorsRef, javaStreamsRef, javaCollectorsRef, javaViewsRef, javaIterationRef, javaGenericsRef, javaCollectionsRef, javaEqualityRef, javaOrderingRef, type LearningReference } from "./identity.js";

type Lesson = {
  content: StandardLesson["content"] & { stages: readonly LessonStage[] };
  exerciseIds: readonly string[];
  seededExercise: string;
  exercise: (id: string, seed: number) => Exercise | undefined;
  workedCases: ReadonlyArray<typeof workedCases[number]>;
  heading: string;
  description: string;
};

const collectionLessons: Record<typeof collectionLessonReferences[number], Lesson> = {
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
  [javaOrderingRef]: {
    content: javaOrdering,
    exerciseIds: orderingExerciseIds,
    seededExercise: "transaction-order",
    exercise: (id, seed) => {
      const key = orderingExerciseIds.find((entry) => entry === id);
      return key && orderingExercise(key, seed);
    },
    workedCases: [],
    heading: "Decide what comes first.",
    description: "Build precise sort rules, predict what ties do, and debug an ordering rule that drops scheduled jobs.",
  },
  [javaGenericsRef]: {
    content: javaGenerics,
    exerciseIds: genericsExerciseIds,
    seededExercise: "wildcard-variant",
    exercise: (id, seed) => {
      const key = genericsExerciseIds.find((entry) => entry === id);
      return key && genericsExercise(key, seed);
    },
    workedCases: [],
    heading: "Know what your types guarantee.",
    description: "Predict assignments, reads and writes, then design collection APIs that catch unsafe values before they run.",
  },
  [javaViewsRef]: {
    content: javaViewsAndCopies,
    exerciseIds: viewsExerciseIds,
    seededExercise: "copy-variant",
    exercise: (id, seed) => {
      const key = viewsExerciseIds.find((entry) => entry === id);
      return key && viewsExercise(key, seed);
    },
    workedCases: [],
    heading: "Know who owns the data.",
    description: "Predict which changes travel through a collection, then design a snapshot that stays stable.",
  },
  [javaIterationRef]: {
    content: javaIteration,
    exerciseIds: iterationExerciseIds,
    seededExercise: "iteration-variant",
    exercise: (id, seed) => {
      const key = iterationExerciseIds.find((entry) => entry === id);
      return key && iterationExercise(key, seed);
    },
    workedCases: [],
    heading: "Change collections safely as you traverse.",
    description: "Trace the iterator cursor, remove jobs safely, and find the bug a fail-fast exception can miss.",
  },
  [javaStreamsRef]: {
    content: javaStreams,
    exerciseIds: streamExerciseIds,
    seededExercise: "pipeline-variant",
    exercise: (id, seed) => {
      const key = streamExerciseIds.find((entry) => entry === id);
      return key && streamExercise(key, seed);
    },
    workedCases: [],
    heading: "Read a stream from input to result.",
    description: "Predict a pipeline's values, then decide when laziness, ordering or an ordinary loop matters.",
  },
  [javaCollectorsRef]: {
    content: javaCollectors,
    exerciseIds: collectorExerciseIds,
    seededExercise: "aggregation-variant",
    exercise: (id, seed) => {
      const key = collectorExerciseIds.find((entry) => entry === id);
      return key && collectorExercise(key, seed);
    },
    workedCases: [],
    heading: "Turn transaction rows into a report.",
    description: "Choose a group key and aggregation. Set explicit policies for missing values, duplicate IDs and output order.",
  },
  [javaParallelRef]: {
    content: javaParallel,
    exerciseIds: parallelExerciseIds,
    seededExercise: "reduction-variant",
    exercise: (id, seed) => {
      const key = parallelExerciseIds.find((entry) => entry === id);
      return key && parallelExercise(key, seed);
    },
    workedCases: [],
    heading: "Keep the answer when the work splits.",
    description: "Trace identities and merge trees, then decide when parallel processing is a reasonable choice.",
  },
  [javaCustomCollectorsRef]: {
    content: javaCustomCollectors,
    exerciseIds: customCollectorExerciseIds,
    seededExercise: "lifecycle-variant",
    exercise: (id, seed) => {
      const key = customCollectorExerciseIds.find((entry) => entry === id);
      return key && customCollectorExercise(key, seed);
    },
    workedCases: [],
    heading: "Verify every field in the report.",
    description: "Follow independent buffers, catch omitted records, and test split results before choosing collector flags.",
  },
  [javaInternalsRef]: {
    content: javaInternals, exerciseIds: internalsExerciseIds, seededExercise: "list-operation-variant",
    exercise: (id, seed) => {
      const key = internalsExerciseIds.find((entry) => entry === id);
      return key && internalsExercise(key, seed);
    },
    workedCases: [],
    heading: "Explain the work behind a collection.",
    description: "Trace capacity, collisions and traversal. Choose a collection by the operations a backend really needs.",
  },
  [javaConcurrentCollectionsRef]: {
    content: javaConcurrentCollections, exerciseIds: concurrentExerciseIds, seededExercise: "handoff-variant",
    exercise: (id, seed) => {
      const key = concurrentExerciseIds.find((entry) => entry === id);
      return key && concurrentExercise(key, seed);
    },
    workedCases: [],
    heading: "Keep work correct across threads.",
    description: "Trace atomic updates and bounded handoffs, then choose a traversal and overload policy you can defend.",
  },
};

const standardLessons = Object.fromEntries(coreLessons.map((lesson): [LearningReference, Lesson] => [
  lesson.ref, {
    content: lesson.content, heading: lesson.heading, description: lesson.description, workedCases: [],
    exerciseIds: lesson.exercises.map(({ id }) => id),
    seededExercise: lesson.exercises.find(({ variants }) => variants.length > 1)?.id ?? "",
    exercise: (id, seed) => resolveStandardExercise(lesson, id, seed),
  },
])) as Record<CoreLessonReference, Lesson>;
export const lessons: Record<LearningReference, Lesson> = { ...collectionLessons, ...standardLessons };
for(const ref of new Set(work.map(w=>w.ref))) {
  const lesson=lessons[ref];
  const resolve=lesson.exercise;
  const tasks=new Map(work.filter(w=>w.ref===ref).flatMap(w=>workIds(w).map(id=>[id,w] as const)));
  lesson.exerciseIds=[...lesson.exerciseIds,...tasks.keys()];
  lesson.exercise=(id,seed)=>{
    const entry=tasks.get(id);
    return entry ? (seed===0?task(entry,id):undefined) : resolve(id,seed);
  };
}
export const standardLessonByRef = new Map(coreLessons.map((lesson) => [lesson.ref, lesson]));

export function exerciseFor(ref: LearningReference, id: string, seed: number) {
  const lesson = lessons[ref];
  if (!Number.isInteger(seed) || seed < 0 || seed > (id === lesson.seededExercise ? 2 : 0)) return undefined;
  return lesson.exercise(id, seed);
}
