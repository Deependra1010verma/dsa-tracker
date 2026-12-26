import { useEffect, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { java } from "@codemirror/lang-java";
import { keymap } from "@codemirror/view";
import { indentWithTab, indentSelection } from "@codemirror/commands";
import { oneDark } from "@codemirror/theme-one-dark";
export default function Editor({
  jump,
  value,
  change,
  file,
}: {
  jump?: { line: number };
  value: string;
  change: (s: string) => void;
  file: string;
}) {
  const host = useRef<HTMLDivElement>(null),
    listener = useRef(change),
    view = useRef<EditorView | null>(null);
  listener.current = change;
  useEffect(() => {
    const editor = new EditorView({
      doc: value,
      parent: host.current!,
      extensions: [
        basicSetup,
        file.endsWith(".java")
          ? java()
          : file.endsWith(".css")
            ? css()
            : file.endsWith(".html")
              ? html()
              : javascript({ jsx: file.endsWith("x"), typescript: /\.tsx?$/.test(file) }),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({
          "aria-label": (file.endsWith(".java") ? "Java" : "Browser") + " source for " + file,
          "aria-describedby": "java-keys",
          autocorrect: "off",
          autocapitalize: "off",
        }),
        ...(document.documentElement.dataset.theme === "dark" ? [oneDark] : []),
        keymap.of([indentWithTab, { key: "Mod-Alt-i", run: indentSelection }]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) listener.current(update.state.doc.toString());
        }),
      ],
    });
    editor.scrollDOM.tabIndex = 0;
    editor.scrollDOM.setAttribute(
      "aria-label",
      file.endsWith(".java") ? "Scrollable Java editor" : "Scrollable browser editor",
    );
    editor.scrollDOM.setAttribute("role", "group");
    view.current = editor;
    return () => editor.destroy();
  }, [file]);
  useEffect(() => {
    const editor = view.current;
    if (!editor || !jump) return;
    const line = editor.state.doc.line(Math.max(1, Math.min(editor.state.doc.lines, jump.line)));
    editor.dispatch({ selection: { anchor: line.from }, scrollIntoView: true });
    editor.focus();
  }, [jump]);
  return <div className="code-sheet" ref={host} />;
}
