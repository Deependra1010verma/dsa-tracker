export const isolationRef = "dbms.same-query@1";
export const isolationFrames = [
  "begin",
  "first",
  "pending",
  "writer-end",
  "second",
  "fresh",
] as const;
export const isolationLevels = ["read-committed", "repeatable-read"] as const;
export const writerActions = ["commit", "rollback"] as const;
export const isolationScenarios = isolationLevels.flatMap((level) =>
  writerActions.map((action) => level + ":" + action),
);
