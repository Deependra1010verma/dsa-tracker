import { formats, trace, type PaperValue } from "../../api/career/papers";
import type { Studio } from "../../api/career/studio";

// Export is a projection of selected publication text only. No artifact, profile,
// URL, history or hidden source field is ever serialized into the download.
const privatePattern =
  /-----BEGIN [\w ]*PRIVATE KEY|(?:gh[pousr]_|github_pat_|sk-[a-z0-9_-]{10}|AKIA[A-Z0-9]{16}|eyJ[\w-]+\.[\w-]+\.)|(?:bearer|basic)\s+[a-z0-9+/_=-]{6,}|(?:password|passwd|secret|api[-_ ]?key|token|authorization|cookie|private[-_ ]?key|access[-_ ]?key|connection[-_ ]?string)["'\x60 ]*\s*(?:[:=]|\bis\b)\s*\S|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|(?:mongodb(?:\+srv)?|postgres(?:ql)?|redis|mysql|file|ssh):|(?:^|\s)\/(?:Users|home)\/|(?:^|\s)[A-Z_][A-Z0-9_]*\s*=\s*\S/im;
function unsafeMarkdown(s: string) {
  if (
    Array.from(s).some(
      (c) =>
        c.charCodeAt(0) === 127 ||
        (c.charCodeAt(0) < 32 && !"\n\r\t".includes(c)),
    )
  )
    return true;
  if (
    /[<][!/?a-z]|!\s*\[|(?:javascript|data|vbscript|http|blob)\s*:|[\u200b-\u200f\u202a-\u202e\u2066-\u2069]|&#|&colon;|(?:\x60{3,}|~{3,})\s*(?:mermaid|geojson|topojson|stl)|\[[^\]\n]+\]:/im.test(
      s,
    )
  )
    return true;
  for (const match of s.matchAll(/https?:\/\/[^\s)\]]+/gi)) {
    try {
      const u = new URL(match[0]);
      if (
        u.protocol !== "https:" ||
        u.username ||
        u.password ||
        u.search ||
        u.hash ||
        /^(localhost|127\.|0\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)|\.(internal|local)$/i.test(
          u.hostname,
        )
      )
        return true;
    } catch {
      return true;
    }
  }
  for (const [, target] of s.matchAll(/\]\s*\(\s*([^)]*)\)/g)) {
    if (
      !/^(?:https:\/\/[^\s]+|[a-z0-9_./#-]+)$/i.test(target) ||
      target.startsWith("//") ||
      target.includes("..")
    )
      return true;
  }
  return false;
}
export function projectState(p: Studio) {
  const active = p.stages.filter((m) => !m.removed);
  return !active.length
    ? "Scope only"
    : active.every((m) => m.status === "Learner completed")
      ? "All active milestones completed by learner declaration"
      : "Work in progress";
}
export function markdown(
  p: Studio,
  x: PaperValue,
  ids: string[],
  redactions: string[],
) {
  const chosen = x.sections.filter((s) => ids.includes(s.id) && s.body.trim());
  if (!chosen.length) throw Error("Select a section to preview.");
  if (chosen.some((s) => s.source && trace(p, s.source).reason))
    throw Error(
      "Resolve changed or withdrawn sources before exporting the selected sections.",
    );
  const terms = redactions
    .map((s) => s.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  if (terms.length > 40 || terms.join("").length > 2400)
    throw Error(
      "Use up to 40 phrases. Remove longer passages from a separate draft.",
    );
  // Only replace original text. Never expand an inserted marker, status or attribution.
  function mask(text: string) {
    if (!terms.length) return text;
    let out = "";
    for (let i = 0; i < text.length;) {
      const found = terms.find((t) => text.startsWith(t, i));
      if (found) {
        out += "[redacted]";
        i += found.length;
      } else out += text[i++];
    }
    return out;
  }
  const blocks = chosen.map((s) => {
    const tag = "*" + s.basis + "*";
    const body = mask(s.body.trim());
    return x.kind === "resume"
      ? "- " + body + " — " + tag
      : "## " + mask(s.heading) + "\n\n" + tag + "\n\n" + body;
  });
  const output =
    ["# " + mask(x.title), "> " + projectState(p), ...blocks].join("\n\n") +
    "\n";
  const normalized = output.normalize("NFKC");
  if (privatePattern.test(normalized))
    throw Error(
      "Possible credential, environment value or private identifier. Redact it before download.",
    );
  if (unsafeMarkdown(normalized))
    throw Error(
      "Use plain text, fenced text diagrams and simple HTTPS or relative links. Remove HTML, embeds, private hosts and URL parameters.",
    );
  return { file: formats[x.kind][1], output };
}
