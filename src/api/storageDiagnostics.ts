type Stage = "connection" | "login-throttle" | "initialize-topics" |
  "initialize-problems" | "replay-activity" | "session-create" | "session-read" | "session-revoke";

const errorTypes = new Set([
  "MongoServerSelectionError", "MongooseServerSelectionError", "MongoNetworkError",
  "MongoNetworkTimeoutError", "MongoServerError", "MongoBulkWriteError", "MongoWriteConcernError",
  "MongoOperationTimeoutError", "MongoWaitQueueTimeoutError", "PoolClearedError",
  "MongoNotConnectedError", "MongooseError",
]);

export function logStorageFailure(stage: Stage, error: unknown) {
  const failure = error as { name?: string; code?: number } | null;
  // Driver messages and stack traces may include addresses, command data or URI details.
  console.error("Workspace storage failure", {
    stage,
    error: failure?.name && errorTypes.has(failure.name) ? failure.name : "Error",
    code: Number.isSafeInteger(failure?.code) ? failure?.code : undefined,
  });
}
