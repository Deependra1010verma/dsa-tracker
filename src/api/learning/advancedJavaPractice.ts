export const advancedJavaPilots = [
  ["java-top-k","java:comparators","java-advanced@1/top-k","Find the highest-priority customers"],
  ["java-top-k-latest","java:comparators","java-advanced@1/latest-scores","Independent transfer · Rank the latest customer updates"],
  ["java-top-k-cutoff","java:comparators","java-advanced@1/cutoff-ties","Seven-day review · Include the cutoff ties"],
  ["java-eviction","java:collections","java-advanced@1/cache-eviction","Implement access-order eviction"],
  ["java-order-state","oop:enum-models","java-advanced@1/order-state","Protect order transitions"],
  ["java-inventory-race","java:atomicity","java-runtime@1/inventory-reservation","Reserve stock under contention"],
  ["java-inbox","java:executors","java-runtime@1/bounded-inbox","Build a bounded producer-consumer inbox"],
  ["java-saturation","java:executors","java-runtime@1/executor-saturation","Reject work when the executor is full"],
  ["java-aggregate","java:capacity","java-runtime@1/parallel-aggregation","Aggregate services under one deadline"],
  ["java-concurrent-cache","java:memory-model","java-runtime@1/concurrent-cache","Publish monotonic cache updates"],
  ["java-stock-bundle","java:atomicity","java-runtime@1/stock-bundle","Independent transfer · Reserve a two-item bundle"],
  ["java-stock-adjust","java:atomicity","java-runtime@1/stock-adjust","Seven-day review · Transfer stock without losing units"],
  ["java-import-owned","java:resources","java-runtime@1/import-owned","Independent transfer · Read and validate an owned import"],
  ["java-import-failure","java:resources","java-runtime@1/import-failure","Seven-day review · Preserve rejected import evidence"],
] as const;

export const practicalTracks = [
  {base:"java-top-k",transfer:"java-top-k-latest",delayed:"java-top-k-cutoff",family:"java-advanced@1/top-k"},
  {base:"java-inventory-race",transfer:"java-stock-bundle",delayed:"java-stock-adjust",family:"java-runtime@1/inventory-reservation"},
  {base:"reader",transfer:"java-import-owned",delayed:"java-import-failure",family:"java-exceptions-and-resources@1/implement-reader"},
] as const;
export type PracticalTrack = (typeof practicalTracks)[number];
export const practicalTrackFor = (id:string) => practicalTracks.find(t=>t.base===id || t.transfer===id || t.delayed===id);

export const advancedJavaCheckpoints: Partial<Record<(typeof advancedJavaPilots)[number][0],string>> = {
  "java-inventory-race":"Change the operation to reserve a positive quantity greater than one. Specify how an unaffordable reservation behaves when two requests race. Test the invariant independently of which thread wins.",
  "java-inbox":"Add a close signal that rejects new offers while preserving buffered items. Decide how a worker detects end of input and test close on both full and empty queues.",
  "java-saturation":"Treat overload as retryable at an application boundary. Decide which work is safe to retry and how to bound both queueing and repeated admission.",
  "java-aggregate":"Define a partial-response rule for one failed vendor. Specify data ownership, remaining time, cancellation and cancellation verification. Keep the original grader on the all-or-nothing contract.",
  "java-concurrent-cache":"Require equal versions with distinct readings to report a conflict. Decide how your method returns the conflict without mutating the existing snapshot.",
  "java-top-k":"Change ties to preserve input order. Test equal scores, k = 0, and k larger than the input. The workspace's protected grader remains on the original contract.",
  "java-eviction":"Restate the contract for a cache where reads leave the order alone. Test a recent read before overflow and compare the evicted entries in custom runs.",
  "java-order-state":"Allow one SHIPPED order to enter RETURN_REQUESTED. Write the transition table and check repeat, out-of-order and illegal events before adapting.",
};
