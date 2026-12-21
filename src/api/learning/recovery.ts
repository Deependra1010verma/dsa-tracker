import { journey } from "./catalog.js";
const probes: Record<string, [string, string][]> = {
  "java:equality": [
    ["oop:object-contracts", "Would two equal customer IDs have the same hash?"],
    ["java:reference-copy", "Could another reference mutate a field used by the key?"],
  ],
  "spring:transactions": [
    ["spring:service", "Did the caller cross the Spring proxy or call a method on this?"],
    ["db:transactions", "Which writes belong to the same database commit?"],
    ["hibernate:transactions", "Did a flush happen before a later rollback?"],
  ],
  "hibernate:n-plus-one": [
    ["hibernate:associations", "Which relationship is traversed once per parent?"],
    ["hibernate:fetch", "When is the related row fetched? Count statements for two parents."],
  ],
  "hld:queues": [
    ["spring:idempotency", "What if the write commits but the acknowledgement is lost?"],
    ["hld:ownership", "Which service owns the durable deduplication decision?"],
  ],
  "spring:resilience": [
    ["spring:idempotency", "Can a timed-out mutation be repeated safely?"],
    ["net:timeouts", "Can the original request still be running?"],
  ],
  "frontend:state": [
    ["frontend:closures", "Which render supplied the value captured by this callback?"],
  ],
  "frontend:effects": [
    ["frontend:closures", "What did the callback capture?"],
    ["frontend:state", "Which updates depend on the previous state?"],
  ],
  "frontend:races": [
    ["frontend:effects", "Which operation owns cleanup?"],
    ["frontend:state", "Can an earlier request replace a newer result?"],
  ],
};
export function diagnostic(id: string) {
  const t = journey.topics.get(id);
  return (
    probes[id] ??
    t?.prereqs.map((x) => [
      x,
      "Can you explain how " + journey.topics.get(x)!.title + " affects this example?",
    ]) ??
    []
  ).map(([target, question]) => ({ target, question, title: journey.topics.get(target)!.title }));
}
export type Recovery = {
  origin: string;
  subject: string;
  target: string;
  steps: string[];
  question: string;
};
