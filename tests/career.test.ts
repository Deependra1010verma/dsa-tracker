import {productionFor} from "../src/api/theory/javaPilot";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import {
  apply,
  bank,
  replay,
  validAvailability,
  selectQuestions,
} from "../src/api/career/domain";
import { windows } from "../src/api/career/calendar";
import {
  blank,
  type State,
  type Availability,
} from "../src/api/career/contract";
import { propose, skillMap } from "../src/api/career/routes";
const at = "2026-12-14T00:00:00.000Z";
const evidence = {
  problems: [],
  java: [],
  theory: [],
  interviews: [],
  preferences: null,
};
const config = {
  Name: "",
  Subjects: "java,net",
  Level: "Any",
  "Experience lens": "Working engineer",
  Minutes: "15",
  Questions: "3",
  Mode: "Full mock",
  Guidance: "Independent",
};
const action = (
  s: State,
  action: string,
  data: Record<string, unknown>,
  time = at,
) => {
  const id = randomUUID();
  apply(s, { command: { action, data, id, expected: 0 }, at: time });
  return id;
};
const schedule: Availability = {
  zone: "Asia/Kolkata",
  minutes: 30,
  light: 10,
  blackouts: [],
  rules: [
    { day: 1, kind: "Study", start: "19:00", end: "21:00" },
    { day: 1, kind: "Commute", start: "18:45", end: "19:30" },
    { day: 1, kind: "Commitment", start: "20:00", end: "20:30" },
    { day: 6, kind: "Study", start: "09:00", end: "10:00" },
  ],
};
test("evening commute and commitment carve separate windows and weekend is independently budgeted", () => {
  const s = blank();
  s.availability = schedule;
  const p = propose(s, evidence, new Date(at), 7, "office", 0, []);
  assert.deepEqual(
    p.blocks.map((b) => [b.start, b.minutes]),
    [
      ["2026-12-14T14:00:00.000Z", 30],
      ["2026-12-19T03:30:00.000Z", 30],
    ],
  );
  assert.deepEqual(
    propose(s, evidence, new Date(at), 1, "light", 0, []).blocks.map(
      (b) => b.minutes,
    ),
    [10],
  );
  action(s, "plan", { blocks: p.blocks });
  assert.deepEqual(
    propose(s, evidence, new Date(at), 7, "office", 0, []).blocks,
    [],
  );
  assert.throws(() =>
    action(s, "move", {
      key: p.blocks[0].id,
      start: "2026-12-14T13:30:00.000Z",
    }),
  );
  assert.throws(() =>
    action(s, "availability", { ...schedule, blackouts: ["2026-12-14"] }),
  );
  action(s, "end-day", { date: "2026-12-14", keys: [p.blocks[0].id] });
  assert.equal(s.blocks[0].state, "skipped");
  assert.equal(s.blocks[1].state, "planned");
});
test("overnight rules and DST evaluate elapsed real time", () => {
  for (const [day, minutes] of [
    ["2026-03-08", 120],
    ["2026-11-01", 240],
  ] as const) {
    const w = windows(
      {
        ...schedule,
        zone: "America/New_York",
        rules: [{ day: 0, kind: "Study", start: "00:00", end: "03:00" }],
      },
      day,
      1,
      0,
    );
    assert.equal((w[0].end - w[0].start) / 60000, minutes);
  }
  const w = windows(
    {
      ...schedule,
      rules: [
        { day: 1, kind: "Study", start: "23:45", end: "01:00" },
        { day: 2, kind: "Sleep", start: "00:30", end: "07:00" },
      ],
    },
    "2026-12-14",
    2,
    0,
  );
  assert.deepEqual(
    w.map((x) => (x.end - x.start) / 60000),
    [15, 30],
  );
  assert.equal(validAvailability({ ...schedule, zone: "Atlantis" }), false);
});
test("new career has no evidence, role editing cannot create knowledge or move schedules", () => {
  const s = blank();
  assert.ok(Object.values(skillMap(s, evidence)).every((r) => !r.length));
  action(s, "item", {
    key: randomUUID(),
    kind: "profile",
    archived: false,
    values: {
      "Target roles": "Backend engineer",
      Priority: "spring",
      "Interview date": "2027-03-01",
    },
  });
  assert.deepEqual(s.blocks, []);
  assert.deepEqual(skillMap(s, evidence).spring, []);
  action(s, "item", {
    key: randomUUID(),
    kind: "skill",
    archived: false,
    values: {
      Subject: "spring",
      "Self-assessment": "Needs practice",
      "Improvement area": "Proxy boundaries",
    },
  });
  assert.equal(skillMap(s, evidence).spring[0].label, "Needs practice");
});
test("application edits and archives keep history, while project discussion uses the original project", () => {
  const s = blank(),
    key = randomUUID();
  const data = {
    key,
    kind: "application",
    archived: false,
    values: { Company: "Fixture", Role: "Engineer", Status: "Applied" },
  };
  action(s, "item", data);
  action(s, "item", {
    ...data,
    archived: true,
    values: {
      ...data.values,
      Status: "Interview",
      "Interview date": "2027-01-10",
    },
  });
  assert.equal(s.items[0].history.length, 2);
  assert.ok(s.items[0].archived);
  const project = randomUUID();
  action(s, "item", {
    key: project,
    kind: "project",
    archived: false,
    values: {
      Name: "Fixture",
      Visibility: "Confidential",
      Contribution: "I designed the queue",
    },
  });
  action(s, "round", {
    project,
    config: { ...config, Mode: "Project deep dive" },
  });
  assert.equal(s.rounds[0].project, project);
  assert.ok(s.rounds[0].ids.every((k) => k.startsWith("project:")));
});
test("seeded mixed interview covers the selected topics, first responses lock, deadline survives projection", () => {
  const s = blank(),
    id = action(s, "round", { config, project: "" }),
    r = s.rounds[0],
    key = r.ids[0];
  assert.equal(bank.size, 257);
  assert.deepEqual(selectQuestions(config, id, []), r.ids);
  assert.equal(new Set(r.ids.map((k) => k.split(":")[0])).size, 2);
  action(s, "reveal", { round: id, key });
  action(s, "answer", {
    round: id,
    key,
    text: "My answer",
    confidence: "Uncertain",
  });
  assert.ok(r.answers[key].exposed);
  assert.throws(() =>
    action(s, "answer", {
      round: id,
      key,
      text: "Overwrite",
      confidence: "Unrated",
    }),
  );
  assert.throws(() =>
    action(
      s,
      "answer",
      { round: id, key: r.ids[1], text: "Late", confidence: "Unrated" },
      r.end,
    ),
  );
  action(s, "finish", { round: id }, r.end);
  action(
    s,
    "reflection",
    { round: id, key, text: "Use concrete units" },
    r.end,
  );
  assert.ok(r.reviews[key]);
  assert.throws(() =>
    replay({
      _id: "career@1",
      events: [
        {
          command: {
            action: "round",
            id,
            expected: 2,
            data: { config, project: "" },
          },
          at,
        },
      ],
    }),
  );
});

test("one-time night commitments and reduced budgets constrain future moves without changing past plans", () => {
  const a = {
    ...schedule,
    rules: [
      { day: 1 as const, kind: "Study" as const, start: "23:00", end: "02:00" },
    ],
    exceptions: [{ date: "2026-12-14", start: "23:30", end: "01:15" }],
  };
  assert.equal(validAvailability(a), true);
  const free = windows(a, "2026-12-14", 2, 0);
  assert.deepEqual(
    free.map((w) => (w.end - w.start) / 60000),
    [30, 45],
  );
  const s = blank();
  s.availability = schedule;
  const p = propose(s, evidence, new Date(at), 7, "office", 0, []);
  action(s, "plan", { blocks: p.blocks });
  assert.throws(() =>
    action(s, "move", {
      key: p.blocks[1].id,
      start: "2026-12-14T15:00:00.000Z",
    }),
  );
  assert.throws(() => action(s, "availability", { ...schedule, minutes: 15 }));
});

test("saved drafts use revision identities, answer submission clears a confirmed draft and preserves the first response", () => {
  const s = blank(),
    round = action(s, "round", { config, project: "" }),
    r = s.rounds[0],
    key = r.ids[0];
  const save = { round, key, base: "", text: "Draft", confidence: "Uncertain" };
  const first = action(s, "draft", save);
  assert.equal(r.drafts[key].version, first);
  assert.throws(() => action(s, "draft", { ...save, text: "Stale draft" }));
  action(s, "draft", { ...save, base: first, text: "Clarified" });
  assert.equal(Object.keys(r.answers).length, 0);
  action(s, "answer", { round, key, text: "Clarified", confidence: "Certain" });
  assert.equal(r.drafts[key], undefined);
  assert.equal(r.answers[key].assisted, false);
});

test("divide a daily budget between two free windows after a commute, reserve distinct activities and keep the source unchanged",()=>{
 const s=blank();s.availability={...schedule,minutes:40,rules:[{day:1,kind:"Study",start:"07:00",end:"08:00"},{day:1,kind:"Study",start:"19:00",end:"21:00"},{day:1,kind:"Commute",start:"18:00",end:"19:30"}]};
 const day=new Date(at);
 const p=propose(s,evidence,day,1,"office",0,[],"",true);
 assert.deepEqual(p.blocks.map(b=>[b.start,b.minutes]),[["2026-12-14T01:30:00.000Z",20],["2026-12-14T14:00:00.000Z",20]]);
 const keys=p.blocks.flatMap(b=>b.keys);assert.equal(new Set(keys).size,keys.length);assert.equal(s.blocks.length,0);
 action(s,"plan",{blocks:p.blocks});assert.deepEqual(propose(s,evidence,day,1,"office",0,[],"",true).blocks,[]);
});

test("all original public interview explanations remain available to historical rounds", () => {
  const rows = [...bank.values()].filter(q => q.kind === "public-practice" && !q.id.startsWith("frontend:") && !productionFor(q.id)).map(q => [q.id, q.legacyTeaching]).sort((a,b) => a[0]! < b[0]! ? -1 : 1);
  assert.equal(rows.length,215);
  assert.equal(createHash("sha256").update(JSON.stringify(rows)).digest("hex"),"716ff07edcfaf423c4bd06275556220cced7cdbb2da1aad9e401fb0e1b8c93bc");
});

test("repeated projections of frozen pre-claim history keep both original blocks and every effective edition", () => {
  const start = "2026-12-14T14:00:00.000Z";
  const one=randomUUID(),two=randomUUID();
  const settings = {minutes:10,context:"focused",subject:"any",goal:"balanced",mode:"any"};
  const make = (id:string,time:string)=>({id,minutes:10,start:time,state:"planned",keys:["fixture"],titles:["Fixture"],settings});
  const events: import("../src/api/career/contract").Event[]=[];
  function append(action:string,data:Record<string,unknown>) {
    events.push({at,command:{expected:events.length,action,id:randomUUID(),data}});
  }
  append("availability", {...schedule,minutes:60});
  append("plan",{blocks:[make(one,start),make(two,"2026-12-14T15:00:00.000Z")]});
  append("move",{key:one,start:"2026-12-14T14:05:00.000Z"});
  append("move",{key:one,start:"2026-12-14T14:10:00.000Z"});
  append("skip",{key:one});
  append("end-day",{date:"2026-12-14",keys:[two]});
  const freeze=(obj:unknown)=>{ if(obj && typeof obj==="object") {Object.values(obj).forEach(freeze); Object.freeze(obj);} };
  freeze(events);
  const expected=[start,"2026-12-14T14:05:00.000Z","2026-12-14T14:10:00.000Z","2026-12-14T14:10:00.000Z","2026-12-14T14:10:00.000Z"];
  for(let revision=2;revision<=events.length;revision++) for(let read=0;read<2;read++){
    const view=replay({_id:"career@1",events:events.slice(0,revision)});
    assert.deepEqual(view.blocks.map(b=>[b.start,b.state]),[[expected[revision-2],revision>=5?"skipped":"planned"],["2026-12-14T15:00:00.000Z",revision===6?"skipped":"planned"]]);
  }
});
