import type { Format, PaperValue, Part } from "../../api/career/papers";
import { formats } from "../../api/career/papers";
import type { Profile } from "../../api/career/studio";

type Guide = { skills: string[]; prompts: Record<string, string> };
export const guides: Record<Format, Guide> = {
  readme: {
    skills: ["hld:requirements", "devops:config", "devops:deployment"],
    prompts: {
      Overview:
        "What does the repository let someone try today? Name the current scope.",
      Problem: "What breaks for the intended audience without this project?",
      "Intended users": "Describe roles using fictional identities only.",
      "Core functionality":
        "Describe working paths separately from plans. Link one acceptance check.",
      "Technology stack":
        "Which runtime and database versions did you actually use?",
      Architecture:
        "Trace one request and the component responsible for each step.",
      "Database design":
        "Which constraint protects the most important invariant?",
      Installation:
        "List prerequisites and setup steps that another developer could reproduce from a clean checkout.",
      Environment:
        "List variable names and purposes only. Keep all values out.",
      "Running locally":
        "Supply commands and a visible readiness signal. Use fenced code for commands.",
      API: "Show a sanitized example and expected refusal.",
      Testing: "How can someone run a small check and tell if it fails?",
      Deployment: "What must be configured, monitored and rolled back?",
      Screenshots:
        "Describe a redacted screenshot and give a relative link to the reviewed file.",
      "Known limitations":
        "What cannot be done yet? Include any assumptions about scale.",
      "Future improvements":
        "What would you try next and which observation justifies it?",
      License:
        "Include only if a license has been chosen. Check the repository for the exact terms.",
    },
  },
  requirements: {
    skills: [
      "hld:requirements",
      "lld:requirements",
      "spring:security-boundary",
    ],
    prompts: {
      "Objective and roles":
        "Identify the actor, the decision they need to make and who can refuse it.",
      "Functional requirements":
        "Give each behavior an ID. Specify actor, input, state change and observable response.",
      "Use cases":
        "Walk one success, an invalid request and a forbidden request through preconditions and postconditions.",
      "Non-functional requirements":
        "Give load, percentile, duration, target latency and tolerated failure. Record how reliability will be checked.",
      Security:
        "Which principal owns the record? Specify what must never appear in denials or logs.",
      "Constraints and exclusions":
        "State platform or cost constraints and one explicit non-goal.",
      "Acceptance criteria":
        "Cite a milestone. Write Given, When and Then with observable and persisted outcomes. State how to disprove each requirement.",
    },
  },
  architecture: {
    skills: ["hld:ownership", "lld:responsibilities", "hld:reliability"],
    prompts: {
      "System boundary":
        "Which users, services, stores and external dependencies are involved? Mark proposed parts separately.",
      "Components and responsibilities":
        "Allocate ownership, interface and invariant to each component. Explain one low-level collaboration.",
      "Request lifecycle":
        "Follow one request from authentication through authorization, validation, transaction and response.",
      "Data flow diagram":
        "Use a fenced text diagram with arrows, ownership and trust boundaries. Describe where state changes. No executable diagrams.",
      "Failure handling":
        "Trace a timeout or partial failure. Who retries and how are duplicate effects avoided?",
      "Deployment topology":
        "Where does each process run and which dependencies must be ready? Identify a single point of failure.",
    },
  },
  api: {
    skills: ["net:http", "spring:validation", "spring:idempotency"],
    prompts: {
      "Method and endpoint":
        "Specify method, path, version, purpose and intended side effects.",
      "Authentication and permissions":
        "Name the authentication scheme and ownership check. Omit all credentials.",
      Inputs:
        "List path and query parameters, types, required fields, limits and request body. Use fictional examples.",
      Responses:
        "Show a redacted response example, status codes, validation errors and refusal behavior.",
      Retries:
        "If a response is lost, what identifies a retry? Cover a reused key with different input and concurrent requests.",
    },
  },
  database: {
    skills: [
      "db:constraints",
      "db:transactions",
      "db:query-plan",
      "hibernate:associations",
    ],
    prompts: {
      Relationships:
        "Draw an ER sketch with cardinality, optionality and owner boundaries.",
      Schema:
        "Document tables or collections, fields, primary and foreign keys, unique constraints and deletion rules.",
      Indexes:
        "Which access path justifies each index? Explain the write cost and the plan you inspected.",
      Transactions:
        "What must commit together? Show two racing writes and the invariant after rollback.",
      "Lifecycle and migrations":
        "Cover retention, deletion, backfill, reader compatibility and the last safe rollback point.",
    },
  },
  decision: {
    skills: ["lld:boundaries", "hld:scaling"],
    prompts: {
      Context:
        "Link a versioned decision. What requirement and constraint forced this choice?",
      Alternatives:
        "Compare two viable options against the same workload, cost and failure model.",
      Decision:
        "Explain the chosen mechanism and why it fits the project scale.",
      Consequences:
        "List benefits, costs, risks and an observable reason to revisit this choice.",
      "Review and supersession":
        "Which earlier choice changed? Record its version and the evidence behind the change.",
    },
  },
  testing: {
    skills: [
      "lld:testing",
      "spring:integration-tests",
      "spring:security-testing",
    ],
    prompts: {
      Strategy:
        "Map risks and requirements to unit, integration and regression tests. Which boundary needs a real dependency?",
      Scenarios:
        "Provide initial state, action, expected effect and an independent check of persisted state.",
      "Failure and security":
        "Which timeout, denial, concurrent operation and secret exposure paths need checks?",
      "Observed results":
        "Pin a report. Identify build, environment and sample. Separate simulated behavior from actual observations.",
      Performance:
        "Describe method, baseline, sample size, workload, units and variability before claiming improvement.",
      "Defects and gaps":
        "What failed? What was skipped? Explain what passing checks cannot establish.",
    },
  },
  incident: {
    skills: ["devops:incident", "hld:observability", "lld:testing"],
    prompts: {
      "Problem and symptoms":
        "What was expected? Quote a redacted observation with the affected version and scope.",
      Investigation:
        "Cite a debugging record. Which competing explanations did you test and what ruled one out?",
      "Root cause":
        "Trace the mechanism from trigger to observable failure. Identify any remaining uncertainty.",
      "Alternatives and correction":
        "What did you change yourself? Explain one rejected fix and the trade-off.",
      Verification:
        "Show how the original reproducer behaved before and after the correction. Cite a report.",
      Lessons:
        "Which regression check or operational signal would reveal a recurrence?",
    },
  },
  portfolio: {
    skills: ["hld:requirements", "lld:boundaries", "lld:testing"],
    prompts: {
      "Problem and audience":
        "Who needed this and what practical constraint shaped the solution?",
      "Implemented scope":
        "Which path works today? Cite the relevant milestone and distinguish work in progress.",
      "My contribution":
        "What did you personally design, implement or verify? Attribute team contributions.",
      "Stack and architecture":
        "Explain one important boundary and the technology choice behind it.",
      "Engineering decision":
        "Pin a decision and explain a rejected alternative.",
      "Challenge and evidence":
        "Describe a difficult failure, how you found it and the evidence for your correction.",
      "Quality and tests":
        "State testing limits, actual observations and remaining risk.",
      "Repository and deployment":
        "Enter approved public links only. Distinguish a local demo from a live deployment.",
      Limitations: "State unfinished work and explicitly excluded scope.",
    },
  },
  resume: {
    skills: ["hld:hld-interview", "lld:lld-interview"],
    prompts: {
      Contribution:
        "One claim per section. Start with your action, name the mechanism you changed and identify scope. Avoid implying sole ownership of team work.",
      Outcome:
        "What observable behavior changed? Include a number only with a measurement, method and baseline.",
      "Technical trade-off":
        "Describe one constraint you addressed and the cost of that choice.",
    },
  },
  interview: {
    skills: ["hld:hld-interview", "db:db-interview", "spring:spring-interview"],
    prompts: {
      "Problem and role":
        "Explain the user problem in 30 seconds. What was your responsibility?",
      "Architecture and technology":
        "Trace a request. Why this stack and which simpler approach did you reject?",
      "Database and concurrency":
        "Which invariant survives two concurrent writes? Explain the transaction boundary.",
      "API and security":
        "How does a retry behave? What prevents a caller reading another person's data?",
      "Testing and failure":
        "Which real challenge changed your design? Reconstruct a failing check and its repair.",
      "Deployment and scalability":
        "Which resource would saturate first at higher load? Describe a safe release and rollback.",
      "Trade-offs": "Cite a decision. What new evidence would reverse it?",
    },
  },
};
export const blankPart = (id: string, heading: string): Part => ({
  id,
  heading,
  body: "",
  basis: "Unverified",
  source: null,
});
export function outline(kind: Format): PaperValue {
  return {
    kind,
    title: formats[kind][0],
    sections: Object.keys(guides[kind].prompts).map((heading, i) =>
      blankPart("s" + i, heading),
    ),
  };
}
export function suggest(x: PaperValue, p: Profile): PaperValue {
  const seed: Record<string, string> = {
    Overview: p.objective,
    Problem: p.problem,
    "Intended users": p.users,
    "Technology stack": p.stack,
    "Core functionality": p.requirements,
  };
  return {
    ...x,
    title: x.title === formats.readme[0] ? p.name : x.title,
    sections: x.sections.map((s) =>
      s.body || !Object.hasOwn(seed, s.heading) || !seed[s.heading]
        ? s
        : { ...s, body: seed[s.heading], basis: "Proposed" },
    ),
  };
}
