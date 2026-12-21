import { useEffect, useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";

type Receipt = { ref: string; cents: number; memo: string | null };
function receipt(x: unknown): x is Receipt {
  return (
    !!x &&
    typeof x === "object" &&
    "ref" in x &&
    typeof x.ref === "string" &&
    "cents" in x &&
    Number.isSafeInteger(x.cents) &&
    "memo" in x &&
    (x.memo === null || typeof x.memo === "string")
  );
}
const problem = (e: unknown) => (e instanceof Error ? e.message : "Request failed.");
function App() {
  const [session, set] = useState<{ owner: string; csrf: string }>(),
    [error, fail] = useState("");
  const busy = useRef(false);
  async function refresh() {
    const r = await fetch("/session", { cache: "no-store" });
    if (!r.ok) throw Error("Session unavailable.");
    const s = await r.json();
    if (typeof s.owner !== "string" || typeof s.csrf !== "string")
      throw Error("Unexpected session.");
    set(s);
  }
  useEffect(() => {
    refresh().catch((e) => fail(problem(e)));
  }, []);
  async function auth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!session || busy.current) return;
    const params = new URLSearchParams();
    new FormData(e.currentTarget).forEach((v, k) => params.set(k, String(v)));
    busy.current = true;
    try {
      const r = await fetch(session.owner ? "/logout" : "/login", {
        method: "POST",
        headers: { "X-CSRF-TOKEN": session.csrf },
        body: params,
      });
      if (!r.ok) throw Error("Sign-in or session check failed.");
      set(undefined);
      fail("");
      await refresh();
    } catch (e) {
      fail(problem(e));
    } finally {
      busy.current = false;
    }
  }
  return (
    <>
      <header>
        <div>
          <small>FULL-STACK LAB / LOCAL ONLY</small>
          <h1>Receipt desk</h1>
        </div>
        {session?.owner && (
          <form onSubmit={auth}>
            {session.owner} <button>Sign out</button>
          </form>
        )}
      </header>
      {error && (
        <p role="alert">
          {error} <button onClick={() => location.reload()}>Reload</button>
        </p>
      )}
      {!session ? (
        <p role="status">Checking session…</p>
      ) : session.owner ? (
        <Desk
          key={session.owner}
          {...session}
          expire={() => {
            set(undefined);
            fail("Session ended. Sign in again.");
            void refresh().catch((e) => fail(problem(e)));
          }}
        />
      ) : (
        <form onSubmit={auth}>
          <label>
            Lab user
            <input name="username" autoComplete="username" required />
          </label>
          <label>
            Lab password
            <input type="password" name="password" autoComplete="current-password" required />
          </label>
          <button type="submit">Sign in</button>
        </form>
      )}
    </>
  );
}
function Desk({ owner, csrf, expire }: { owner: string; csrf: string; expire: () => void }) {
  const [term, search] = useState(""),
    [min, filter] = useState("0"),
    [order, sort] = useState("asc"),
    [page, go] = useState(0),
    [rev, bump] = useState(0);
  const [items, show] = useState<Receipt[]>([]),
    [list, state] = useState("Loading…"),
    [message, tell] = useState(""),
    [busy, wait] = useState(false);
  const [edit, open] = useState<null | {
    ref: string;
    text: string;
    tag: string;
    conflict?: string;
  }>(null);
  const lock = useRef(false),
    seq = useRef(0);
  const pageSize = 3;
  async function api(path: string, init: RequestInit = {}) {
    const res = await fetch(path, {
      cache: "no-store",
      ...init,
      headers: { "X-CSRF-TOKEN": csrf, ...init.headers },
    });
    if (res.status === 401) {
      expire();
      throw Error("Sign in again.");
    }
    if (res.status === 403) throw Error("Access denied. Check permissions or sign in again.");
    return res;
  }
  useEffect(() => {
    const abort = new AbortController(),
      key = ++seq.current;
    show([]);
    state("Loading…");
    const timer = setTimeout(async () => {
      try {
        const q = term.trim().toUpperCase();
        if (q && !/^[A-Z0-9-]{1,32}$/.test(q)) throw Error("Use letters, digits and hyphens.");
        if (!q && (!/^\d+$/.test(min) || +min > 2147483647))
          throw Error("Check the minimum amount.");
        const res = await api(
          q
            ? "/receipts/" + q
            : "/receipts?min=" + min + "&page=" + page + "&size=" + pageSize + "&order=" + order,
          { signal: abort.signal },
        );
        if (!res.ok && !(q && res.status === 404)) throw Error("Could not load receipts.");
        const rows: unknown = res.status === 404 ? [] : q ? [await res.json()] : await res.json();
        if (!Array.isArray(rows) || !rows.every(receipt)) throw Error("Unexpected response.");
        if (key === seq.current && !abort.signal.aborted) {
          show(rows);
          state(rows.length ? "" : "No matching receipts.");
        }
      } catch (e) {
        if (!abort.signal.aborted && key === seq.current) state(problem(e));
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [term, min, order, page, rev]);
  async function write(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    tell("");
    try {
      await work();
    } catch (e) {
      tell(
        e instanceof TypeError
          ? "Connection interrupted. Check the saved value before retrying."
          : problem(e),
      );
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      data = new FormData(form);
    const ref = String(data.get("ref")).trim().toUpperCase(),
      cents = Number(data.get("cents")),
      memo = String(data.get("memo"));
    if (
      !/^[A-Z0-9-]{1,32}$/.test(ref) ||
      !Number.isInteger(cents) ||
      cents < 1 ||
      cents > 2147483647
    ) {
      tell("Check reference and positive whole cents.");
      return;
    }
    void write(async () => {
      const res = await api("/receipts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref, cents, memo }),
      });
      if (res.status === 409)
        throw Error("Conflict. This reference already has different details.");
      if (!res.ok || !receipt(await res.json()))
        throw Error("Receipt was not confirmed. Check the fields.");
      tell(res.status === 201 ? "Created " + ref : "Already saved " + ref);
      form.reset();
      search("");
      filter("0");
      go(0);
      bump((v) => v + 1);
    });
  }
  const path = (ref: string) =>
    "/api/reviews/" + encodeURIComponent(owner) + "/" + encodeURIComponent(ref);
  async function read(ref: string) {
    const r = await api(path(ref));
    if (!r.ok) throw Error("Review unavailable.");
    const data = await r.json(),
      tag = r.headers.get("ETag");
    if (!tag || tag !== '"' + data.revision + '"' || typeof (data.text ?? "") !== "string")
      throw Error("Missing review version.");
    return { ref, text: String(data.text ?? ""), tag };
  }
  function saveReview() {
    if (!edit) return;
    void write(async () => {
      const r = await api(path(edit.ref), {
        method: "PUT",
        headers: { "If-Match": edit.tag, "Content-Type": "text/plain;charset=UTF-8" },
        body: edit.text,
      });
      if (r.status === 412) {
        const newer = await read(edit.ref);
        open({ ...edit, tag: newer.tag, conflict: newer.text });
        tell("Newer review found. Compare both versions.");
        return;
      }
      if (!r.ok) throw Error("Review was not saved.");
      open(null);
      tell("Review saved.");
    });
  }
  return (
    <div className="grid">
      <div>
        <form onSubmit={create}>
          <h2>Create a receipt</h2>
          <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
            <label>
              Reference
              <input name="ref" required maxLength={32} pattern={"[a-zA-Z0-9\\-]+"} />
            </label>
            <label>
              Amount in cents
              <input type="number" name="cents" required min="1" max="2147483647" step="1" />
            </label>
            <label>
              Memo
              <input name="memo" maxLength={120} />
            </label>
            <button type="submit">{busy ? "Working…" : "Save receipt"}</button>
          </fieldset>
        </form>
        <p role="status">{message}</p>
      </div>
      <section>
        <h2>Your receipts</h2>
        <label>
          Find exact reference
          <input
            type="search"
            value={term}
            onChange={(e) => {
              search(e.target.value);
              go(0);
            }}
          />
        </label>
        {!term.trim() && (
          <div className="row">
            <label>
              Minimum cents
              <input
                type="number"
                min="0"
                value={min}
                onChange={(e) => {
                  filter(e.target.value);
                  go(0);
                }}
              />
            </label>
            <label>
              Sort by reference
              <select
                value={order}
                onChange={(e) => {
                  sort(e.target.value);
                  go(0);
                }}
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </label>
          </div>
        )}
        <p role="status">{list}</p>
        {list && list !== "Loading…" && list !== "No matching receipts." && (
          <button onClick={() => bump((v) => v + 1)}>Retry</button>
        )}
        <ul>
          {items.map((r) => (
            <li key={r.ref}>
              <div>
                <strong>{r.ref}</strong>
                <span>{r.memo}</span>
              </div>
              {r.cents}¢{" "}
              <button
                disabled={busy || !!edit}
                aria-label={"Review " + r.ref}
                onClick={() => write(async () => open(await read(r.ref)))}
              >
                Review
              </button>
            </li>
          ))}
        </ul>
        {!term.trim() && (
          <nav aria-label="Receipt pages">
            <button disabled={!page} onClick={() => go(page - 1)}>
              Previous
            </button>
            Page {page + 1}
            <button
              disabled={items.length !== pageSize || page >= 10000}
              onClick={() => go(page + 1)}
            >
              Next
            </button>
          </nav>
        )}
        {edit && (
          <aside>
            <h3>Review {edit.ref}</h3>
            {edit.conflict !== undefined && <p>Server version · {edit.conflict || "(blank)"}</p>}
            <label>
              Your review
              <textarea
                disabled={busy}
                maxLength={80}
                value={edit.text}
                onChange={(e) => open({ ...edit, text: e.target.value })}
              />
            </label>
            <button disabled={busy || !edit.text.trim()} onClick={saveReview}>
              {edit.conflict !== undefined ? "Save mine against latest" : "Save review"}
            </button>
            <button disabled={busy} onClick={() => open(null)}>
              Cancel
            </button>
          </aside>
        )}
      </section>
    </div>
  );
}
createRoot(document.getElementById("app")!).render(<App />);
