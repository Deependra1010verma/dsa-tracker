import type { Exercise } from "../learning/javaCollections.js";
import { exerciseFor, lessons } from "../learning/lessons.js";
import {
  javaCollectionsRef, javaEqualityRef, javaOrderingRef, javaGenericsRef, javaViewsRef, javaIterationRef,
  javaStreamsRef, javaCollectorsRef, javaParallelRef, javaCustomCollectorsRef, javaInternalsRef,
  javaConcurrentCollectionsRef, type LearningReference,
} from "../learning/identity.js";
import type { InterviewMode } from "./contract.js";

export const scenario = "A backend service ingests batches of scheduled jobs. It claims retries by ID, admits work into a bounded queue and produces a daily settlement report.";
type SeededExercise = string | readonly [string, number];
type TopicQuestions = {
  topic: LearningReference; key: string; foundation: SeededExercise; advanced: SeededExercise;
  case: readonly [string, string, string, string, string];
  followUps: readonly [string, string, string];
  selfAssess?: true;
};
// The case tuple stores the prompt, correct choice, two distractors and the reason.
const sections: readonly TopicQuestions[] = [
  {
    topic: javaCollectionsRef, key: "selection", foundation: "contract", advanced: "queue-output",
    case: ["During admission, you need membership for already-seen immutable IDs. Order and counts are irrelevant. What structure directly expresses this requirement?",
      "HashSet", "PriorityQueue", "ArrayList scanned per job",
      "A set expresses uniqueness. HashSet gives expected constant-time membership when keys disperse well."],
    followUps: ["How would you bound the remembered IDs?", "Would a duplicate refresh retention?", "What must change if deduplication spans service instances?"],
  },
  {
    topic: javaEqualityRef, key: "keys", foundation: "hash-contract", advanced: ["collision-invoices", 2],
    case: ["A worker may change a job’s priority after admission. What should identify the same job in the claims map?",
      "An immutable job ID with matching equals and hashCode", "The current priority together with status", "Only the result of hashCode",
      "Immutable identity preserves lookup across edits. A hash can be shared by unequal keys, so collisions do not define logical equality."],
    followUps: ["What fields belong in the key?", "Explain what happens when two unequal keys land in one bucket.", "How would you detect changed equality behavior during a release?"],
    selfAssess: true,
  },
  {
    topic: javaOrderingRef, key: "ordering", foundation: "natural-order", advanced: "int-overflow",
    case: ["A TreeSet keeps scheduled jobs ordered by deadline. Two distinct jobs can share a deadline. How should the comparator keep both while preserving deadline order?",
      "Compare deadline, then an immutable unique job ID", "Compare deadline only", "Return 1 for every tie",
      "TreeSet uses compare(a,b)==0 as its equivalence for membership. An explicit stable tie-break preserves distinct jobs without breaking comparator laws."],
    followUps: ["Which field establishes priority?", "How would you handle null deadlines?", "Which comparator laws should an extreme-value fixture check?"],
  },
  {
    topic: javaGenericsRef, key: "types", foundation: "typed-source", advanced: ["wildcard-variant", 0],
    case: ["A method reads Job objects from callers’ lists with different Job subclasses. It adds nothing to the source. Which input type accepts those callers safely?",
      "List<? extends Job>", "List<Job> only", "List<? super Job>",
      "The upper-bounded wildcard describes a producer of Job values. List<Subtype> is not a subtype of List<Job>."],
    followUps: ["Which input and output types would a copy utility expose?", "Which operations remain legal on each wildcard?", "Where would you validate raw legacy input?"],
    selfAssess: true,
  },
  {
    topic: javaViewsRef, key: "ownership", foundation: "copy-contract", advanced: "map-views",
    case: ["A report must preserve job amounts after the request mutates both the original list and its mutable Job objects. Which snapshot meets both requirements?",
      "Create immutable value records for each job and store them in an independent list", "Wrap the source with Collections.unmodifiableList", "Call List.copyOf on the list of mutable Jobs",
      "A backed wrapper shares structure. A shallow copy owns its structure but still shares mutable elements. Snapshot the required values as well."],
    followUps: ["What changes when the original collection grows?", "What changes when one Job is edited?", "How will you define and test the null policy?"],
  },
  {
    topic: javaIterationRef, key: "traversal", foundation: "iterator-state", advanced: "cursor-output",
    case: ["A single worker scans a mutable ArrayList of expired jobs and removes them. Each test is a pure predicate. Which operation expresses this safely in one pass through the collection API?",
      "Call removeIf with the expiry predicate", "Call list.remove inside enhanced for", "Assume a fail-fast exception protects the result",
      "removeIf owns the mutation. A direct structural edit during enhanced for bypasses the cursor, and fail-fast detection is best-effort."],
    followUps: ["When is Iterator.remove legal?", "Why is catching ConcurrentModificationException not a fix?", "How should the design change if workers share the list?"],
    selfAssess: true,
  },
  {
    topic: javaStreamsRef, key: "streams", foundation: "stream-contract", advanced: "empty-reduce",
    case: ["The report needs the first matching job in encounter order. It may stop once found. What terminal fits a sequential ordered stream?",
      "filter(predicate).findFirst()", "filter(predicate).count()", "filter(predicate).findAny() with an ordering guarantee",
      "findFirst honors encounter order and short-circuits. count answers another question and findAny makes no first-match guarantee."],
    followUps: ["Which operations are lazy?", "What is the empty result?", "When would timeouts or ordered early exits make a loop clearer?"],
  },
  {
    topic: javaCollectorsRef, key: "collectors", foundation: "container-contract", advanced: "duplicate-map",
    case: ["The input has one row per job. The report needs the total cents per region, and a region can occur many times. Which reduction directly models that?",
      "groupingBy(region, summingLong(cents))", "toMap(region, cents) without a merge", "partitioningBy(job -> true)",
      "A downstream sum combines all rows in each group. The two-argument toMap rejects duplicate keys, and partitioningBy yields Boolean groups."],
    followUps: ["How will you present region keys in a stable order?", "What must a duplicate-key merge specify?", "How do empty input and absent groups differ?"],
    selfAssess: true,
  },
  {
    topic: javaParallelRef, key: "reduce", foundation: "parallel-contract", advanced: ["reduction-variant", 2],
    case: ["The batch’s integer subtotals sum exactly. The report also charges one fixed fee per entire batch. How do you preserve sequential and split results?",
      "Use zero and addition for subtotals, then apply the fee once", "Use the fee as each partition’s starting value", "Fold with subtraction in arrival order and allow arbitrary splits",
      "Zero is neutral. A fee seeded into every partition repeats, and subtraction depends on parenthesization."],
    followUps: ["Show the identity and compatibility equations for your design.", "What would change if an output field preserved order?", "Which measurements would make parallel execution a good choice?"],
  },
  {
    topic: javaCustomCollectorsRef, key: "custom", foundation: "collector-lifecycle", advanced: ["lifecycle-variant", 1],
    case: ["A custom report combiner adds both totals but keeps only the left IDs. What assertion catches the defect even when the count and cents agree?",
      "Compare the full finished reports across ordered split trees, including all IDs", "Assert only the sum from sequential execution", "Declare UNORDERED to allow dropping right-side IDs",
      "All required fields contribute to equivalence. UNORDERED can relax order comparison, but it does not permit losing evidence."],
    followUps: ["How do you test supplier independence?", "How do you probe empty-state identity?", "What characteristic would let the runtime skip a finisher?"],
    selfAssess: true,
  },
  {
    topic: javaInternalsRef, key: "internals", foundation: "amortized-append", advanced: "collision-threshold",
    case: ["The report appends records, then reads at arbitrary indices. The batch size is usually known. What is a defensible first choice?",
      "Reserve ArrayList capacity from the estimate and measure", "Use LinkedList because all indexed operations are constant-time", "Choose a PriorityQueue because its iterator sorts",
      "An ArrayList gives constant-time indexed access and amortized append. Reserving appropriate capacity can reduce copies, while actual allocation and latency require measurement."],
    followUps: ["What work occurs during one growth?", "What memory trade-off does over-allocation introduce?", "What part of the HashMap tree-bin story depends on OpenJDK?"],
  },
  {
    topic: javaConcurrentCollectionsRef, key: "handoff", foundation: "wrapper-lock", advanced: ["handoff-variant", 0],
    case: ["Two workers race to claim the same ID. A bounded queue may then reject the job. Which protocol addresses both boundaries within one process?",
      "Use an atomic per-key claim and define recoverable handling if offer fails", "Check containsKey, then put and assume acceptance", "Check remainingCapacity once and treat that as a reservation",
      "An atomic claim prevents duplicate winners. Admission is its own atomic operation. Failed admission needs a deliberate release or retry protocol."],
    followUps: ["What prevents two winners for one ID?", "What happens if admission fails after a claim?", "How would you test it with a barrier and extend it across processes?"],
    selfAssess: true,
  },
];

export type QuestionRole = "foundation" | "advanced" | "case" | "follow-up";
export type BankQuestion = Exercise & {
  id: string; topic: LearningReference; role: QuestionRole; sourceUrls: readonly string[];
  mistake?: string; from?: { exercise: string; seed: number };
};
export const dispatchReportExamples = [
  { className: "DispatchSettlement", jobs: 'new Job("J7", "west", 60), new Job("J2", "east", 20),\n            new Job("J3", "west", -15), new Job("J1", "east", 10)',
    output: "east:J1,J2/30\nwest:J3,J7/45", variant: "Regional ledger" },
  { className: "DispatchRefund", jobs: 'new Job("R7", "south", -15), new Job("R2", "north", 60),\n            new Job("R1", "south", 15), new Job("R3", "north", -80)',
    output: "north:R2,R3/-20\nsouth:R1,R7/0", variant: "Refund ledger" },
  { className: "DispatchSingleRegion", jobs: 'new Job("J4", "west", 11), new Job("J12", "west", 5),\n            new Job("J1", "west", -2)',
    output: "west:J1,J12,J4/14", variant: "One-region ledger" },
].map(({ className, jobs, output, variant }) => ({
  className, output, variant,
  source: `import java.util.*;
import java.util.stream.Collectors;

class ${className} {
    record Job(String id, String region, int cents) {}
    public static void main(String[] args) {
        var incoming = new ArrayList<>(List.of(
            ${jobs}));
        var snapshot = List.copyOf(incoming);
        incoming.clear();
        var grouped = snapshot.stream().sorted(Comparator.comparing(Job::id))
            .collect(Collectors.groupingBy(Job::region, TreeMap::new, Collectors.toList()));
        grouped.forEach((region, jobs) -> {
            String ids = jobs.stream().map(Job::id).collect(Collectors.joining(","));
            int cents = jobs.stream().mapToInt(Job::cents).sum();
            System.out.println(region + ":" + ids + "/" + cents);
        });
    }
}
`,
}));
function buildGroup(section: TopicQuestions): BankQuestion[] {
  const { topic, key } = section;
  const sourceUrls = lessons[topic].content.sources.map(([, url]) => url);
  const [prompt, expected, firstTrap, secondTrap, explanation] = section.case;
  const identity = (role: QuestionRole) => "q" + seedRank(13, key + "/" + role).toString(36);
  const existing = (role: "foundation" | "advanced"): BankQuestion => {
    const entry = section[role];
    const [exercise, seed] = typeof entry === "string" ? [entry, 0] : entry;
    const reviewed = exerciseFor(topic, exercise, seed);
    if (!reviewed?.expected) throw new Error("Invalid objective capstone exercise " + key + "/" + exercise);
    return { ...reviewed, id: identity(role), topic, role, sourceUrls, from: { exercise, seed },
      mistake: reviewed.recallAnswer };
  };
  const settlementCases = key === "collectors" ? dispatchReportExamples.map<BankQuestion>((example, index) => ({
    id: "q" + seedRank(13, key + "/settlement/" + index).toString(36), title: "Dispatch case · " + example.variant, topic, role: "case", sourceUrls: [
      "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#copyOf(java.util.Collection)",
      ...sourceUrls,
    ],
    mode: "output", prompt: scenario + "\n\nPredict the printed lines for this settlement snapshot. Use the exact region:ids/cents format.",
    source: example.source, expected: example.output,
    explanation: "The snapshot retains the original immutable records. The TreeMap orders regions. Each group keeps lexicographic ID encounter order, so J12 comes before J4 when both are present. Negative amounts reduce the regional total.",
    mistake: "Treating the immutable snapshot as a backed view, or assuming group order and within-group order are the same rule.",
  })) : [];
  const practical: BankQuestion = {
    id: identity("case"), title: "Dispatch case · " + lessons[topic].content.title,
    topic, role: "case", sourceUrls, mode: "choice", prompt: scenario + "\n\n" + prompt,
    expected, options: [expected, firstTrap, secondTrap], explanation, mistake: firstTrap,
  };
  return [
    existing("foundation"), existing("advanced"),
    practical,
    { id: identity("follow-up"), title: "Interview follow-up · " + lessons[topic].content.title,
      topic, role: "follow-up", sourceUrls, mode: section.selfAssess ? "rubric" : "response",
      prompt: scenario + "\n\n" + section.followUps.join("\n"),
      options: section.selfAssess ? ["I can defend the design and test its limits", "I covered some of the reasoning", "I need another attempt"] : undefined,
      followUps: [explanation, ...section.followUps],
      explanation: section.selfAssess ? "This is a self-rating. Use the criteria below to review your reasoning."
        : "This response is ungraded. Use the follow-ups and reference reasoning to review your design." },
    ...settlementCases,
  ];
}
export const questionGroups = sections.map(buildGroup);
export const questionBank = questionGroups.flat();
const byId = new Map(questionBank.map((question) => [question.id, question]));
export const getQuestion = (id: string) => byId.get(id);

function seedRank(seed: number, value: string): number {
  let hash = 2166136261;
  for (const char of String(seed) + "/" + value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  // Mix the final bits so nearby seeds and role suffixes do not sort in the same order.
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}
const compare = (a: string, b: string) => a < b ? -1 : a === b ? 0 : 1;
function seededOrder<T>(values: readonly T[], seed: number, key: (value: T) => string) {
  return [...values].sort((a, b) => seedRank(seed, key(a)) - seedRank(seed, key(b)) || compare(key(a), key(b)));
}
const eligible: Record<InterviewMode, readonly QuestionRole[]> = {
  foundation: ["foundation", "case"], advanced: ["advanced", "case"],
  mixed: ["foundation", "advanced", "case"], practical: ["case", "advanced"],
};
export function selectQuestions(mode: InterviewMode, seed: number, avoid: readonly string[]) {
  const recent = new Set(avoid);
  const groups = seededOrder(questionGroups, seed, ([question]) => question.topic);
  const followUps = mode === "mixed" || mode === "practical" ? (["response", "rubric"] as const).map((kind) => {
    const candidates = groups.filter((group) => group[3].mode === kind);
    return candidates.find((group) => !recent.has(group[3].id)) ?? candidates[0];
  }) : [];
  const objective = groups.filter((group) => !followUps.includes(group)).map((group, index) => {
    const ranked = seededOrder(group.filter(({ role }) => eligible[mode].includes(role)), seed, ({ id }) => id);
    const fresh = ranked.filter(({ id }) => !recent.has(id));
    const candidates = fresh.length ? fresh : ranked;
    const preferredRole = mode === "foundation" ? "foundation" : mode === "advanced" ? "advanced" : mode === "practical" ? "case"
      : index < 3 ? "foundation" : index < 6 ? "advanced" : "case";
    // Eight questions in the dedicated modes prefer their characteristic format or difficulty.
    const preferred = index < 8 && candidates.find(({ role }) => role === preferredRole);
    return (preferred || candidates[0]).id;
  });
  return [...objective, ...followUps.map((group) => group[3].id)];
}
export function questionOptions(question: BankQuestion, seed: number) {
  return question.mode !== "rubric" && question.options
    ? seededOrder(question.options, seed, (option) => question.id + "/" + option)
    : question.options;
}
