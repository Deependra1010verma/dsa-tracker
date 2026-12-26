import { useEffect, useRef, useState } from "react";
import { api } from "../../utils/storageUtils";
import type { Source, Result } from "../../api/execution/contract";

type Frame = Result & { frame?: string; tree?: string; session?: string };
type Action = { click: [number, number] } | { key: string } | { text: string } | { scroll: number };
export function Preview({
  url,
  source,
  version,
  disabled,
}: {
  url: string;
  source: Source;
  version: string | null;
  disabled: boolean;
}) {
  const [width, resize] = useState(360),
    [count, record] = useState(0),
    [shot, show] = useState<Frame>(),
    [input, type] = useState(""),
    [busy, lock] = useState(false),
    [expired, expire] = useState(false);
  const controller = useRef<AbortController | undefined>(undefined);
  const token = useRef<string | undefined>(undefined);
  const seen = useRef<string | null>(null);
  useEffect(
    () => () => {
      controller.current?.abort();
      if (token.current)
        void api(url, {
          method: "POST",
          body: JSON.stringify({
            action: "release",
            session: token.current,
            op: crypto.randomUUID(),
          }),
        }).catch(() => {});
    },
    [url],
  );
  useEffect(() => {
    if (!token.current || busy || disabled || seen.current === version) return;
    const timer = setTimeout(() => void render([], width, true), 250);
    return () => clearTimeout(timer);
  }, [version, disabled, busy]);

  useEffect(() => {
    if (!shot?.session || busy) return;
    const timer = setTimeout(() => {
      token.current = undefined;
      expire(true);
    }, 12000);
    return () => clearTimeout(timer);
  }, [shot, busy]);

  async function render(next: Action[], size = width, resume = false) {
    if (disabled || busy || (resume && !token.current)) return;
    expire(false);
    lock(true);
    controller.current = new AbortController();
    try {
      const r = await api<Frame>(url, {
        method: "POST",
        signal: controller.current.signal,
        body: JSON.stringify({
          op: crypto.randomUUID(),
          action: "preview",
          expected: version,
          source,
          width: size,
          actions: next,
          session: resume ? token.current : undefined,
        }),
      });
      token.current = r.session;
      seen.current = version;
      show(r);
      if (r.session && !resume) type("");
      record(resume ? count + next.length : 0);
    } catch {
      token.current = undefined;
      show({ status: "infrastructure", stderr: "Preview stopped. Save changes and restart." });
    } finally {
      lock(false);
    }
  }
  const add = (action: Action) => void render([action], width, true);
  return (
    <div className="browser-preview" role="region" aria-label="Isolated preview">
      <div className="code-actions">
        <select
          aria-label="Preview width"
          value={width}
          disabled={busy || disabled || expired}
          onChange={(e) => {
            resize(+e.target.value);
            if (token.current) void render([], +e.target.value, true);
          }}
        >
          {[360, 768, 1100].map((v, i) => (
            <option key={v} value={v}>
              {["Phone", "Tablet", "Desktop"][i]} · {v}px
            </option>
          ))}
        </select>
        <button disabled={disabled || busy} onClick={() => void render([])}>
          {shot ? "Restart preview" : "Preview"}
        </button>
        {!expired && shot?.frame && (
          <button disabled={disabled || busy} onClick={() => void render([], width, true)}>
            Update frame
          </button>
        )}
        {busy && <button onClick={() => controller.current?.abort()}>Stop preview</button>}
      </div>
      {busy && <small role="status">Rendering in isolated Chromium…</small>}
      {shot && (
        <>
          {shot.frame && (
            <>
              <small>
                {expired
                  ? "Last frame · restart to interact."
                  : "Edits refresh while active. Idle limit 12 s."}{" "}
                <span role="status">
                  {count} {count === 1 ? "action" : "actions"} · {shot.ms} ms
                </span>
              </small>
              <img
                tabIndex={expired ? -1 : 0}
                aria-keyshortcuts="Enter ArrowUp ArrowDown ArrowLeft ArrowRight Backspace Escape"
                alt="Rendered exercise. Focus here to send keys."
                width={width}
                height={510}
                src={"data:image/jpeg;base64," + shot.frame}
                onKeyDown={(e) => {
                  if (
                    [
                      "Enter",
                      "ArrowUp",
                      "ArrowDown",
                      "ArrowLeft",
                      "ArrowRight",
                      "Escape",
                      "Backspace",
                    ].includes(e.key)
                  ) {
                    e.preventDefault();
                    add({ key: e.key });
                  }
                }}
                onClick={(e) => {
                  const box = e.currentTarget.getBoundingClientRect();
                  add({
                    click: [
                      Math.round(((e.clientX - box.left) * width) / box.width),
                      Math.round(((e.clientY - box.top) * 510) / box.height),
                    ],
                  });
                }}
              />
              <fieldset
                aria-label="Send input to the preview"
                disabled={disabled || expired}
                aria-busy={busy}
                className="code-actions"
              >
                {["Tab", "Shift+Tab", "Enter", "Escape"].map((key) => (
                  <button key={key} onClick={() => add({ key })}>
                    {key}
                  </button>
                ))}
                <input
                  aria-label="Text for focused control"
                  placeholder="Type text"
                  maxLength={100}
                  value={input}
                  onChange={(e) => type(e.target.value)}
                />
                <button
                  disabled={!input || busy || expired}
                  onClick={() => {
                    add({ text: input });
                    type("");
                  }}
                >
                  Type
                </button>
                <button onClick={() => add({ scroll: 300 })}>Scroll down</button>
                <button onClick={() => add({ scroll: -300 })}>Scroll up</button>
              </fieldset>
              <details>
                <summary>Text preview and controls</summary>
                <pre aria-live="polite">{shot.tree || "No accessible content found."}</pre>
              </details>
            </>
          )}
          {(shot.stderr || !shot.frame) && <pre role="alert">{shot.stderr || shot.status}</pre>}
          {(shot.trace || shot.stdout) && (
            <details>
              <summary>Console and requests</summary>
              <pre>{[shot.stdout, shot.trace].join("\n")}</pre>
            </details>
          )}
        </>
      )}
    </div>
  );
}
