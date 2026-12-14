import { episodeMap } from "./episodes.js";
import curriculum from "../tutor/catalog.js";
import { foundations } from "./curriculum.js";
import { subjects } from "../tutor/contract.js";
import { type LearningReference } from "../learning/identity.js";
export const edition = "knowledge@1";
export const families: Record<string, string> = {
  "Arrays and hashing": "arrays",
  "Two pointers": "two-pointers",
  "Sliding window": "window",
  "Prefix sums": "prefix",
  "Binary search": "binary",
  "Linked lists": "lists",
  "Stack and monotonic stack": "stack",
  "Queues and deques": "queues",
  "Trees and BSTs": "trees",
  "Heaps and priority queues": "heaps",
  Backtracking: "backtracking",
  "Greedy decisions": "greedy",
  "Graph traversal": "traversal",
  "Topological ordering": "topological",
  "Union-find": "union",
  "Shortest paths": "paths",
  "Minimum spanning trees": "mst",
  "Dynamic programming": "dp",
  Knapsack: "knapsack",
  Subsequences: "subsequences",
  Intervals: "intervals",
  Tries: "tries",
  "Bit manipulation": "bits",
};
export const familyId = (name: string) => "dsa:" + families[name];
export const javaTopics: Record<LearningReference, string> = {
  "java-collections@1": "java:collections",
  "java-equality@1": "java:equality",
  "java-ordering@1": "java:comparators",
  "java-generics@1": "java:generics",
  "java-views@1": "java:views",
  "java-iteration@1": "java:iteration",
  "java-streams@1": "java:streams",
  "java-collectors@1": "java:collectors",
  "java-parallel@1": "java:streams",
  "java-custom-collectors@1": "java:collectors",
  "java-internals@1": "java:collections",
  "java-concurrent-collections@1": "java:atomicity",
  "java-values-and-methods@1": "java:reference-copy",
  "java-classes-and-records@1": "oop:records",
  "java-interfaces-and-composition@1": "oop:composition",
  "java-enums-and-sealed-models@1": "oop:sealed-models",
  "java-strings@1": "java:strings",
  "java-exceptions-and-resources@1": "java:exceptions",
  "java-lambdas-and-optional@1": "java:lambdas",
  "java-jvm-execution-and-reachability@1": "java:reachability",
  "java-thread-visibility-and-synchronization@1": "java:memory-model",
  "java-executors-and-cancellation@1": "java:executors",
};
export const extraPrompts: Record<string, string> = {
  "hld:case-export": "hld:queues",
  "lld:case-lending": "lld:reservation",
  "project:ownership": "project:ownership",
  "project:tradeoff": "project:tradeoff",
  "project:incident": "project:incident",
  "behavior:learning": "behavior:learning",
  "behavior:conflict": "behavior:conflict",
  "behavior:ownership": "behavior:ownership",
};
export type Concept = {
  id: string;
  name: string;
  subject: string;
  objective: string;
  route?: string;
};
export type Relation =
  | "Required prerequisite"
  | "Helpful prerequisite"
  | "Contrast"
  | "Application"
  | "Reinforcement"
  | "Shared pitfall"
  | "Engineering use"
  | "Related";
export type Edge = {
  from: string;
  to: string;
  kind: Relation;
  why: string;
  source: string;
  status: "Reviewed" | "Proposed";
};
export const areas: Record<string, string> = Object.fromEntries(
  Object.entries(subjects).filter(([key]) => !["any", "theory"].includes(key)),
);
export const nodes = new Map<string, Concept>();
export const aliases = new Map<string, string>();
export const edges: Edge[] = [];
const connect = (
  from: string,
  to: string,
  kind: Relation,
  why: string,
  source = "Cross-subject review · 20",
) => edges.push({ from, to, kind, why, source, status: "Reviewed" });
for (const { id, name, objective, route, prereqs } of curriculum) {
  nodes.set(id, { id, name, subject: id.split(":")[0], objective, route });
  aliases.set(route, id);
  const task = foundations[id];
  if ((task?.[0] ?? "") !== prereqs.join(","))
    throw Error("Review changed prerequisites for " + id);
  for (const pre of prereqs)
    connect(
      id,
      pre,
      "Helpful prerequisite",
      task[1],
      "Theory curriculum · " + id,
    );
}
const skills: Record<string, string> = {
  "project:ownership": "Explain an individual contribution",
  "project:tradeoff": "Defend an architecture decision",
  "project:incident": "Explain a debugging investigation",
  "behavior:learning": "Apply feedback",
  "behavior:conflict": "Resolve a technical disagreement",
  "behavior:ownership": "Take responsibility for a mistake",
};
for (const [id, name] of Object.entries(skills))
  nodes.set(id, {
    id,
    name,
    subject: "interview",
    objective:
      "Describe one real example, your decision and the evidence for its outcome.",
  });
for (const [name, slug] of Object.entries(families)) {
  const id = "dsa:" + slug;
  nodes.set(id, {
    id,
    name,
    subject: "dsa",
    objective:
      "Recognize when " +
      name.toLowerCase() +
      " fits. Trace an edge case and justify the cost.",
  });
  aliases.set(name, id);
}
for (const [id, key] of Object.entries(extraPrompts))
  aliases.set("#career/interviews/practice/" + id, key);
for (const { id } of curriculum)
  aliases.set("#career/interviews/practice/" + id, id);
for (const [key, [path, id]] of Object.entries(episodeMap))
  if (id) {
    aliases.set(key, id);
    aliases.set("#theory/" + path, id);
  }
for (const [key, id] of Object.entries(javaTopics)) aliases.set(key, id);
export const resolve = (id: string) => nodes.get(aliases.get(id) ?? id);

const links: [string, string, Relation, string][] = [
  [
    "oop:records",
    "java:reference-copy",
    "Helpful prerequisite",
    "Trace a mutable constructor argument after the caller changes it. Decide which object the record still reaches.",
  ],
  [
    "oop:encapsulation",
    "java:views",
    "Shared pitfall",
    "An unmodifiable view may still reflect changes through another reference. Compare it with an owned snapshot.",
  ],
  [
    "oop:object-contracts",
    "java:equality",
    "Application",
    "Check whether two equal value objects can be found using either one as a map key.",
  ],
  [
    "java:atomicity",
    "os:sync",
    "Reinforcement",
    "Interleave two read-modify-write sequences and identify the smallest critical section.",
  ],
  [
    "java:memory-model",
    "os:threads",
    "Helpful prerequisite",
    "Draw the threads and the state they share before tracing publication.",
  ],
  [
    "java:executors",
    "os:scheduling",
    "Contrast",
    "A task queue chooses pending work. The OS separately decides which runnable thread gets CPU time.",
  ],
  [
    "spring:transactions",
    "db:isolation",
    "Helpful prerequisite",
    "Trace what another transaction can observe while the service method is running. Separate visibility from the method boundary.",
  ],
  [
    "spring:transactions",
    "java:exceptions",
    "Application",
    "Trace which exception reaches the transaction interceptor and check the configured rollback policy.",
  ],
  [
    "spring:di",
    "java:reference-copy",
    "Reinforcement",
    "Trace whether two injected clients can modify the same collaborator.",
  ],
  [
    "spring:async",
    "java:memory-model",
    "Shared pitfall",
    "Check what state crosses the handoff to a worker and what the caller can still mutate.",
  ],
  [
    "spring:idempotency",
    "db:constraints",
    "Engineering use",
    "Race two attempts to claim one request key and explain which write establishes ownership.",
  ],
  [
    "hibernate:flush",
    "db:isolation",
    "Helpful prerequisite",
    "Compare sending SQL with committing it. Predict which values a second transaction can read.",
  ],
  [
    "hibernate:fetch",
    "db:joins",
    "Helpful prerequisite",
    "Count result rows for one parent and several children before comparing ORM fetch plans.",
  ],
  [
    "hibernate:fetch-pagination",
    "db:pagination",
    "Shared pitfall",
    "A row limit over joined children can split a parent. Compare paging parent keys first.",
  ],
  [
    "hibernate:locking",
    "db:conditional-update",
    "Application",
    "Trace which concurrent update matches a version predicate and how the other detects a conflict.",
  ],
  [
    "db:isolation",
    "java:memory-model",
    "Contrast",
    "Compare database snapshots with Java happens-before guarantees. A volatile access sets no database isolation level.",
  ],
  [
    "db:transactions",
    "java:atomicity",
    "Contrast",
    "Compare the scope of an in-memory atomic update with rollback across persistent writes.",
  ],
  [
    "db:locks",
    "os:deadlock",
    "Reinforcement",
    "Draw a wait cycle for two transactions holding different rows and compare resource ordering.",
  ],
  [
    "hld:reliability",
    "net:timeouts",
    "Helpful prerequisite",
    "Distinguish a lost acknowledgement from a rejected operation before choosing a retry policy.",
  ],
  [
    "hld:queues",
    "net:transport",
    "Contrast",
    "Transport delivery alone cannot prove a consumer committed an effect. Trace a lost acknowledgement.",
  ],
  [
    "hld:apis",
    "net:http",
    "Application",
    "Choose method semantics for a retried operation and explain where duplicate effects still need control.",
  ],
  [
    "hld:outbox",
    "db:isolation",
    "Engineering use",
    "Trace when a publisher can first see a committed outbox entry.",
  ],
  [
    "hld:partitioning",
    "java:atomicity",
    "Contrast",
    "Compare coordination inside one process with deciding which replica can accept a write during a partition.",
  ],
  [
    "hld:replication",
    "java:memory-model",
    "Contrast",
    "Compare propagation across replicas with visibility between threads. Neither guarantee transfers between models.",
  ],
  [
    "lld:reservation",
    "db:conditional-update",
    "Engineering use",
    "Carry a single-winner reservation invariant across multiple service processes.",
  ],
  [
    "lld:value-objects",
    "oop:records",
    "Application",
    "Test whether a value object still has stable equality after its input list changes.",
  ],
  [
    "devops:release",
    "hld:reliability",
    "Engineering use",
    "Choose a user-facing failure signal for halting a staged rollout.",
  ],
  [
    "devops:probes",
    "spring:actuator",
    "Application",
    "Compare a process that is alive with a service ready for traffic.",
  ],
  [
    "devops:backup",
    "db:backup",
    "Engineering use",
    "Recover a database at a chosen point and verify the replay boundary.",
  ],
  [
    "devops:ci",
    "spring:integration-tests",
    "Application",
    "Identify which dependencies must be started in CI to reproduce a persistence failure.",
  ],
  [
    "dsa:two-pointers",
    "dsa:arrays",
    "Helpful prerequisite",
    "Trace which array indices remain eligible after moving one endpoint.",
  ],
  [
    "dsa:binary",
    "dsa:arrays",
    "Helpful prerequisite",
    "Separate valid indices from the insertion position just past the last element.",
  ],
  [
    "dsa:stack",
    "dsa:arrays",
    "Helpful prerequisite",
    "Store indices and compare the last unresolved position with a new value.",
  ],
  [
    "dsa:queues",
    "dsa:lists",
    "Helpful prerequisite",
    "Trace head and tail during removal of the final linked queue item.",
  ],
  [
    "dsa:trees",
    "dsa:stack",
    "Helpful prerequisite",
    "Record which ancestors still require a visit during an iterative traversal.",
  ],
  [
    "dsa:heaps",
    "dsa:trees",
    "Helpful prerequisite",
    "Distinguish the complete shape of a heap from the ordering rule of a search tree.",
  ],
  [
    "dsa:backtracking",
    "dsa:stack",
    "Helpful prerequisite",
    "Identify the local state restored as each recursive call returns.",
  ],
  [
    "dsa:greedy",
    "dsa:arrays",
    "Helpful prerequisite",
    "Sort candidates by the proposed priority and trace a case where an early decision blocks a later one.",
  ],
  [
    "dsa:traversal",
    "dsa:queues",
    "Helpful prerequisite",
    "Trace layer order in breadth-first search and mark a vertex when it joins the frontier.",
  ],
  [
    "dsa:topological",
    "dsa:traversal",
    "Helpful prerequisite",
    "Compare visiting every vertex with respecting every directed dependency.",
  ],
  [
    "dsa:union",
    "dsa:traversal",
    "Helpful prerequisite",
    "Check a proposed component partition by exploring reachability in the undirected graph.",
  ],
  [
    "dsa:dp",
    "dsa:arrays",
    "Helpful prerequisite",
    "State precisely which subproblem each table index represents before reading its predecessors.",
  ],
  [
    "dsa:paths",
    "dsa:heaps",
    "Helpful prerequisite",
    "For non-negative weights trace how Dijkstra selects the next tentative distance. Compare a scan with a priority queue.",
  ],
  [
    "dsa:paths",
    "dsa:mst",
    "Contrast",
    "Compare minimizing each distance from one source with minimizing total construction cost. Try a triangle with unequal weights.",
  ],
  [
    "dsa:paths",
    "dsa:traversal",
    "Helpful prerequisite",
    "Compare FIFO discovery on equal-cost edges with a weighted path that improves after discovery.",
  ],
  [
    "dsa:mst",
    "dsa:union",
    "Application",
    "Track component membership when Kruskal considers a cycle-forming edge.",
  ],
  [
    "dsa:mst",
    "dsa:greedy",
    "Reinforcement",
    "Identify a cut respected by the current forest and justify an exchange across it.",
  ],
  [
    "dsa:dp",
    "dsa:backtracking",
    "Helpful prerequisite",
    "Draw two recursive histories. Can one state represent both without losing a legal future choice?",
  ],
  [
    "dsa:knapsack",
    "dsa:dp",
    "Required prerequisite",
    "For the table formulation define the item prefix and remaining capacity before deriving the update.",
  ],
  [
    "dsa:subsequences",
    "dsa:dp",
    "Application",
    "For a quadratic increasing-subsequence recurrence decide which earlier indices may precede the current value.",
  ],
  [
    "dsa:window",
    "dsa:two-pointers",
    "Helpful prerequisite",
    "Explain the condition that lets the left boundary advance without losing a valid candidate.",
  ],
  [
    "dsa:prefix",
    "dsa:window",
    "Contrast",
    "Try a negative element and test whether greedy shrinking remains safe for a sum target.",
  ],
  [
    "dsa:prefix",
    "dsa:arrays",
    "Application",
    "Use a frequency map of earlier prefix values to count matching ranges.",
  ],
  [
    "dsa:binary",
    "dsa:two-pointers",
    "Contrast",
    "Compare discarding half a monotone search space with discarding one dominated endpoint.",
  ],
  [
    "dsa:lists",
    "java:reference-copy",
    "Related",
    "Draw an alias to a list node before rewiring its successor. Which nodes remain reachable?",
  ],
  [
    "dsa:stack",
    "dsa:queues",
    "Contrast",
    "Trace how FIFO and LIFO removal change the order of pending visits.",
  ],
  [
    "dsa:trees",
    "dsa:traversal",
    "Reinforcement",
    "Compare tree traversal with a graph in which two paths can reach the same vertex.",
  ],
  [
    "dsa:topological",
    "dsa:queues",
    "Application",
    "Maintain a frontier of zero-indegree vertices and explain what a stalled frontier can mean.",
  ],
  [
    "dsa:tries",
    "dsa:trees",
    "Helpful prerequisite",
    "Trace a root-to-node prefix and distinguish a terminal marker from a leaf.",
  ],
  [
    "dsa:bits",
    "dsa:backtracking",
    "Application",
    "Represent used choices by a mask and restore the state on branch return.",
  ],
  [
    "dsa:intervals",
    "dsa:greedy",
    "Reinforcement",
    "For maximum count of disjoint intervals, defend the first finish time by exchange.",
  ],
  [
    "lld:scheduler",
    "dsa:heaps",
    "Engineering use",
    "Design a next-deadline queue and account for cancellations and equal deadlines.",
  ],
  [
    "lld:reservation",
    "dsa:intervals",
    "Application",
    "Define endpoint inclusion before deciding whether two bookings overlap.",
  ],
  [
    "hld:cache",
    "dsa:lists",
    "Engineering use",
    "Trace recency updates in an LRU with a key index and a doubly linked list.",
  ],
  [
    "hld:rate-limit",
    "dsa:window",
    "Application",
    "Expire old request timestamps and test the exact cutoff of a sliding rate limit.",
  ],
  [
    "hld:partitioning",
    "dsa:arrays",
    "Engineering use",
    "Compare a local hash lookup with partition selection when the number of shards changes.",
  ],
  [
    "devops:build",
    "dsa:topological",
    "Engineering use",
    "Find an executable build order from artifact dependencies and detect a cycle.",
  ],
  [
    "project:ownership",
    "lld:responsibilities",
    "Related",
    "Identify the component decision you owned and its observable effect.",
  ],
  [
    "project:tradeoff",
    "hld:requirements",
    "Application",
    "State the constraint that ruled out an alternative architecture.",
  ],
  [
    "project:incident",
    "devops:observability",
    "Reinforcement",
    "Connect a debugging hypothesis to a specific trace or measurement.",
  ],
  [
    "behavior:conflict",
    "project:tradeoff",
    "Related",
    "Reconstruct the engineering constraint that made the alternative credible.",
  ],
  [
    "behavior:learning",
    "lld:testing",
    "Related",
    "Give an example where review feedback changed a test or an interface.",
  ],
  [
    "behavior:ownership",
    "devops:incident",
    "Related",
    "Separate incident impact, personal responsibility and evidence of prevention.",
  ],
];
for (const args of links) connect(...args);
export function validateGraph(
  vertices: ReadonlyMap<string, Concept>,
  input: Edge[],
) {
  const seen = new Set<string>(),
    deps = new Map<string, string[]>();
  for (const e of input) {
    const id = e.from + "/" + e.to;
    if (
      !vertices.has(e.from) ||
      !vertices.has(e.to) ||
      e.from === e.to ||
      !e.why.trim() ||
      !e.source ||
      seen.has(id)
    )
      throw Error("Invalid relationship " + id);
    seen.add(id);
    if (e.status === "Reviewed" && e.kind.endsWith("prerequisite"))
      deps.set(e.from, [...(deps.get(e.from) ?? []), e.to]);
  }
  const done = new Set<string>();
  function visit(id: string, path: Set<string>) {
    if (path.has(id)) throw Error("Prerequisite cycle " + id);
    if (done.has(id)) return;
    path.add(id);
    for (const to of deps.get(id) ?? []) visit(to, path);
    path.delete(id);
    done.add(id);
  }
  for (const id of vertices.keys()) visit(id, new Set());
}
validateGraph(nodes, edges);
export const neighbors = new Map(
  [...nodes.keys()].map((id) => [
    id,
    edges.filter(
      (e) => e.status === "Reviewed" && (e.from === id || e.to === id),
    ),
  ]),
);
