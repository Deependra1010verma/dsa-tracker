import { journey } from "./catalog.js";
import type { Topic } from "./journey.js";
export const subjectOrder = [
  "java",
  "oop",
  "db",
  "hibernate",
  "spring",
  "os",
  "net",
  "lld",
  "hld",
  "devops",
  "frontend",
];
export const courseTopics = subjectOrder.flatMap((id) =>
  journey.subjects.find((s) => s.id === id)!.modules.flatMap((m) => m.topics),
);
// Follow the published graph. Priority changes the destination, never the evidence.
export function missing(t: Topic, done: ReadonlySet<string>): Topic {
  const id = t.prereqs.find((x) => !done.has(x));
  return id ? missing(journey.topics.get(id)!, done) : t;
}
export function courseOrder(focus: string, done: ReadonlySet<string>) {
  const priority = courseTopics.filter((t) => t.subject === focus);
  const root = priority.find((t) => !done.has(t.id));
  if (root) {
    const target = missing(root, done);
    if (!priority.includes(target)) priority.unshift(target);
  }
  return [...priority, ...courseTopics.filter((t) => !priority.includes(t))];
}
