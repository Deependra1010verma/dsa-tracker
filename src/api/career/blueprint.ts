import { newProfile, newSpec, type Spec } from "./studio.js";
export const lendingProfile = () => ({
  ...newProfile(),
  name: "Community lending desk",
  stack: "Java 21, Spring Boot, PostgreSQL",
  objective: "Issue a loan once and let a reader inspect their own receipt.",
  users: "Readers and desk staff",
  problem:
    "A repeated checkout can consume two copies. Readers need a reliable receipt without seeing another reader’s data.",
  requirements:
    "Core proposal · validate a request, enforce ownership, preserve stock and support safe retry. Optional · accessible client, reporting, notifications and release rehearsal.",
  skills: ["spring:idempotency", "db:constraints", "spring:security-boundary"],
});
export function lendingStages() {
  const rows: { id: string; spec: Spec }[] = [];
  function add(
    name: string,
    objective: string,
    deliverable: string,
    criterion: string,
    verify: string,
    skills: string[],
    labs: Spec["labs"],
    tasks: string[],
    after: number[],
  ) {
    rows.push({
      id: crypto.randomUUID(),
      spec: {
        ...newSpec(),
        name,
        objective,
        outcome:
          "Explain how the " + deliverable + " protects the stated outcome.",
        deliverable,
        criterion,
        verify,
        skills,
        labs,
        tasks: tasks.map((title) => ({
          id: crypto.randomUUID(),
          title,
          done: false,
        })),
        depends: after.map((i) => rows[i].id),
        prerequisites: after.map((i) => rows[i].spec.name).join(" · "),
      },
    });
  }
  add(
    "Define the checkout",
    "Decide who can lend a copy and which records stay private.",
    "scope and stories",
    "Specify the actor, allowed result and refusal for a repeat request, unavailable stock and foreign receipt.",
    "Walk through a successful request and three refusals with fictional readers.",
    ["hld:requirements", "hld:ownership"],
    ["access"],
    [
      "Describe two readers and a desk role",
      "Set one measurable reliability target",
    ],
    [],
  );
  add(
    "Design storage and ownership",
    "Keep stock and receipt creation in one atomic boundary.",
    "ER sketch and decision record",
    "Show keys, ownership and a guard against negative stock. Defend the transaction boundary against one alternative.",
    "Try two concurrent requests for the last copy and a forced rollback.",
    ["db:constraints", "db:normalization", "spring:transactions"],
    ["counter", "replay"],
    ["Draw tables and constraints", "Compare locking with a conditional write"],
    [0],
  );
  add(
    "Implement the loan API",
    "Build the service in a local repository using synthetic records.",
    "API contract and implementation",
    "A valid command creates one loan. A repeated key and payload returns its receipt. Changed input conflicts. Invalid and unauthorized commands leave stock unchanged.",
    "Exercise creation, denial and lost response using a local HTTP client and inspect stored rows.",
    ["net:http", "spring:validation", "spring:idempotency"],
    ["replay", "access"],
    [
      "Specify status codes and errors",
      "Implement the endpoint and owner lookup",
    ],
    [1],
  );
  add(
    "Test the failure paths",
    "Prove the intended behavior across the database boundary.",
    "integration test report",
    "Capture a failing test and a repair. Concurrent retries consume one copy. Foreign reads expose no protected fields.",
    "Run JUnit with isolated PostgreSQL, inspect committed state and check logs.",
    ["spring:testing", "spring:security-boundary", "java:atomicity"],
    ["rollback", "access", "merge"],
    [
      "Run failure and concurrency cases",
      "Review credential handling and redaction",
    ],
    [2],
  );
  add(
    "Prepare a release",
    "Give another developer a repeatable way to run and recover the service.",
    "release checklist and README",
    "Describe configuration without secrets, a readiness check, a rollback limit and a clean setup with repeatable tests.",
    "Rehearse from a fresh directory with a missing setting. Explain one rejected design and one remaining risk.",
    ["devops:config", "devops:release"],
    ["dock", "rollout"],
    ["Document setup and recovery", "Write a retrospective for an interview"],
    [3],
  );
  add(
    "Optional · Accessible reader desk",
    "Keep input safe when a receipt is delayed.",
    "client demonstration",
    "Keyboard submission, visible validation and retry preserve an unsent change.",
    "Delay an older reply and check focus and the visible receipt on two widths.",
    ["net:http", "net:timeouts"],
    ["client"],
    ["Implement a semantic form", "Test reordered replies"],
    [2],
  );
  add(
    "Optional · Reports and delivery",
    "Explore the cost of reads and the boundaries of asynchronous work.",
    "query trace and event design",
    "Bound report reads and explain how a replay avoids a duplicate effect.",
    "Trace a cold query, duplicate delivery and an unavailable dependency.",
    ["hibernate:fetch", "hld:outbox", "hld:overload"],
    ["report", "relay", "surge"],
    ["Measure a local query count", "Model a worker crash and bounded retries"],
    [2],
  );
  return rows;
}
