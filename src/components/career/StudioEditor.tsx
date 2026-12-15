import { useEffect, useState, type ReactNode } from "react";
import { draftSlot, readLocal, writeLocal } from "../../utils/drafts";
import curriculum from "../../api/tutor/catalog";
const uid = () => crypto.randomUUID();
type Draft<T> = { value: T; base: T; version: string; id: string };
export type Update<T> = (changes: Partial<T>) => void;
export function Editor<T extends object>({
  initial,
  version = "",
  slot,
  submit,
  label,
  children,
  existing,
  validate,
}: {
  validate?: (value: T) => string;
  initial: T;
  version?: string;
  slot: string;
  submit: (x: T, id: string) => Promise<boolean>;
  label: string;
  children: (x: T, update: Update<T>) => ReactNode;
  existing?: (id: string) => string | undefined;
}) {
  const key = draftSlot("studio/" + slot);
  const [draft, set] = useState(() => readLocal<Draft<T>>(key)),
    [warning, warn] = useState(false);
  const [fresh] = useState(uid);
  // A retried request may have reached MongoDB before its reply was lost.
  // Clear only a byte-equivalent draft acknowledged by a new server version.
  const acknowledged = !!(
    version &&
    draft &&
    version !== draft.version &&
    JSON.stringify(draft.value) === JSON.stringify(initial)
  );
  useEffect(() => {
    if (acknowledged) {
      set(undefined);
      warn(!writeLocal(key));
    }
  }, [acknowledged, key]);
  const data = draft?.value ?? initial;
  const mismatch =
    !acknowledged &&
    draft &&
    (draft.version !== version ||
      JSON.stringify(draft.base) !== JSON.stringify(initial));
  const issue = validate?.(data);
  const already = draft && existing?.(draft.id);
  function keep(value?: Draft<T>) {
    set(value);
    warn(!writeLocal(key, value));
  }
  function update(patch: Partial<T>) {
    keep({
      value: { ...data, ...patch },
      base: draft?.base ?? initial,
      version: draft?.version ?? version,
      id: draft?.id ?? fresh,
    });
  }
  if (already)
    return (
      <section>
        <p>
          This record was saved. Check the confirmed copy before continuing.
        </p>
        <a href={already} onClick={() => keep()}>
          Open saved record
        </a>
      </section>
    );
  return (
    <section className="ps-editor">
      <p role="status">
        {warning
          ? "Unsaved changes · Device storage unavailable. Save before leaving."
          : draft
            ? "Local draft only · Save to sync with the server"
            : version
              ? "Saved to server · Edits autosave locally until you save again."
              : "Edits autosave on this device. Save to sync."}
      </p>
      {children(data, update)}
      {mismatch && (
        <div role="alert">
          <h3>The saved version changed</h3>
          <p>
            Compare the saved copy below with your draft above. Keep the draft
            only if you intend to replace the latest version on your next save.
          </p>
          <pre>{JSON.stringify(initial, null, 2)}</pre>
          <button onClick={() => keep()}>Use saved version</button>{" "}
          <button onClick={() => keep({ ...draft, base: initial, version })}>
            Keep draft after comparison
          </button>
        </div>
      )}
      {issue && <p role="status">{issue}</p>}
      <button
        className="ps-main"
        disabled={!!mismatch || !!issue}
        onClick={async () => {
          if (await submit(data, draft?.id ?? fresh)) keep();
        }}
      >
        {label}
      </button>
    </section>
  );
}

export function Field({
  label,
  value,
  set,
  short = false,
  max = 2400,
  tip,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
  short?: boolean;
  max?: number;
  tip?: string;
}) {
  const props = {
    "aria-label": label,
    value,
    maxLength: max,
    placeholder: tip,
    onChange: (e: { target: { value: string } }) => set(e.target.value),
  };
  return (
    <label>
      {label}
      {short ? <input {...props} /> : <textarea {...props} />}
    </label>
  );
}
export function Skills({
  ids,
  change,
}: {
  ids: string[];
  change?: (v: string[]) => void;
}) {
  return (
    <div>
      <div className="ps-links">
        {ids.map((id) => (
          <span key={id}>
            <a href={"#knowledge/" + id}>
              {curriculum.find((x) => x.id === id)?.name ?? id}
            </a>
            {change && (
              <button
                aria-label={"Remove " + id}
                onClick={() => change(ids.filter((x) => x !== id))}
              >
                ×
              </button>
            )}
          </span>
        ))}
      </div>
      {change && (
        <label>
          Add target skill
          <select value="" onChange={(e) => change([...ids, e.target.value])}>
            <option value="" disabled>
              Choose a curriculum objective
            </option>
            {curriculum
              .filter((x) => !ids.includes(x.id))
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.id.split(":")[0]} · {x.name}
                </option>
              ))}
          </select>
        </label>
      )}
    </div>
  );
}
