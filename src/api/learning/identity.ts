export const javaCollectionsRef = "java-collections@1";
export const javaEqualityRef = "java-equality@1";
export type LearningReference = typeof javaCollectionsRef | typeof javaEqualityRef;

export function isLearningReference(value: unknown): value is LearningReference {
  return value === javaCollectionsRef || value === javaEqualityRef;
}
