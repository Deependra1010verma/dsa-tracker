import { courseTopic, previewResult } from "../theory/continuation";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../utils/storageUtils";
import data from "../theory/curriculum-index.json";
import { conceptRoute, learningPaths } from "../theory/curriculumRoutes";
import { workspaceCommands } from "../workspaceNavigation";
type Index = {
  problems: { id: string; title: string; key?: string; set: string }[];
  patterns: string[];
  prompts: { title: string; route: string; id: string }[];
};
type Result = {
  label: string;
  kind: string;
  terms: string;
  url?: string;
  id?: string;
  pattern?: string;
};
export default function WorkspaceFinder({
  close,
  openProblem,
  navigate,
}: {
  close: () => void;
  openProblem: (id: string) => void;
  navigate: (href: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null);
  const [index, set] = useState<Index>(),
    [error, fail] = useState(""),
    [q, query] = useState(""),
    [family, select] = useState(""),
    [members, list] = useState<Result[]>([]),
    [retry, again] = useState(0);
  useEffect(() => {
    const d = ref.current!,
      origin = document.activeElement as HTMLElement;
    d.showModal();
    input.current?.focus();
    return () => {
      d.close();
      origin?.focus();
    };
  }, []);
  useEffect(() => {
    const c = new AbortController();
    fail("");
    api<Index>("/api/discovery", { signal: c.signal })
      .then(set)
      .catch((e) => {
        if (!c.signal.aborted) fail(e.message);
      });
    return () => c.abort();
  }, [retry]);
  useEffect(() => {
    list([]);
    if (!family) return;
    const c = new AbortController();
    api<{ members: Index["problems"] }>(
      "/api/dsa-evidence/pattern?name=" + encodeURIComponent(family),
      { signal: c.signal },
    )
      .then((x) =>
        list(
          x.members.map((p) => ({
            label: p.title,
            id: p.id,
            kind: p.set,
            terms: p.title,
          })),
        ),
      )
      .catch((e) => {
        if (!c.signal.aborted) fail(e.message);
      });
    return () => c.abort();
  }, [family, retry]);
  const searching = !!q.trim();
  const sources = useMemo(() => {
    const items: Result[] = [
    ...workspaceCommands.filter(destination => searching || ["Home", "Problems & roadmap", "Study Tutor"].includes(destination.label))
      .map(destination => ({
        label: destination.label, kind: "Go to " + destination.workspace, terms: "workspace", url: destination.href,
      })),
    ...learningPaths.map((p) => ({
      label: p.name,
      kind: "Learning path",
      terms: p.description,
      url: conceptRoute(p.lessons[0]),
    })),
    ...data.flatMap((s) => [
      {
        label: s.title,
        kind: "Subject",
        terms: s.area,
        url: "#learn/subject/" + s.area,
      },
      ...s.concepts.map((c) => ({
        label: c.title,
        kind: "Concept",
        terms: c.id + " " + c.name + " " + s.title + (c.id === "java:equality" ? " hash keys" : ""),
        url: courseTopic(c.id) + "/overview",
      })),
    ]),
    ...(index?.patterns ?? []).map((p) => ({
      label: p,
      kind: "Pattern family",
      terms: "DSA",
      pattern: p,
    })),
    ...(index?.problems ?? []).map((p) => ({
      label: p.title,
      kind: "DSA · " + p.set,
      terms: p.id + " " + (p.key ?? ""),
      id: p.id,
    })),
    ...(index?.prompts ?? []).flatMap(p => {
      const round = {label: p.title, kind: "Saved interview round", terms: p.id, url: "#career/interviews/practice/" + p.id};
      return p.route.startsWith("#theory/")
        ? [{label: p.title, kind: "Interview prompt · Public lesson", terms: p.id, url: p.route}, round]
        : [{...round, kind: "Interview prompt · Protected case"}];
    }),
  ];
    return items.map(item => ({...item, text: [item.label,item.kind,item.terms].join(" ").toLowerCase()}));
  }, [index, searching]);
  const words = q.trim().toLowerCase().split(/\s+/);
  const filtered = family
    ? members
    : sources.filter((r) =>
        words.every((w) =>
          r.text.includes(w),
        ),
      );
  function open(r: Result) {
    if (r.pattern) {
      select(r.pattern);
      return;
    }
    close();
    if (r.id) openProblem(r.id);
    else if (r.url) navigate(previewResult(r.url));
  }
  return (
    <dialog
      ref={ref}
      className="workspace-finder"
      aria-labelledby="finder-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          close();
          return;
        }
        if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
        const buttons = Array.from(
          ref.current!.querySelectorAll<HTMLButtonElement>(
            ".finder-results button",
          ),
        );
        if (!buttons.length) return;
        e.preventDefault();
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = i < 0 ? (e.key === "ArrowUp" ? buttons.length - 1 : 0) :
          (i + (e.key === "ArrowUp" ? -1 : 1) + buttons.length) % buttons.length;
        buttons[next].focus();
      }}
    >
      <header>
        <h2 id="finder-title">Find learning material</h2>
        <button onClick={close}>Close</button>
      </header>
      <input
        ref={input}
        type="search"
        aria-label="Search learning material"
        placeholder="Concept, problem, pattern or interview prompt"
        value={q}
        onChange={(e) => {
          select("");
          query(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && filtered[0] && !e.nativeEvent.isComposing) {
            // Closing the dialog restores focus. Don't also activate the caller.
            e.preventDefault();
            open(filtered[0]);
          }
        }}
      />
      {family && (
        <button onClick={() => select("")}>← Results · {family}</button>
      )}
      <p role="status">
        {error
          ? "Search partially unavailable"
          : !index
            ? "Loading problem and interview index…"
            : filtered.length + (filtered.length === 1 ? " match" : " matches")}
        {filtered.length > 40 ? " · first 40 shown" : ""}
      </p>
      {error && (
        <button onClick={() => again((n) => n + 1)}>Retry search</button>
      )}
      <ul className="finder-results">
        {filtered.slice(0, 40).map((r, i) => (
          <li key={i}>
            <button onClick={() => open(r)}>
              <small>{r.kind}</small>
              <span>{r.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
