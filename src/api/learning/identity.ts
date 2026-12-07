import { coreLessonEntries, type CoreLessonReference } from "./coreCatalog.js";

export const javaCollectionsRef = "java-collections@1";
export const javaEqualityRef = "java-equality@1";
export const javaOrderingRef = "java-ordering@1";
export const javaGenericsRef = "java-generics@1";
export const javaViewsRef = "java-views@1";
export const javaIterationRef = "java-iteration@1";
export const javaStreamsRef = "java-streams@1";
export const javaCollectorsRef = "java-collectors@1";
export const javaParallelRef = "java-parallel@1";
export const javaCustomCollectorsRef = "java-custom-collectors@1";
export const javaInternalsRef = "java-internals@1";
export const javaConcurrentCollectionsRef = "java-concurrent-collections@1";
export const collectionLessonReferences = [
  javaCollectionsRef, javaEqualityRef, javaOrderingRef, javaGenericsRef, javaViewsRef, javaIterationRef,
  javaStreamsRef, javaCollectorsRef, javaParallelRef, javaCustomCollectorsRef, javaInternalsRef, javaConcurrentCollectionsRef,
] as const;
export type LearningReference = typeof collectionLessonReferences[number] | CoreLessonReference;
export const learningReferences: readonly LearningReference[] = [
  ...collectionLessonReferences, ...coreLessonEntries.map(({ ref }) => ref),
];

export function isLearningReference(value: unknown): value is LearningReference {
  return learningReferences.some((ref) => value === ref);
}
