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
export type LearningReference = typeof javaCollectionsRef | typeof javaEqualityRef | typeof javaOrderingRef | typeof javaGenericsRef | typeof javaViewsRef | typeof javaIterationRef | typeof javaStreamsRef | typeof javaCollectorsRef | typeof javaParallelRef | typeof javaCustomCollectorsRef | typeof javaInternalsRef | typeof javaConcurrentCollectionsRef;

export function isLearningReference(value: unknown): value is LearningReference {
  return value === javaCollectionsRef || value === javaEqualityRef || value === javaOrderingRef || value === javaGenericsRef ||
    value === javaViewsRef || value === javaIterationRef || value === javaStreamsRef || value === javaCollectorsRef ||
    value === javaParallelRef || value === javaCustomCollectorsRef || value === javaInternalsRef || value === javaConcurrentCollectionsRef;
}
