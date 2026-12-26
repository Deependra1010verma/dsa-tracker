import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { browserPilots, browserChains, connected } from "../src/api/browser/catalog";
import { programs } from "../src/api/browser/tasks";
import { available, validActions } from "../src/api/browser/provider";
import { reviews, validSource, allPilots } from "../src/api/execution/contract";
import { validStoredBooks, pack } from "../src/api/execution/records";
import { canonical } from "../src/api/learning/practiceCatalog";
import { Admission } from "../src/api/execution/admission";
import { uiTasks } from "../src/api/learning/uiTasks";

test("every original component has the same canonical write and diagnosis family", () => {
  assert.equal(new Set(allPilots.map((p) => p[0])).size, allPilots.length);
  assert.equal(programs.size, 52);
  for (const [id, task] of programs) {
    assert.equal(task.hints.length, 2);
    assert.ok(task.hints.every(Boolean), id);
    assert.ok(task.review?.change, id);
  }
  assert.equal(browserPilots.filter(([id]) => connected(id)).length, 7);
  for (const t of uiTasks) {
    const row = browserPilots.find(([id]) => id === "ui-" + t.seed)!;
    assert.equal(row[2], t.id + "/write");
    assert.equal(canonical.get(t.id + "/debug")?.topic, row[1]);
  }
  for (const [base, changed, delayed] of browserChains) {
    assert.equal(reviews[changed], delayed);
    assert.ok([base, changed, delayed].every((id) => programs.has(id)));
  }
});
test("browser project validation is separate from Java and rejects ambiguous files and oversized backups", () => {
  const source = programs.get("ui-forms")!.starter;
  assert.ok(validSource(source, true));
  assert.ok(!validSource(source));
  const notebook = { id: "ui-forms" as const, version: randomUUID(), hint: 0, source, history: [] };
  assert.ok(validStoredBooks([pack(notebook)]));
  assert.ok(!validStoredBooks([pack({ ...notebook, id: "load" })]));
  for (const name of [
    "index.HTML",
    "/home/App.ts",
    "../example.js",
    "Solution.tsx/Other.js",
    "package.json",
    "solution.tsx",
    "node_modules/theme.js",
    "Main.java",
  ]) {
    assert.ok(
      !validSource({ ...source, files: { ...source.files, [name]: "sample" } }, true),
      name,
    );
  }
  assert.ok(
    !validSource({ ...source, files: { ...source.files, "file.ts": "界".repeat(9000) } }, true),
  );
});
test("only bounded replay inputs are accepted, and a disabled runner stays offline", async () => {
  assert.equal(await available(false), "");
  assert.ok(validActions([{ click: [12, 20] }, { key: "Tab" }, { text: "250" }, { scroll: -300 }]));
  for (const bad of [
    null,
    {},
    [null],
    [{ click: [0, -20] }],
    [{ key: "Control+O" }],
    [{ url: "/api" }],
    [{ key: "Enter", scroll: 300 }],
    Array(17).fill({ text: "hi" }),
  ])
    assert.ok(!validActions(bad));
});
test("a connected browser holds the full local budget until its services shut down", async () => {
  const admission = new Admission(),
    s = new AbortController();
  const seen: string[] = [];
  let stop!: () => void;
  const gate = new Promise<void>((r) => {
    stop = r;
  });
  const browser = admission.run(
    "browser",
    s.signal,
    async () => {
      seen.push("browser");
      await gate;
      return true;
    },
    false,
  );
  const sql = admission.run(
    "sql",
    s.signal,
    async () => {
      seen.push("sql");
      return true;
    },
    false,
  );
  await new Promise<void>((r) => setImmediate(r));
  assert.deepEqual(seen, ["browser"]);
  stop();
  assert.deepEqual(await Promise.all([browser, sql]), [true, true]);
});

test("a waiting job reclaims a preview lease even when it queued before the first frame", async () => {
  const admission = new Admission(),
    controller = new AbortController(),
    seen: string[] = [];
  let paint!: () => void;
  const ready = new Promise<void>((resolve) => {
    paint = resolve;
  });
  const preview = admission.run(
    "browser",
    controller.signal,
    async () => {
      seen.push("start");
      await ready;
      admission.yieldForWork(controller.signal, () => {
        seen.push("release");
        controller.abort();
      });
      assert.ok(controller.signal.aborted);
      return true;
    },
    false,
  );
  const db = admission.run(
    "spring",
    new AbortController().signal,
    async () => {
      seen.push("db");
      return true;
    },
    false,
  );
  paint();
  assert.deepEqual(await Promise.all([preview, db]), [true, true]);
  assert.deepEqual(seen, ["start", "release", "db"]);
});

test("all seven delayed browser assessments require their own changed submission", () => {
  assert.equal(browserChains.length, 7);
  assert.equal(new Set(browserChains.flat()).size, 21);
  for (const [start, change, late] of browserChains) {
    assert.ok(!reviews[start] && !reviews[late]);
    assert.equal(reviews[change], late);
    assert.notEqual(programs.get(start)!.brief, programs.get(change)!.brief);
    assert.notEqual(programs.get(change)!.brief, programs.get(late)!.brief);
  }
});

test("test-writing assignments use bounded data plans and retain separate component identity", () => {
  for (const key of ["ui-feed-checks", "ui-form-checks"]) {
    const task = programs.get(key)!;
    assert.ok(validSource(task.starter, true));
    assert.equal(task.starter.files["Solution.tsx"], task.reference["Solution.tsx"]);
    assert.ok(
      JSON.parse(task.reference["Checks.json"]).length >
        JSON.parse(task.starter.files["Checks.json"]).length,
    );
    assert.ok(
      !validSource(
        { ...task.starter, files: { ...task.starter.files, "package.json": "{}" } },
        true,
      ),
    );
  }
});

test("connected notebook preserves fixed Java paths, source revisions and evidence scope",async()=>{
 const {deliveryPaths}=await import("../src/api/browser/catalog")
 const {hash,sign,signals}=await import("../src/api/execution/records")
 const id="ui-receipts", starter=programs.get(id)!.starter
 const source={...starter,files:{...starter.files,...Object.fromEntries(deliveryPaths.map(f=>[f,"fixture"]))}}
 assert.ok(validSource(source,true))
 for(const path of ["api/Api.java","Judge.java","application.properties","../Api.java","Runbook.html/Api.java"]){
 assert.equal(validSource({...starter,files:{...starter.files,[path]:"x"}},true),false)
 }
 const old=process.env.CAREER_RECEIPT_KEY
 process.env.CAREER_RECEIPT_KEY="1".repeat(64)
 try{
 const a:import("../src/api/execution/contract").Attempt={op:randomUUID(),at:new Date().toISOString(),mode:"submit",source,hash:hash(source),assisted:true,image:"sha256:"+"a".repeat(64),edition:1,result:{status:"accepted",trace:"Component only"},signature:""}
 const owner=randomUUID()
 const version=randomUUID()
 const read=(current=source,scope=owner)=>signals([pack({id,version,source:current,hint:0,history:[a]})],scope)[0].delivery
 a.signature=sign(owner,id,a)
 assert.deepEqual(read(),[])
 a.result.trace="Connected project v1 · backfill and DDL rollback checked"
 assert.deepEqual(read(),[])
 a.signature=sign(owner,id,a)
 assert.equal(read()?.[0].assisted,true)
 assert.equal(read()?.[0].current,true)
 assert.equal(read(starter)?.[0].current,false)
 assert.deepEqual(read(source,randomUUID()),[])
 }finally{if(old===undefined)delete process.env.CAREER_RECEIPT_KEY;else process.env.CAREER_RECEIPT_KEY=old}
})
