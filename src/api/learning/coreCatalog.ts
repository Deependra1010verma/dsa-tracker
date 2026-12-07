export const coreLessonCatalog = {
  values: { ref: "java-values-and-methods@1", title: "Values, References and Method Calls" },
  records: { ref: "java-classes-and-records@1", title: "Classes, Invariants and Records" },
  interfaces: { ref: "java-interfaces-and-composition@1", title: "Interfaces and Composition" },
  enums: { ref: "java-enums-and-sealed-models@1", title: "Enums and Sealed Models" },
  strings: { ref: "java-strings@1", title: "Strings" },
  exceptions: { ref: "java-exceptions-and-resources@1", title: "Exceptions and Resource Ownership" },
  lambdas: { ref: "java-lambdas-and-optional@1", title: "Lambdas and Optional" },
  jvm: { ref: "java-jvm-execution-and-reachability@1", title: "JVM Execution and Reachability" },
  visibility: { ref: "java-thread-visibility-and-synchronization@1", title: "Thread Visibility and Synchronization" },
  executors: { ref: "java-executors-and-cancellation@1", title: "Executors and Cancellation" },
} as const;

export type CoreLessonReference = typeof coreLessonCatalog[keyof typeof coreLessonCatalog]["ref"];
export const coreLessonEntries = Object.values(coreLessonCatalog);
