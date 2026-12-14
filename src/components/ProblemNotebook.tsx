import { useRef, useState } from "react";
import type { Problem, ProblemFormState } from "../appTypes";
import { StudyMarkdown } from "./StudyMarkdown";

const sections = [
  "My understanding of the problem",
  "Brute-force approach",
  "Optimized approach",
  "Key intuition",
  "Pattern recognition",
  "Important invariants",
  "Mistakes and misconceptions",
  "Edge cases",
  "Time complexity",
  "Space complexity",
  "Interview explanation",
  "Revision notes",
];
const formats = [
  ["Heading", "H", "## ", ""],
  ["Bold", "B", "**", "**"],
  ["Italic", "I", "*", "*"],
  ["List", "•", "- ", ""],
  ["Checklist", "☑", "- [ ] ", ""],
  ["Inline code", "<>", "`", "`"],
  ["C++ block", "C++", "\n```cpp\n", "\n```\n"],
  ["Link", "↗", "[", "](https://)"],
  ["Table", "▦", "\n| Column | Value |\n| --- | --- |\n| ", " |  |\n"],
] as const;
type Props = {
  problem: Problem;
  form: ProblemFormState;
  setForm: React.Dispatch<React.SetStateAction<ProblemFormState>>;
  onSave: () => void;
};
export function ProblemNotebook({ problem, form, setForm, onSave }: Props) {
  const editor = useRef<HTMLTextAreaElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(false);
  const [finding, setFinding] = useState(false);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  function insert(prefix: string, suffix = "") {
    const el = editor.current;
    if (!el) return;
    el.focus();
    const start = el.selectionStart;
    const selected = el.value.slice(start, el.selectionEnd);
    // Native insertion joins typing and toolbar edits in the same browser undo stack.
    if (document.execCommand("insertText", false, prefix + selected + suffix))
      el.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selected.length,
      );
  }
  function openSearch() {
    setPreview(false);
    setFinding(true);
    requestAnimationFrame(() => search.current?.focus());
  }
  function find() {
    const el = editor.current;
    if (!el || !query) return;
    const body = el.value.toLowerCase(),
      needle = query.toLowerCase();
    let at = body.indexOf(needle, el.selectionEnd);
    if (at < 0) at = body.indexOf(needle);
    if (at < 0) {
      setMessage("No matches");
      return;
    }
    el.focus();
    el.setSelectionRange(at, at + query.length);
    setMessage("Match selected");
  }
  return (
    <section
      className="problem-notebook"
      aria-label="Problem notes"
      onKeyDown={(event) => {
        if (!event.metaKey && !event.ctrlKey) return;
        const key = event.key.toLowerCase();
        if (["s", "f", "b", "i"].includes(key)) {
          event.preventDefault();
          if (key === "s") onSave();
          else if (key === "f") openSearch();
          else if (!preview)
            insert(key === "b" ? "**" : "*", key === "b" ? "**" : "*");
        }
      }}
    >
      <div className="notebook-bar">
        <div className="note-modes">
          {["Write", "Preview"].map((label, i) => (
            <button
              key={label}
              aria-pressed={preview === Boolean(i)}
              onClick={() => setPreview(Boolean(i))}
            >
              {label}
            </button>
          ))}
        </div>
        <button onClick={openSearch}>Find in note</button>
      </div>
      {finding && (
        <div className="note-find">
          <input
            aria-label="Find text in note"
            ref={search}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setMessage("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") find();
            }}
          />
          <button onClick={find}>Find next</button>
          <button onClick={() => setFinding(false)}>Close search</button>
          <span role="status">{message}</span>
        </div>
      )}
      {!preview && (
        <div
          className="note-format"
          role="group"
          aria-label="Markdown formatting"
        >
          {formats.map(([label, icon, prefix, suffix]) => (
            <button
              key={label}
              aria-label={label}
              title={label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insert(prefix, suffix)}
            >
              {icon}
            </button>
          ))}
          {["Undo", "Redo"].map((label) => (
            <button
              key={label}
              onClick={() => {
                editor.current?.focus();
                document.execCommand(label.toLowerCase());
              }}
            >
              {label}
            </button>
          ))}
          <select
            aria-label="Insert note section"
            value=""
            onChange={(e) => insert("\n## " + e.target.value + "\n\n")}
          >
            <option value="">Insert section…</option>
            {sections.map((section) => (
              <option key={section}>{section}</option>
            ))}
          </select>
        </div>
      )}
      <div className="note-paper">
        {preview && (
          <>
            {form.longNote ? (
              <StudyMarkdown text={form.longNote} />
            ) : (
              <p>Nothing to preview yet.</p>
            )}
          </>
        )}
        <textarea
          hidden={preview}
          aria-label="Problem note"
          ref={editor}
          value={form.longNote}
          onChange={(e) => setForm((p) => ({ ...p, longNote: e.target.value }))}
          placeholder="Write your reasoning here…"
          spellCheck
        />
      </div>
      <div className="note-foot">
        <span>
          {form.longNote.trim() ? form.longNote.trim().split(/\s+/).length : 0}{" "}
          words
        </span>
        <span>Markdown supported</span>
      </div>
      <details open={form.shortNote ? true : undefined}>
        <summary>Short note</summary>
        <input
          aria-label="Short note"
          value={form.shortNote}
          onChange={(e) =>
            setForm((p) => ({ ...p, shortNote: e.target.value }))
          }
        />
      </details>
      {!!problem.studyVersions?.length && (
        <details>
          <summary>Note history</summary>
          {problem.studyVersions
            .slice()
            .reverse()
            .map((v, i) => (
              <details key={v.at + i}>
                <summary>{new Date(v.at).toLocaleString()}</summary>
                <pre>
                  {v.fields.shortNote}\n{v.fields.longNote}
                </pre>
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Restore these note fields? Your current notes will be kept in version history.",
                      )
                    )
                      setForm((p) => ({
                        ...p,
                        longNote: v.fields.longNote ?? p.longNote,
                        shortNote: v.fields.shortNote ?? p.shortNote,
                      }));
                  }}
                >
                  Restore these notes
                </button>
              </details>
            ))}
        </details>
      )}
    </section>
  );
}
