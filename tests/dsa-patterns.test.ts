import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { problemSeeds } from "../src/api/seed";
import { problemSeeds2 } from "../src/api/seed2";
import { problemSeeds3 } from "../src/api/seed3";
import {
  classify,
  familyNames,
  matchesFamily,
} from "../src/api/dsaChallenge/classification";
import {
  patternMembers,
  evidenceSnapshot,
} from "../src/api/dsaChallenge/insights";
import { advance, project, mixedStatus } from "../src/api/dsaChallenge/deck";
import { cases, feedback } from "../src/api/dsaChallenge/mixedFeedback";
import { mixedRef, week } from "../src/api/dsaChallenge/mixed";
import { assessMastery } from "../src/api/dsaChallenge/mastery";
import {
  validProgress,
  validWrite,
  type Progress,
} from "../src/api/theory/contract";
import { makeBackup, decodeBackup, type Rows } from "../src/api/backup";
import { checksum } from "../src/api/checksum";
import { recommend } from "../src/api/tutor/engine";
import { defaults } from "../src/api/tutor/contract";
import {
  validMistakeInput,
  mistakeCategories,
  type Attempt,
} from "../src/api/attempt";

const now = new Date("2026-12-11T00:00:00Z");
const rows = [problemSeeds, problemSeeds2, problemSeeds3].flatMap((seeds, i) =>
  seeds.map((r, j) => ({
    ...r,
    _id: i + "/" + j,
    topic: { slug: r.topicSlug, problemSet: "set" + (i + 1) },
  })),
);
const url = (slug: string) => "https://leetcode.com/problems/" + slug + "/";
test("all 938 placements and 721 addresses have explicit dispositions, family lists reconcile", () => {
  const original = structuredClone(rows);
  const data = evidenceSnapshot(rows, now);
  assert.equal(rows.length, 938);
  assert.equal(data.uniqueLinks, 721);
  assert.deepEqual(data.coverage, {
    reviewed: 836,
    inferred: 0,
    unverified: 102,
  });
  assert.equal(data.patterns.length, 23);
  for (const family of data.patterns) {
    const members = patternMembers(rows, family.name)!;
    assert.equal(members.length, family.occurrences);
    assert.equal(
      members.filter((m) => m.info.status === "reviewed").length,
      family.reviewed,
    );
    assert.ok(family.reviewed > 0);
    if (
      [
        "Graph traversal",
        "Topological ordering",
        "Union-find",
        "Shortest paths",
        "Minimum spanning trees",
        "Dynamic programming",
        "Knapsack",
        "Subsequences",
      ].includes(family.name)
    )
      assert.equal(family.reviewed, family.occurrences);
  }
  assert.deepEqual(rows, original);
});
test("original section false positives never enter MST while both point-connection variants do", () => {
  const mst = patternMembers(rows, "Minimum spanning trees")!;
  assert.equal(mst.length, 5);
  for (const title of [
    "Bus Routes",
    "Dijkstra's Algorithm",
    "Bellman-Ford Algorithm",
  ]) {
    const problem = rows.find(
      (r) =>
        r.title === title &&
        /MST|Minimum Spanning Tree/i.test(r.roadmapSection ?? ""),
    );
    assert.ok(problem, title);
    assert.ok(!mst.some((m) => m.title === title));
    assert.ok(
      patternMembers(rows, "Shortest paths")!.some((m) => m.title === title),
    );
  }
  for (const title of ["Prim's Algorithm", "Kruskal's Algorithm"])
    assert.ok(mst.some((m) => m.title === title));
});
test("title, topic, tags, mutable notes and untrusted lookalike paths cannot create labels", () => {
  const fake = {
    ...rows[0],
    title: "Kruskal MST",
    topic: { name: "MST", slug: "graph" },
    pattern: "MST",
    tags: ["Prim"],
    roadmapSection: "Graph traversal",
    platformUrl: "https://leetcode.com.example.org/problems/bus-routes/",
  };
  for (const f of familyNames)
    assert.equal(patternMembers([fake], f)!.length, 0);
  fake.platformUrl = url("bus-routes") + "description/?tracking=true#x";
  assert.equal(patternMembers([fake], "Minimum spanning trees")!.length, 0);
  assert.equal(
    classify(fake.platformUrl).technique,
    "Unweighted BFS on routes",
  );
  assert.ok(matchesFamily(classify(fake.platformUrl), "Graph traversal"));
});
test("provider-specific semantics, misleading SCC placement and DP structure remain distinct", () => {
  const target = rows.find((r) => r.title === "Strongly Connected Components")!;
  assert.match(classify(target.platformUrl).technique!, /bridges/);
  assert.match(classify(url("number-of-islands")).technique!, /Static/);
  assert.match(
    classify("https://www.geeksforgeeks.org/problems/number-of-islands/1")
      .technique!,
    /Online/,
  );
  assert.match(classify(url("01-matrix")).technique!, /Multi-source/);
  assert.match(
    classify(url("cheapest-flights-within-k-stops")).technique!,
    /Bounded/,
  );
  assert.match(classify(url("coin-change-ii")).technique!, /Unbounded/);
  assert.match(
    classify(url("partition-equal-subset-sum")).technique!,
    /Zero-one/,
  );
  assert.equal(classify(url("edit-distance")).primary, "Dynamic programming");
  assert.ok(
    !matchesFamily(
      classify(url("longest-palindromic-substring")),
      "Subsequences",
    ),
  );
});
const cmd = (r: Progress | null, action: unknown) => ({
  operation: randomUUID(),
  revision: r?.revision ?? null,
  action,
});
function start() {
  return advance(null, cmd(null, "start"), now)!;
}
const work = {
  reasoning: "Synthetic independent plan",
  output: "0",
  assisted: false,
  confident: true,
};
function step(r: Progress, action: unknown, date = now) {
  const result = advance(r, cmd(r, action), date)!;
  assert.ok(validProgress(result));
  return result;
}
test("blind prompt exposes no options, family, solution, order or editable client case ID", () => {
  const r = start();
  assert.deepEqual(Object.keys(project(r, +now)!).sort(), [
    "completed",
    "phase",
    "prompt",
    "revision",
    "stage",
  ]);
  assert.equal(project(r, +now, 0), undefined);
  assert.equal(advance(r, cmd(r, 0), now), undefined);
  assert.equal(advance(r, cmd(r, { ...work, caseId: 0 }), now), undefined);
  assert.equal(advance(r, cmd(r, { ...work, reasoning: " " }), now), undefined);
  assert.equal(
    validWrite(mixedRef, {
      operation: randomUUID(),
      expected: r.revision,
      change: { position: null },
    }),
    false,
  );
});
test("first prediction survives conflict and retry, solution requires a separate choice", () => {
  const r = start(),
    request = cmd(r, work);
  const answered = advance(r, request, now)!;
  assert.equal(advance(answered, request, now), answered);
  assert.equal(
    advance(answered, { ...request, action: { ...work, output: "1" } }, now),
    undefined,
  );
  assert.equal(advance(answered, cmd(r, work), now), undefined);
  assert.equal(advance(answered, cmd(answered, work), now), undefined);
  const comparison = project(answered, +now)!;
  assert.equal(comparison.choices?.length, 3);
  assert.ok(!comparison.feedback);
  const checked = step(answered, 1);
  assert.equal(project(checked, +now, 0)?.saved?.reasoning, work.reasoning);
  assert.ok(project(checked, +now, 0)?.feedback);
  assert.equal(project(checked, +now, 1), undefined);
});
test("independent numeric oracles and multiple admissible strategies match all grades", () => {
  const expected = [[1, 2], [0], [2], [0, 2], [1, 2], [1], [1, 2], [0], [2]];
  for (let id = 0; id < 9; id++)
    for (let choice = 0; choice < 3; choice++) {
      const result = feedback(id, {
        ...work,
        choice,
        at: now.toISOString(),
        output: String([9, 3, 5, 9, 20, 6, 11, 3, 6][id]),
      });
      assert.equal(result.approach, expected[id].includes(choice));
      assert.ok(result.result);
    }
});
function firstSix() {
  let r = start();
  for (let i = 0; i < 6; i++) {
    const q = cases[r.mixed!.order[i]];
    r = step(
      step(r, { ...work, output: q.expected, assisted: i === 4 }),
      q.valid[0],
    );
  }
  return r;
}
const tutor = (records: Progress[], date: Date) =>
  recommend(
    {
      problems: [],
      java: [],
      preferences: null,
      interviews: [],
      theory: records,
    },
    { ...defaults, subject: "dsa" },
    date,
  );
test("delayed gates, assisted separation, transfer totals and Tutor scheduling survive the seven-day boundary", () => {
  let row = firstSix();
  const before = project(row, +now + week - 1)!;
  assert.equal(before.stage, "waiting");
  assert.equal(before.totals![0].matched, 3);
  assert.deepEqual(before.totals![1], {
    assisted: 1,
    independent: 2,
    matched: 2,
  });
  assert.equal(
    advance(row, cmd(row, work), new Date(+now + week - 1)),
    undefined,
  );
  const due = new Date(+now + week);
  assert.deepEqual(mixedStatus(row.mixed, +due - 1), {
    done: 6,
    matched: [3, 2, 0],
    assisted: 1,
    due: due.toISOString(),
    available: false,
  });
  assert.equal(mixedStatus(row.mixed, +due).available, true);
  assert.ok(
    tutor([row], due).cards.some(
      (c) => c.destination.kind === "mixed" && c.category === "due",
    ),
  );
  for (let i = 0; i < 3; i++) row = step(step(row, work, due), 0, due);
  assert.equal(project(row, +due)?.stage, "finished");
  assert.equal(mixedStatus(row.mixed, +due).available, false);
  assert.equal(advance(row, cmd(row, work), due), undefined);
});
test("mixed evidence survives v5, rejects missing marker, forged order and premature delayed entries", () => {
  const record = firstSix();
  const rows: Rows = {
    tutor: [],
    topics: [],
    problems: [],
    activities: [],
    archives: [],
    preferences: [],
    learning: [],
    interviews: [],
    notes: [],
    theory: [record],
  };
  const file = makeBackup(rows, "memory");
  assert.deepEqual(decodeBackup(file, "memory"), rows);
  const { checksum: _hash, ...bad } = file;
  bad.features = bad.features!.filter((s) => s !== "dsa-mixed-v1");
  assert.throws(
    () => decodeBackup({ ...bad, checksum: checksum(bad) }, "memory"),
    /feature marker/,
  );
  const invalid = structuredClone(record);
  invalid.mixed!.order.reverse();
  assert.equal(validProgress(invalid), false);
  record.mixed!.entries.push({ ...work, at: now.toISOString() });
  assert.equal(validProgress(record), false);
});
test("miss triggers review and confidence alone never earns mastery or a pattern diagnosis", () => {
  const row = step(step(start(), work), 1);
  const result = tutor([row], now);
  assert.ok(
    result.cards.some(
      (c) => c.destination.kind === "mixed" && c.destination.review === 0,
    ),
  );
  assert.equal(result.summary.independentChecks, 0);
  const a: Attempt = {
    id: randomUUID(),
    startedAt: now.toISOString(),
    finishedAt: now.toISOString(),
    outcome: "Unsuccessful",
    report: { source: "learner", confidence: "High" },
    hints: 0,
    lesson: "",
  };
  assert.equal(assessMastery([a], [], [], now).counts.repeatedLabels, 0);
  for (const category of [
    "selection",
    "definition",
    "transition",
    "runtime",
    "space",
    "exposure",
  ] as const) {
    const edit = {
      operationId: randomUUID(),
      revision: 0,
      categories: [category],
      note: "",
    };
    assert.ok(validMistakeInput(edit) && mistakeCategories[category][1]);
    if (category === "exposure") {
      const changed = {
        ...a,
        outcome: "Solved independently" as const,
        mistakeEdits: [
          { ...edit, source: "learner" as const, at: a.finishedAt },
        ],
      };
      assert.equal(assessMastery([changed], [], [], now).counts.independent, 0);
      assert.equal(assessMastery([changed], [], [], now).counts.assisted, 1);
    }
  }
});

test("confirmed transition errors on separate DP attempts suggest a smaller state exercise, never a duplicate in another set", () => {
  const exercise = (slug: string, title: string) => ({
    _id: slug,
    title,
    problemKey: "dynamic-programming:" + slug,
    topic: { slug: "dynamic-programming", problemSet: "set1" },
    platformUrl: url(slug),
    status: "unsolved",
  });
  const basic = exercise("house-robber", "House Robber");
  const other = {
    ...basic,
    _id: "other",
    problemKey: "dp-alt:house-robber",
    topic: { slug: "dp-alt", problemSet: "set2" },
  };
  const attempts: Attempt[] = [1, 2].map((day) => {
    const time = new Date(+now - day * 86400000).toISOString();
    return {
      id: randomUUID(),
      startedAt: time,
      finishedAt: time,
      outcome: "Unsuccessful",
      hints: 0,
      lesson: "",
      report: { source: "learner" },
      mistakeEdits: [
        {
          operationId: randomUUID(),
          revision: 1,
          source: "learner",
          at: time,
          categories: ["transition"],
          note: "",
        },
      ],
    };
  });
  const selected = (n: number) =>
    recommend(
      {
        problems: [
          other,
          basic,
          {
            ...exercise("edit-distance", "Edit Distance"),
            attempts: attempts.slice(0, n),
          },
        ],
        java: [],
        preferences: null,
        interviews: [],
        theory: [],
      },
      { ...defaults, subject: "dsa" },
      now,
    ).cards;
  assert.ok(!selected(1).some((c) => c.category === "prerequisite"));
  const result = selected(2);
  assert.match(
    result.find((c) => c.key === "repair/edit-distance")?.reason ?? "",
    /Incorrect transition.*Insert, delete or replace/,
  );
  assert.deepEqual(
    result.find((c) => c.category === "prerequisite")?.destination,
    { kind: "problem", id: "house-robber" },
  );
});

import { allCases, allGuides } from "../src/api/dsaChallenge/mixedFeedback";
import { familyOf, stageOf, prior } from "../src/api/dsaChallenge/mixed";
import { classifyV1 } from "../src/api/dsaChallenge/classification";
import { decisions, withheld } from "../src/api/dsaChallenge/catalogV2";
import { repairPrompt } from "../src/api/dsaChallenge/repair";
test("v1 remains reproducible and each of 721 addresses has exactly one auditable disposition", () => {
  const old = { reviewed: 0, unverified: 0, inferred: 0 };
  const keys = new Set(rows.map((r) => classify(r.platformUrl).address));
  assert.equal(keys.size, 721);
  assert.deepEqual(
    new Set([...Object.keys(decisions), ...Object.keys(withheld)]),
    keys,
  );
  for (const r of rows) old[classifyV1(r.platformUrl).status]++;
  assert.deepEqual(old, { reviewed: 305, inferred: 458, unverified: 175 });
  for (const a of keys) {
    const info = classify("https://" + a);
    assert.ok(info.evidence && info.uncertainty);
    if (info.primary) {
      assert.ok(
        info.constraint && info.insight && info.alternative && info.technique,
      );
      assert.match(info.complexity!, /Time O\(.+\) · space O\(.+\)/);
      assert.equal(
        new Set([info.primary, ...info.secondary]).size,
        1 + info.secondary.length,
      );
    } else assert.equal(info.status, "unverified");
  }
  assert.equal(Object.keys(decisions).length, 630);
  for (const slug of [
    "sort-an-array",
    "vowels-of-all-substrings",
    "even-odd-tree",
    "critical-connections-in-a-network",
  ])
    assert.ok(classify(url(slug)).identity);
  for (const slug of [
    "rotten-oranges",
    "steps-by-knight",
    "introduction-to-doubly-linked-list",
  ])
    assert.equal(
      classify("https://www.geeksforgeeks.org/problems/" + slug + "/1").primary,
      null,
    );
});
const full = () => advance(null, cmd(null, "expand"), now)!;
test("all 23 guided lessons, 69 unseen projections and 207 graded options stay separate", () => {
  assert.deepEqual(
    new Set(allGuides.map((g) => g.family)),
    new Set(familyNames),
  );
  for (const g of allGuides)
    assert.ok(g.example && g.answer && g.interview && g.lesson);
  const counts = allGuides.map(() => [0, 0, 0]);
  for (let i = 0; i < 69; i++) {
    const q = allCases[i];
    counts[familyOf(i)][stageOf(i)]++;
    assert.ok(!q.prompt.includes(allGuides[familyOf(i)].family));
    for (let choice = 0; choice < 3; choice++) {
      const f = feedback(i, {
        ...work,
        output: q.expected,
        choice,
        at: now.toISOString(),
      });
      assert.equal(f.approach, q.valid.includes(choice));
      assert.equal(f.result, true);
      assert.equal(f.family, allGuides[familyOf(i)].family);
      assert.ok(f.repair && f.worked && f.complexity && f.lesson);
    }
  }
  assert.ok(counts.every((c) => c.every((n) => n === 1)));
});
test("full rotation locks every first response, interleaves transfers and opens 23 delayed checks only after a week", () => {
  let row = full();
  const seen = new Set<number>();
  for (let i = 0; i < 69; i++) {
    if (i === 46) {
      const before = project(row, +now + week - 1)!;
      assert.equal(before.stage, "waiting");
      assert.equal(
        advance(row, cmd(row, work), new Date(+now + week - 1)),
        undefined,
      );
      assert.equal(mixedStatus(row.mixed, +now + week).available, true);
      assert.ok(
        tutor([row], new Date(+now + week)).cards.some(
          (c) => c.mode === "recall" && c.category === "due",
        ),
      );
    }
    const at = i < 46 ? now : new Date(+now + week);
    const p = project(row, +at)!,
      id = row.mixed!.order[i],
      q = allCases[id];
    assert.equal(p.stage, "predict");
    assert.deepEqual(Object.keys(p).sort(), [
      "completed",
      "phase",
      "prompt",
      "revision",
      "stage",
      "total",
    ]);
    assert.equal(p.prompt, q.prompt);
    assert.ok(!seen.has(id));
    if (stageOf(id) > 0) assert.ok(seen.has(prior(id)));
    if (i === 3) assert.equal(stageOf(id), 1);
    seen.add(id);
    assert.equal(project(row, +at, i), undefined);
    assert.equal(advance(row, cmd(row, "hint"), at), undefined);
    row = step(row, { ...work, output: q.expected }, at);
    assert.equal(project(row, +at)?.feedback, undefined);
    row = step(row, q.valid.at(-1), at);
    assert.equal(project(row, +at, i)?.feedback?.result, true);
  }
  assert.equal(project(row, +now + week)?.stage, "finished");
  assert.deepEqual(mixedStatus(row.mixed, +now + week).matched, [23, 23, 23]);
  assert.equal(
    advance(row, cmd(row, "expand"), new Date(+now + week)),
    undefined,
  );
});
test("expansion preserves partial and completed legacy responses including any pending comparison", () => {
  const old = step(start(), work);
  const expanded = step(old, "expand");
  assert.deepEqual(expanded.mixed!.entries, old.mixed!.entries);
  assert.deepEqual(
    project(expanded, +now)?.choices,
    project(old, +now)?.choices,
  );
  const waiting = firstSix(),
    live = step(waiting, "expand");
  for (let i = 0; i < 6; i++)
    assert.deepEqual(
      project(live, +now, i)?.saved,
      project(waiting, +now, i)?.saved,
    );
  assert.equal(project(live, +now)?.stage, "predict");
  const stale = cmd(waiting, work);
  assert.equal(advance(live, stale, now), undefined);
  const current = start();
  assert.equal(
    project(current, +now)?.prompt,
    project(step(current, "expand"), +now)?.prompt,
  );
});
test("hint and follow-up history is immutable, assisted, version-marked and lossless", () => {
  let row = full();
  const q = allCases[row.mixed!.order[0]];
  row = step(row, { ...work, output: q.expected });
  const first = structuredClone(row.mixed!.entries[0]);
  row = step(row, "hint");
  assert.ok(project(row, +now)?.hint);
  assert.equal(advance(row, cmd(row, "hint"), now), undefined);
  row = step(row, q.valid[0]);
  assert.equal(mixedStatus(row.mixed, +now).assisted, 1);
  assert.equal(tutor([row], now).summary.independentChecks, 0);
  assert.ok(
    tutor([row], now).cards.some(
      (c) => c.destination.kind === "mixed" && c.destination.review === 0,
    ),
  );
  assert.equal(
    advance(row, cmd(row, { review: 1, confident: true }), now),
    undefined,
  );
  row = step(row, { review: 0, confident: false });
  row = step(row, {
    review: 0,
    confident: true,
    reasoning: "Corrected trace",
    output: q.expected,
  });
  const saved = project(row, +now, 0)!.saved!;
  assert.deepEqual(
    saved.after?.map((a) => a.confident),
    [false, true],
  );
  assert.equal(saved.reasoning, first.reasoning);
  assert.ok(saved.checkedAt && saved.hintAt);
  assert.deepEqual(mixedStatus(row.mixed, +now).matched, [0, 0, 0]);
  const data: Rows = {
    tutor: [],
    topics: [],
    problems: [],
    activities: [],
    archives: [],
    preferences: [],
    learning: [],
    interviews: [],
    notes: [],
    theory: [row],
  };
  const file = makeBackup(data, "memory");
  assert.ok(file.features?.includes("dsa-rotation-v1"));
  assert.deepEqual(decodeBackup(file, "memory"), data);
  const { checksum: _hash, ...bad } = file;
  bad.features = bad.features!.filter((s) => s !== "dsa-rotation-v1");
  assert.throws(
    () => decodeBackup({ ...bad, checksum: checksum(bad) }, "memory"),
    /feature marker/,
  );
  row.mixed!.entries[0].after![0].at = new Date(0).toISOString();
  assert.equal(validProgress(row), false);
});
test("every family offers a distinct repair and recurring non-pilot labels receive targeted advice without a verdict diagnosis", () => {
  assert.equal(
    new Set(familyNames.map((f) => repairPrompt(f, "selection"))).size,
    23,
  );
  const attempts: Attempt[] = [1, 2].map((day) => {
    const at = new Date(+now - day * 86400000).toISOString();
    return {
      id: randomUUID(),
      startedAt: at,
      finishedAt: at,
      outcome: "Unsuccessful",
      hints: 0,
      lesson: "",
      report: { source: "learner", scope: "external", verdict: "Wrong answer" },
      mistakeEdits: [
        {
          operationId: randomUUID(),
          revision: 0,
          source: "learner",
          at,
          categories: ["boundary"],
          note: "",
        },
      ],
    };
  });
  const live = (a: Attempt[]) =>
    recommend(
      {
        problems: [
          {
            _id: "bounds",
            title: "Search Insert Position",
            platformUrl: url("search-insert-position"),
            topic: null,
            attempts: a,
          },
        ],
        java: [],
        preferences: null,
        interviews: [],
        theory: [],
      },
      { ...defaults, subject: "dsa" },
      now,
    );
  assert.ok(
    !live(attempts.slice(0, 1)).cards.some((c) => c.key === "repair/bounds"),
  );
  assert.ok(
    !live(attempts.map((a) => ({ ...a, mistakeEdits: [] }))).cards.some(
      (c) => c.key === "repair/bounds",
    ),
  );
  assert.match(
    live(attempts).cards.find((c) => c.key === "repair/bounds")!.reason,
    /two adjacent candidates/,
  );
  assert.ok(live([]).cards.some((c) => c.destination.kind === "mixed"));
});
test("missed and assisted first choices give space for fundamentals and restore rejects an impossible next draw", () => {
  for (const assisted of [false, true]) {
    let r = full();
    for (let i = 0; i < 6; i++) {
      const q = allCases[r.mixed!.order[i]];
      assert.equal(project(r, +now)?.phase, "Recognition");
      r = step(r, { ...work, assisted, output: assisted ? q.expected : "-99" });
      r = step(r, q.valid[0]);
    }
    assert.equal(project(r, +now)?.phase, "Transfer");
    assert.deepEqual(mixedStatus(r.mixed, +now).matched, [0, 0, 0]);
  }
  const invalid = full(),
    order = invalid.mixed!.order;
  const delayed = order.indexOf(8);
  [order[0], order[delayed]] = [order[delayed], order[0]];
  assert.equal(validProgress(invalid), false);
});
