import { useState } from "react";
import type { Problem } from "../appTypes";
import { localKey } from "../utils/drafts";
import { toDateKey } from "../utils/activityUtils";
import {
  checkPlan,
  monthPattern,
  monthlySolved,
  planLimit,
  type PersonalPlan,
} from "../utils/personalPlan";
import "./personal-practice.css";

export default function PersonalPractice({
  set,
  problems,
  now,
  open,
  expanded,
  onExpand,
  ready = true,
  calendar,
}: {
  set: string;
  problems: Problem[];
  now: Date;
  open: (problem: Problem, ids?: string[]) => void;
  expanded?: boolean;
  onExpand?: (open: boolean) => void;
  ready?: boolean;
  calendar?: Pick<Problem, "_id" | "status" | "solvedAt">[];
}) {
  const key = localKey("personal-practice:" + set);
  function read() {
    try {
      const raw = localStorage.getItem(key);
      return {
        raw,
        plan: checkPlan(
          raw ??
            JSON.stringify({ version: 1, set, targets: {}, collections: [] }),
          set,
        ),
      };
    } catch {
      return null;
    }
  }
  const [snapshot, load] = useState(read);
  const [month, choose] = useState(() => toDateKey(now).slice(0, 7));
  const [selected, select] = useState("");
  const [name, rename] = useState("");
  const [query, search] = useState("");
  const [message, report] = useState("");
  const [busy, saving] = useState(false);
  const [preview, review] = useState<PersonalPlan>();
  if (!snapshot)
    return (
      <p role="alert">
        Personal practice storage is unavailable or unreadable. Your existing
        data has been left alone.
      </p>
    );
  const { plan, raw } = snapshot;
  const group =
    plan.collections.find((c) => c.name === selected) ?? plan.collections[0];
  const target = plan.targets[month];
  const firstUnsolved = problems.find((p) => p.status === "unsolved");
  const solved = ready ? monthlySolved(problems, month) : calendar ? monthlySolved(calendar, month) : "…";
  const index = new Map(problems.map((p) => [p._id, p]));
  const members = group?.ids.map((id) => index.get(id)) ?? [];
  const next =
    members.find((p) => p && p.status !== "solved") ?? members.find(Boolean);
  const included = new Set(group?.ids);
  const candidates = group
    ? problems
        .filter(
          (p) =>
            !included.has(p._id) &&
            [p.title, p.topic.name, p.platformName, p._id].some((v) =>
              v.toLowerCase().includes(query.trim().toLowerCase()),
            ),
        )
        .slice(0, 10)
    : [];
  async function save(change: PersonalPlan) {
    saving(true);
    try {
      const data = JSON.stringify(change);
      checkPlan(data, set);
      return await navigator.locks.request(key, () => {
        if (localStorage.getItem(key) !== raw) {
          report(
            "Another tab changed this plan. Reload the saved plan before editing.",
          );
          return false;
        }
        localStorage.setItem(key, data);
        load({ raw: data, plan: change });
        report("Saved on this browser.");
        return true;
      });
    } catch {
      report(
        "Not saved. Check storage access, secure browsing and the 256 KiB plan limit.",
      );
      return false;
    } finally {
      saving(false);
    }
  }
  function update(ids: string[]) {
    void save({
      ...plan,
      collections: plan.collections.map((c) =>
        c === group ? { ...c, ids } : c,
      ),
    });
  }
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(plan)], { type: "application/json" }),
    );
    link.download = "personal-practice.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <details className="personal-practice" open={expanded} onToggle={event => onExpand?.(event.currentTarget.open)}>
      <summary>
        Monthly targets and collections · {set}
        {target ? ` · ${solved}/${target} in ${month}` : ""}
      </summary>
      <p>
        Private to this browser and problem set. Export separately before
        clearing site data. You can also include them when downloading a v5 workspace backup.
      </p>
      {!ready ? <p role="status">Loading practice problems…</p> : <><fieldset disabled={busy}>
        <legend>Monthly solves</legend>
        <p>
          {solved} currently solved problems dated in {month} by your device
          clock. Repeated placements count separately.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const value = Number(new FormData(e.currentTarget).get("goal"));
            void save({
              ...plan,
              targets: { ...plan.targets, [month]: value },
            });
          }}
        >
          <label>
            Study month{" "}
            <input
              type="month"
              pattern={monthPattern.source}
              placeholder="YYYY-MM"
              value={month}
              required
              onChange={(e) => choose(e.target.value)}
            />
          </label>
          <label>
            Target solves{" "}
            <input
              key={month + ":" + target}
              name="goal"
              type="number"
              required
              min="1"
              max="9999"
              defaultValue={target}
            />
          </label>
          <button>Save target</button>
          {target && (
            <button
              type="button"
              onClick={() => {
                const targets = { ...plan.targets };
                delete targets[month];
                void save({ ...plan, targets });
              }}
            >
              Remove target
            </button>
          )}
        </form>
        {Object.keys(plan.targets).length > 0 && (
          <label>
            Saved targets{" "}
            <select
              value={target ? month : ""}
              onChange={(e) => choose(e.target.value)}
            >
              <option disabled value="">
                Choose a month
              </option>
              {Object.entries(plan.targets)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([date, n]) => (
                  <option key={date} value={date}>
                    {date} · {n} solves
                  </option>
                ))}
            </select>
          </label>
        )}
        {target && firstUnsolved && (
          <button onClick={() => open(firstUnsolved)}>
            Open next unsolved problem
          </button>
        )}
        <a href="#tutor">Plan a study session</a> ·{" "}
        <a href="#career/planner">Check availability</a>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Problem collections</legend>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const title = name.trim();
            if (
              !title ||
              plan.collections.some(
                (c) => c.name.toLowerCase() === title.toLowerCase(),
              )
            )
              return report("Choose a unique collection name.");
            if (
              await save({
                ...plan,
                collections: [...plan.collections, { name: title, ids: [] }],
              })
            ) {
              select(title);
              rename("");
              search("");
            }
          }}
        >
          <label>
            New collection{" "}
            <input
              value={name}
              maxLength={60}
              required
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          <button disabled={plan.collections.length >= 100}>
            Create collection
          </button>
        </form>
        {group && (
          <>
            <label>
              Active collection{" "}
              <select
                value={group.name}
                onChange={(e) => {
                  select(e.target.value);
                  search("");
                }}
              >
                {plan.collections.map((c) => (
                  <option key={c.name}>{c.name}</option>
                ))}
              </select>
            </label>
            <button
              disabled={!next}
              onClick={() => next && open(next, group.ids)}
            >
              Start collection
            </button>
            <button
              onClick={() => {
                if (
                  confirm(
                    "Delete this collection? Problem records will stay intact.",
                  )
                )
                  void save({
                    ...plan,
                    collections: plan.collections.filter((c) => c !== group),
                  });
              }}
            >
              Delete collection
            </button>
            <ol>
              {group.ids.map((id, i) => {
                const p = members[i];
                return (
                  <li key={id}>
                    {p ? (
                      <button onClick={() => open(p, group.ids)}>
                        {p.title} · {p.topic.name} · {p.status}
                      </button>
                    ) : (
                      "Unavailable · " + id
                    )}{" "}
                    <button
                      aria-label={"Remove " + (p?.title ?? id)}
                      onClick={() => update(group.ids.filter((x) => x !== id))}
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ol>
            <label>
              Find problems to add{" "}
              <input
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Title, topic, platform or ID"
              />
            </label>
            <p>
              Up to 10 matches in {set}. Start opens the first available
              unfinished problem, or the first for review.
            </p>
            {candidates.length ? (
              candidates.map((p) => (
                <button
                  key={p._id}
                  onClick={() => update([...group.ids, p._id])}
                >
                  Add {p.title} · {p.topic.name} · {p.platformName} · {p._id}
                </button>
              ))
            ) : (
              <p>No more matches.</p>
            )}
          </>
        )}
      </fieldset>
      <p role="status">{message}</p>
      <button
        disabled={busy}
        onClick={() => {
          load(read());
          report("");
          review(undefined);
        }}
      >
        Reload saved plan
      </button>
      <button onClick={download}>Export private plan</button>
      <label>
        Restore private plan{" "}
        <input
          type="file"
          accept=".json"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            review(undefined);
            if (!file) return;
            try {
              if (file.size > planLimit) throw new Error();
              review(checkPlan(new TextDecoder("utf-8", {fatal:true}).decode(await file.arrayBuffer()), set));
            } catch {
              report(
                "Invalid plan, wrong set or file larger than 256 KiB. Nothing imported.",
              );
            }
          }}
        />
      </label>
      {preview && (
        <p>
          Replace this set’s local plan with{" "}
          {Object.keys(preview.targets).length} targets and{" "}
          {preview.collections.length} collections? Unavailable IDs stay in the
          plan.
          <button
            disabled={busy}
            onClick={async () => {
              if (await save(preview)) review(undefined);
            }}
          >
            Confirm replacement
          </button>
          <button onClick={() => review(undefined)}>Cancel import</button>
        </p>
      )}</>}
    </details>
  );
}
