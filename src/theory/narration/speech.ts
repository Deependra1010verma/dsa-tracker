export type Language = "en" | "hinglish";
const acronyms: Record<string, string> = {
  JVM: "J V M",
  GC: "G C",
  J1: "J one",
  B1: "B one",
  DNS: "D N S",
  TCP: "T C P",
  TLS: "T L S",
  HTTP: "H T T P",
  HTTPS: "H T T P S",
  SQL: "S Q L",
  OS: "O S",
  HTML: "H T M L",
  IPv4: "I P version four",
};
export const spokenText = (text: string) =>
  text.replace(/\bAtomicInteger\b/g, "atomic integer")
    .replace(/\bhappens-before\b/gi, "happens before")
    .replace(/\bincrementAndGet\b/g, "increment and get").replace(
    /\b(JVM|GC|J1|B1|DNS|TCP|TLS|HTTPS?|SQL|OS|HTML|IPv4)\b/g,
    (token) => acronyms[token],
  );
