import { Fragment } from "react";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";

export const solutionTemplate =
  "## Brute-force approach\n\n## Improved approach\n\n## Optimal approach\n\n## Time and space complexity\n\n## Edge cases\n\n## Lessons learned\n";

function inline(text: string) {
  return text
    .split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g)
    .map((s, i) =>
      s.startsWith("**") && s.endsWith("**") ? (
        <strong key={i}>{s.slice(2, -2)}</strong>
      ) : s.startsWith("`") && s.endsWith("`") ? (
        <code key={i}>{s.slice(1, -1)}</code>
      ) : (
        <Fragment key={i}>{s}</Fragment>
      ),
    );
}
// A small Markdown subset rendered exclusively as React text nodes.
export function StudyMarkdown({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("```")) {
      const lang = line.slice(3).trim() || "cpp";
      const code = [];
      while (++i < lines.length && !lines[i].startsWith("```"))
        code.push(lines[i]);
      blocks.push(
        <SyntaxCodeBlock key={i} language={lang} code={code.join("\n")} />,
      );
    } else if (/^#{1,6} /.test(line))
      blocks.push(<h4 key={i}>{inline(line.replace(/^#+ /, ""))}</h4>);
    else if (/^[-*] /.test(line)) {
      const start = i,
        items = [line.slice(2)];
      while (i + 1 < lines.length && /^[-*] /.test(lines[i + 1]))
        items.push(lines[++i].slice(2));
      blocks.push(
        <ul key={start}>
          {items.map((t, n) => (
            <li key={n}>{inline(t)}</li>
          ))}
        </ul>,
      );
    } else if (line) blocks.push(<p key={i}>{inline(line)}</p>);
  }
  return <article className="study-markdown">{blocks}</article>;
}
