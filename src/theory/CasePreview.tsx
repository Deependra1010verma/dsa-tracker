import { useState } from "react";
import { conceptRoute } from "./curriculumRoutes";

// Each example concerns the public lesson. Opening it creates no assessment evidence.
export const cases = [
  {
    id: "java:reference-copy",
    subject: "Core Java",
    title: "Two names, one order",
    before: "caller → [A] ← parameter",
    change: "parameter.add(B)",
    question: "What does the caller see?",
    after: "caller → [A, B]",
    why: "The call copied a reference. Both references still reach the list that changed.",
  },
  {
    id: "oop:dispatch",
    subject: "OOP",
    title: "Which receipt prints?",
    before: "Receipt r = new EmailReceipt()",
    change: "r.send()",
    question: "Which instance method runs?",
    after: "EmailReceipt.send()",
    why: "For an overridden instance method the runtime receiver selects the implementation.",
  },
  {
    id: "db:conditional-update",
    subject: "Databases",
    title: "Sell the last seat",
    before: "seats = 0",
    change: "UPDATE … WHERE seats > 0",
    question: "How many rows qualify?",
    after: "0 rows updated",
    why: "At zero the predicate is false. The service must inspect the affected row count before confirming a sale.",
  },
  {
    id: "hibernate:n-plus-one",
    subject: "Hibernate",
    title: "Where did the queries come from?",
    before: "1 query → 8 orders",
    change: "Read each lazy collection",
    question:
      "With one fetch per order, no batching or cache, how many queries?",
    after: "1 + 8 = 9 queries",
    why: "Each uninitialized collection needs its own load under these assumptions. Inspect the emitted SQL to check a real mapping.",
  },
  {
    id: "os:faults",
    subject: "Operating systems",
    title: "One address, two lookups",
    before: "TLB has no entry",
    change: "Page table → present mapping",
    question: "Does this miss require a page fault?",
    after: "Translation can proceed",
    why: "A translation cache miss can be resolved from a valid mapping. A missing page and a missing cached translation are different events.",
  },
  {
    id: "net:dns-cache",
    subject: "Networks",
    title: "Ask the resolver again?",
    before: "Cached A record · TTL 60 s",
    change: "Same lookup, 20 s later",
    question: "Can a conforming cache reuse this unexpired answer?",
    after: "40 s of TTL remain",
    why: "The cached answer is eligible for reuse, assuming no eviction or invalidation. A DNS lookup does not always reach the authoritative server.",
  },
  {
    id: "spring:transactions",
    subject: "Spring Boot",
    title: "Follow the proxy boundary",
    before: "Client → Spring proxy → service",
    change: "service calls this.save()",
    question:
      "In ordinary proxy mode, does that inner call cross the proxy again?",
    after: "Inner call stays on the target",
    why: "Self-invocation skips the proxy interceptor. An existing outer transaction may still cover the work.",
  },
  {
    id: "lld:value-objects",
    subject: "Low-level design",
    title: "Can these prices be added?",
    before: "Money(10, USD)",
    change: "+ Money(5, INR)",
    question: "If addition requires the same currency, what should happen?",
    after: "Reject the currency mismatch",
    why: "A money value carries both amount and currency. A conversion policy needs an explicit rate and rounding rule.",
  },
  {
    id: "hld:queues",
    subject: "High-level design",
    title: "The worker lost its receipt",
    before: "Job 42 → durable write",
    change: "Worker stops before ACK",
    question:
      "Under at-least-once delivery, what should the next worker expect?",
    after: "Job 42 may arrive again",
    why: "The side effect may already exist. Use a stable operation identity and an atomic check where the effect is recorded.",
  },
  {
    id: "devops:ci",
    subject: "DevOps & cloud",
    title: "Which artifact reached staging?",
    before: "Commit A → artifact digest D",
    change: "Promote digest D to staging",
    question: "Why promote the built artifact?",
    after: "Staging uses the same bytes",
    why: "A content digest identifies artifact contents. Rebuilding the same commit can pick up different dependencies or build inputs.",
  },
] as const;
export function CasePreview({ id }: { id: string }) {
  const [opened, set] = useState(false),
    c = cases.find((c) => c.id === id);
  if (!c) return null;
  return (
    <section className="concept-case">
      <h2>{c.title}</h2>
      <div className="case-strip">
        <code>{c.before}</code>
        <span>{c.change}</span>
      </div>
      <p>{c.question}</p>
      <button
        className="secondary-btn"
        aria-expanded={opened}
        onClick={() => set(!opened)}
      >
        {opened ? "Hide walkthrough" : "Trace the result"}
      </button>
      {opened && (
        <div>
          <strong>{c.after}</strong>
          <p>{c.why}</p>
        </div>
      )}
    </section>
  );
}
export function SubjectShelf() {
  return (
    <details className="subject-shelf" open>
      <summary>Explore ten subjects by engineering question</summary>
      <ul>
        {cases.map((c) => (
          <li key={c.id}>
            <small>{c.subject}</small>
            <a href={conceptRoute(c.id)}>{c.title}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}
