import { useEffect, useRef, useState } from "react";
import type { GeneralNote } from "../api/types";
import { useDialog } from "../hooks/useDialog";
import { draftSlot, readLocal, writeLocal } from "../utils/drafts";
import { api } from "../utils/storageUtils";
import { solutionTemplate, StudyMarkdown } from "./StudyMarkdown";

type Draft = {
  fields: Partial<GeneralNote>;
  id: string;
  version?: number;
  existing: boolean;
};
const identity = () => crypto.randomUUID().replaceAll("-", "").slice(0, 24);
const categories = [
  "Algorithmic Patterns",
  "Data Structures",
  "Mistakes & Anti-Patterns",
  "Interview Strategy",
  "Language & Syntax",
  "System Design",
] as const;

export function GeneralNoteModal({
  note,
  learningItem,
  onClose,
  onSaved,
}: {
  note: GeneralNote | null;
  learningItem?: string;
  onClose: () => void;
  onSaved: (note: GeneralNote) => void;
}) {
  const slot = draftSlot("note:" + (note?._id ?? (learningItem ? "new:" + learningItem : "new")));
  const [recovered] = useState(() => readLocal<Draft>(slot));
  const [draft, setDraft] = useState<Draft>(
    () =>
      recovered ?? {
        fields: note ?? {
          title: "",
          content: "",
          category: learningItem ? "Language & Syntax" : "Algorithmic Patterns",
          ...(learningItem ? { learningItem } : {}),
          tags: [],
        },
        id: note?._id ?? identity(),
        version: note?.__v ?? 0,
        existing: !!note,
      },
  );
  const live = useRef(draft);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [state, status] = useState(recovered ? "Recovered draft" : "Ready");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const [history, setHistory] = useState<GeneralNote["history"]>();
  const [writable, setWritable] = useState(true);
  const fields = draft.fields;
  const update = (next: Draft) => {
    live.current = next;
    setDraft(next);
    setWritable(writeLocal(slot, next));
    setError("");
    status("Unsaved changes");
  };
  function edit(patch: Partial<GeneralNote>) {
    update({ ...live.current, fields: { ...live.current.fields, ...patch } });
  }
  async function save(close = false) {
    const submitted = live.current;
    if (busy.current || !submitted.fields.title?.trim()) return;
    busy.current = true;
    status("Saving…");
    setError("");
    try {
      const { note: saved } = await api<{ note: GeneralNote }>(
        submitted.existing
          ? "/api/general-notes/" + submitted.id
          : "/api/general-notes",
        {
          method: submitted.existing ? "PATCH" : "POST",
          body: JSON.stringify({
            ...submitted.fields,
            ...(submitted.existing
              ? { expectedVersion: submitted.version }
              : { clientId: submitted.id }),
          }),
        },
      );
      onSaved(saved);
      if (!mounted.current) {
        const pending = readLocal<Draft>(slot);
        if (JSON.stringify(pending) === JSON.stringify(submitted))
          writeLocal(slot);
        return;
      }
      const changed = live.current !== submitted;
      const next = {
        ...live.current,
        fields: { ...live.current.fields, updatedAt: saved.updatedAt },
        id: saved._id,
        version: saved.__v ?? 0,
        existing: true,
      };
      live.current = next;
      setDraft(next);
      if (changed) {
        setWritable(writeLocal(slot, next));
        status("Unsaved changes");
      } else {
        writeLocal(slot);
        status(
          "Saved · " +
            new Date(saved.updatedAt ?? Date.now()).toLocaleTimeString(),
        );
        if (close) onClose();
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Save failed";
      setError(msg);
      status(
        !navigator.onLine
          ? "Offline · draft retained"
          : msg.toLowerCase().includes("conflict")
            ? "Conflict · draft retained"
            : "Save failed",
      );
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    if (
      !["Recovered draft", "Unsaved changes"].includes(state) ||
      !fields.title?.trim()
    )
      return;
    const t = window.setTimeout(() => void save(), 1500);
    return () => clearTimeout(t);
  }, [state, draft]);
  const dialog = useDialog<HTMLDivElement>(true, onClose);
  function download() {
    const a = document.createElement("a"),
      url = URL.createObjectURL(
        new Blob([markdown()], { type: "text/markdown" }),
      );
    a.href = url;
    a.download = (fields.title || "study-note") + ".md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function markdown() {
    return [
      "# " + (fields.title || "Study note"),
      fields.summary,
      fields.content,
      ...(fields.keyTakeaways ?? []).map((t) => "- " + t),
      ...(fields.mistakesToAvoid ?? []).map((m) =>
        [m.mistake || m.whatWentWrong, m.whyBad || m.whyItFailed, m.correctFix]
          .filter(Boolean)
          .join("\n"),
      ),
      ...(fields.codeSnippets ?? []).map((s) =>
        [s.title, "```" + (s.language || "cpp"), s.code, "```", s.explanation]
          .filter(Boolean)
          .join("\n"),
      ),
    ]
      .filter(Boolean)
      .join("\n\n");
  }
  return (
    <div className="gnote-modal-backdrop">
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Study note editor"
        className="gnote-modal-dialog notebook"
      >
        <header className="gnote-modal-header">
          <h3>{draft.existing ? "Edit study note" : "New study note"}</h3>
          <button aria-label="Close note editor" onClick={onClose}>
            ×
          </button>
        </header>
        <div
          className="gnote-modal-form"
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "s") {
              e.preventDefault();
              void save();
            }
          }}
        >
          {draft.existing && fields.updatedAt && (
            <small>
              Last persisted {new Date(fields.updatedAt).toLocaleString()}
            </small>
          )}
          <label>
            Note Title *
            <input
              className="gnote-form-input"
              value={fields.title ?? ""}
              onChange={(e) => edit({ title: e.target.value })}
            />
          </label>
          <div className="notebook-tools">
            <button aria-pressed={preview} onClick={() => setPreview(!preview)}>
              {preview ? "Write" : "Preview Markdown"}
            </button>
            <button
              onClick={() =>
                edit({
                  content: (fields.content ?? "") + "\n" + solutionTemplate,
                })
              }
            >
              Insert solution outline
            </button>
            <button
              onClick={() =>
                edit({ content: (fields.content ?? "") + "\n```cpp\n\n```\n" })
              }
            >
              Insert code
            </button>
          </div>
          {preview ? (
            <StudyMarkdown text={fields.content ?? ""} />
          ) : (
            <label>
              Markdown
              <textarea
                aria-label="Markdown"
                className="gnote-form-textarea notebook-page"
                rows={11}
                placeholder="Record the idea, an edge case, or a solution…"
                value={fields.content ?? ""}
                onChange={(e) => edit({ content: e.target.value })}
              />
            </label>
          )}
          <details>
            <summary>Organization and structured notes</summary>
            <label>
              Summary
              <input
                value={fields.summary ?? ""}
                onChange={(e) => edit({ summary: e.target.value })}
              />
            </label>
            <label>
              Category
              <select
                value={fields.category}
                onChange={(e) =>
                  edit({ category: e.target.value as GeneralNote["category"] })
                }
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Importance
              <select
                value={fields.importance ?? "Important"}
                onChange={(e) =>
                  edit({
                    importance: e.target.value as GeneralNote["importance"],
                  })
                }
              >
                {["Essential", "Important", "Good to Know"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Tags, separated by commas
              <input
                value={(fields.tags ?? []).join(",")}
                onChange={(e) => edit({ tags: e.target.value.split(",") })}
              />
            </label>
            <label>
              Key findings, one per line
              <textarea
                value={(fields.keyTakeaways ?? []).join("\n")}
                onChange={(e) =>
                  edit({ keyTakeaways: e.target.value.split("\n") })
                }
              />
            </label>
            {(fields.codeSnippets ?? []).map((s, i) => (
              <fieldset key={i}>
                <legend>Snippet {i + 1}</legend>
                {(["title", "language", "code", "explanation"] as const).map(
                  (k) => (
                    <label key={k}>
                      {k}
                      <textarea
                        value={s[k] ?? ""}
                        onChange={(e) =>
                          edit({
                            codeSnippets: fields.codeSnippets?.map((v, n) =>
                              n === i ? { ...v, [k]: e.target.value } : v,
                            ),
                          })
                        }
                      />
                    </label>
                  ),
                )}
              </fieldset>
            ))}
            <button
              onClick={() =>
                edit({
                  codeSnippets: [
                    ...(fields.codeSnippets ?? []),
                    { language: "cpp", code: "" },
                  ],
                })
              }
            >
              Add snippet
            </button>
            {(fields.mistakesToAvoid ?? []).map((m, i) => (
              <fieldset key={i}>
                <legend>Mistake {i + 1}</legend>
                {(["mistake", "whyBad", "correctFix"] as const).map((k) => (
                  <label key={k}>
                    {k}
                    <textarea
                      value={m[k] ?? ""}
                      onChange={(e) =>
                        edit({
                          mistakesToAvoid: fields.mistakesToAvoid?.map(
                            (v, n) =>
                              n === i ? { ...v, [k]: e.target.value } : v,
                          ),
                        })
                      }
                    />
                  </label>
                ))}
              </fieldset>
            ))}
            <button
              onClick={() =>
                edit({
                  mistakesToAvoid: [
                    ...(fields.mistakesToAvoid ?? []),
                    { mistake: "" },
                  ],
                })
              }
            >
              Add mistake
            </button>
          </details>
          <div className="notebook-tools">
            <button onClick={download}>Export Markdown</button>
            <button
              onClick={() =>
                void navigator.clipboard
                  .writeText(markdown())
                  .catch(() =>
                    setError("Copy unavailable. Use Export Markdown."),
                  )
              }
            >
              Copy
            </button>
            {draft.existing && (
              <button
                onClick={async () => {
                  try {
                    setHistory(
                      (
                        await api<Pick<GeneralNote, "history">>(
                          "/api/general-notes/" + draft.id + "/history",
                        )
                      ).history ?? [],
                    );
                  } catch {
                    setError("Could not load history.");
                  }
                }}
              >
                Version history
              </button>
            )}
          </div>
          {history && (
            <div>
              {history.length === 0
                ? "No earlier versions."
                : history.map((h, i) => (
                    <button key={i} onClick={() => edit(h.fields)}>
                      Use version from {new Date(h.at).toLocaleString()}
                    </button>
                  ))}
            </div>
          )}
          {error && (
            <div role="alert">
              {error}{" "}
              <button
                onClick={() => {
                  update({
                    id: identity(),
                    existing: false,
                    version: 0,
                    fields: {
                      ...fields,
                      title: (fields.title ?? "") + " (copy)",
                    },
                  });
                }}
              >
                Save as a new copy
              </button>
            </div>
          )}
          <footer className="gnote-modal-footer">
            <span role="status">
              {state}
              {!writable ? " · browser storage unavailable" : ""}
            </span>
            <button
              className="primary-btn"
              disabled={state === "Saving…" || !fields.title?.trim()}
              onClick={() => void save(true)}
            >
              {draft.existing ? "Save Changes" : "Create Note"}
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
