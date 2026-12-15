import type { StudioRef } from "../../api/theory/javaPilot";
type Control = [string, ...string[]];
type Setup = { ask: string; controls: Control[]; boundary: string };
export const trials: Record<StudioRef, Setup> = {
  "flow.optional@1": {
    ask: "Can a cache hit still take checkout down?",
    controls: [
      ["Cache", "80", "Empty"],
      ["Fallback", "orElse", "orElseGet"],
      ["Pricing API", "Returns 95", "Throws"],
    ],
    boundary:
      "Assume creating the lambda succeeds. Only its body calls the service. Never pass null instead of a supplier.",
  },
  "flow.streams@1": {
    ask: "Which orders could stop this search?",
    controls: [
      ["Minimum", "5", "2", "8", "10"],
      ["Input", "All", "limit(1) first"],
      ["Demand", "findFirst", "No terminal"],
    ],
    boundary:
      "Follow a possible ordered sequential evaluation over 2, 7, 9. Only the result is promised. Never depend on predicate side effects or parallel visit counts.",
  },
  "flow.creation@1": {
    ask: "Can failed construction wipe the parcel already in p?",
    controls: [
      ["Requested units", "0", "3", "−1"],
      ["Prior p", "Parcel(6)", "null"],
    ],
    boundary:
      "Trace p = new Parcel(n) inside a try block. Catch the validation exception. No constructor publishes this or changes p.",
  },
  "flow.balance@1": {
    ask: "Can either payment put the wallet in an illegal state?",
    controls: [
      ["Interface", "spend(n)", "setBalance(balance − n)"],
      ["First", "3", "8", "−2"],
      ["Second", "3", "5", "0"],
    ],
    boundary:
      "Start at five. Payments must be positive and cannot create debt. These are sequential calls. Real concurrent updates need an atomic guard.",
  },
  "flow.nulls@1": {
    ask: "Which orders get a reminder?",
    controls: [
      [
        "WHERE",
        "NOT paid",
        "paid IS NOT TRUE",
        "paid",
        "paid = NULL",
        "paid IS NULL",
      ],
      ["Order C", "NULL", "TRUE", "FALSE"],
    ],
    boundary:
      "PostgreSQL default settings. A is paid and B unpaid. Decide whether an unconfirmed payment should drive a real reminder.",
  },
  "flow.groups@1": {
    ask: "Will either shop meet its target?",
    controls: [
      ["WHERE amount ≥", "0", "5", "8", "10"],
      ["HAVING SUM(amount) ≥", "10", "9", "6"],
    ],
    boundary:
      "Sales are A(4,6) and B(9). Logical query order explains the result. A shop with no input rows forms no group here.",
  },
  "flow.context@1": {
    ask: "Which reference could change what the next handler sees?",
    controls: [
      ["After a = find(7)", "Keep", "Clear"],
      ["b = find", "7", "8"],
      ["Before c = find(7)", "Keep", "Clear"],
    ],
    boundary:
      "Clean session, ordinary find calls, both rows exist, no other caches, proxies or joins. Count one SELECT per miss in this mapping. Compare object identity, not equals().",
  },
  "flow.flush@1": {
    ask: "When can customer support see the packed order?",
    controls: [
      ["After draft → packed", "Flush", "No explicit flush"],
      ["Finish", "Rollback", "Commit"],
    ],
    boundary:
      "One writable transaction. No intervening queries or other writers. Hibernate AUTO, separate PostgreSQL READ COMMITTED statements. Discard the session after rollback.",
  },
};
export function simulate(id: StudioRef, [a, b, c]: number[]): string[] {
  switch (id) {
    case "flow.optional@1": {
      const call = a || !b;
      return [
        a ? "Cache miss" : "Cache hit",
        b ? "Supply a lambda" : "Evaluate the argument",
        call ? "1 pricing call" : "0 pricing calls",
        call && c ? "Exception before billing" : a ? "Bill 95" : "Bill 80",
      ];
    }
    case "flow.streams@1": {
      if (c)
        return ["Pipeline assembled", "No traversal", "No result requested"];
      const min = [5, 2, 8, 10][a],
        out = [];
      for (const n of b ? [2] : [2, 7, 9]) {
        if (n >= min) return [...out, n + " qualifies", "First = " + n];
        out.push(n + " rejected");
      }
      return [...out, "Empty result"];
    }
    case "flow.creation@1": {
      const n = [0, 3, -1][a];
      return [
        "New field defaults to 0",
        "Check " + n + " > 0",
        ...(n > 0
          ? ["Set final units to " + n, "p → Parcel(" + n + ")"]
          : [
              "IllegalArgumentException",
              "p stays " + (b ? "null" : "Parcel(6)"),
            ]),
      ];
    }
    case "flow.balance@1": {
      let balance = 5;
      return [[3, 8, -2][b], [3, 5, 0][c]].map((n) => {
        const valid = n > 0 && n <= balance;
        if (a || valid) balance -= n;
        return (
          n +
          " → " +
          (valid ? "paid" : a ? "invalid write" : "rejected") +
          " · balance " +
          balance
        );
      });
    }
    case "flow.nulls@1": {
      const keep: string[] = [];
      const rows = [true, false, [null, true, false][b]].map((flag, i) => {
        const value = [
            flag === null ? null : !flag,
            flag !== true,
            flag,
            null,
            flag === null,
          ][a],
          name = "ABC"[i];
        if (value) keep.push(name);
        return name + " → " + (value === null ? "unknown" : String(value));
      });
      return [...rows, "Kept " + (keep.join(", ") || "none")];
    }
    case "flow.groups@1": {
      const keep: string[] = [];
      const rows = [[4, 6], [9]].map((values, i) => {
        const shop = "AB"[i],
          remaining = values.filter((n) => n >= [0, 5, 8, 10][a]);
        if (!remaining.length) return shop + " · no group";
        const sum = remaining.reduce((s, n) => s + n);
        if (sum >= [10, 9, 6][b]) keep.push(shop);
        return shop + " · " + remaining.join(" + ") + " → " + sum;
      });
      return [...rows, "Kept " + (keep.join(", ") || "none")];
    }
    case "flow.context@1": {
      const session = new Map<number, string>();
      let reads = 0;
      function find(key: number) {
        if (!session.has(key)) session.set(key, "PQR"[reads++]);
        return session.get(key);
      }
      const x = find(7);
      if (a) session.clear();
      const y = find(7 + b);
      if (c) session.clear();
      const z = find(7);
      return [
        "a → " + x,
        "b → " + y,
        "c → " + z,
        reads + " SELECT" + (reads === 1 ? "" : "s"),
        x === z ? "a == c" : y === z ? "b == c" : "c is distinct",
      ];
    }
    case "flow.flush@1":
      return [
        "Object packed",
        a ? "No SQL yet · writer row draft" : "UPDATE · writer row packed",
        "Other reader still sees draft",
        b
          ? a
            ? "Commit flushes UPDATE"
            : "Commit existing UPDATE"
          : "Rollback",
        b ? "Fresh read packed" : "Fresh read draft",
      ];
  }
}
