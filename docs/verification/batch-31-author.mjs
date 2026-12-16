// Fixed, repository-authored fragments only. Run under JDK 21 from the checkout.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { investigations } from "../../src/api/engineering/investigations.ts";
import { walks } from "../../src/components/investigationWalks.ts";
import assert from "node:assert/strict";
const cwd = mkdtempSync(join(tmpdir(), "careeros-frames-"));
try {
  const extras = {
    SearchClient:
      'int starts, waits; void logStart(String id,int n){if (++starts!=n) throw new AssertionError();} int search(String id){return id.equals("K4") && starts<3 ? 503 : 200;} void waitMs(int n){waits+=n;} void run(String id){',
    Desk: "static class Ledger {int calls;void insert(int d){calls++;}} Ledger ledger=new Ledger();",
    Gateway:
      "static final java.util.concurrent.TimeUnit MILLISECONDS=java.util.concurrent.TimeUnit.MILLISECONDS; int command; java.util.concurrent.CompletableFuture<Integer> sendOnce(int c){return new java.util.concurrent.CompletableFuture<>();} int gatewayTimeout(){return 504;} int create() throws Exception {",
    Search:
      "record Query(){} void logEnqueue(Query q){} void logStart(Query q){} java.util.concurrent.Executor pool=Runnable::run; int lookup(Query q){return 1;} void reply(Query q,int r){}",
  };
  const boards = [
    ...walks.slice(0, 2).map((w) => w.board),
    ...Object.values(investigations).flatMap((t) => [
      t.initial.board,
      t.return.board,
    ]),
  ];
  const starts = boards[1].events.filter((e) =>
    e[4].startsWith("start attempt"),
  );
  assert.deepEqual(
    starts.map((e) => e[2]),
    ["K4", "K5", "K4", "K4"],
  );
  const k4 = boards[1].events.filter((e) => e[2] === "K4");
  assert.deepEqual([k4[2][0] - k4[1][0], k4[4][0] - k4[3][0]], [20, 20]);
  for (const board of boards)
    for (const { file, first, lines } of board.files) {
      const name = file.split(".")[0];
      writeFileSync(
        join(cwd, file),
        "import java.util.concurrent.TimeoutException; class " +
          name +
          " { " +
          (extras[name] ?? "") +
          "\n".repeat(first - 1) +
          lines.join("\n") +
          (name === "Gateway" || name === "SearchClient" ? "}" : "") +
          "}",
      );
    }
  writeFileSync(
    join(cwd, "Inspect.java"),
    `class Inspect {
 static void check(boolean value){if(!value)throw new AssertionError();}
 static void frame(Throwable ex,String file,int line){check(java.util.Arrays.stream(ex.getStackTrace()).anyMatch(t->file.equals(t.getFileName())&&line==t.getLineNumber()));}
 public static void main(String[] args) throws Exception {
   Policy p=new Policy();
   try{p.allowed(null,0);throw new AssertionError();}catch(IllegalStateException e){
     check(e.getCause() instanceof NullPointerException);
     frame(e,"Policy.java",15);frame(e.getCause(),"Policy.java",13);
   }
   check(p.allowed(4,1) && !p.allowed(4,4) && !p.allowed(0,0));
   SearchClient a=new SearchClient(), b=new SearchClient();
   a.run("K4");b.run("K5");
   check(a.starts==3 && b.starts==1 && a.waits==40 && b.waits==0);
   Desk d=new Desk();
   try{d.accept("14d");throw new AssertionError();}catch(IllegalStateException e){
     check(e.getCause() instanceof NumberFormatException);
     frame(e,"Desk.java",45);frame(e.getCause(),"Periods.java",17);frame(e.getCause(),"Desk.java",42);
   }
   check(d.ledger.calls==0);
   for(String raw:new String[]{"0","31","2147483648"}){
     try{d.accept(raw);throw new AssertionError();}catch(IllegalStateException e){check(e.getCause() instanceof IllegalArgumentException);}
   }
   check(d.ledger.calls==0);d.accept("14");check(d.ledger.calls==1);
   Labels l=new Labels();
   check("42".equals(l.render("ENG:42")));
   try{l.render("ENG");throw new AssertionError();}catch(IllegalStateException e){
     check(e.getCause() instanceof ArrayIndexOutOfBoundsException);
     frame(e,"Labels.java",33);frame(e.getCause(),"Shelf.java",10);frame(e.getCause(),"Labels.java",31);
   }
   try{l.render("SCI:");throw new AssertionError();}catch(IllegalArgumentException e){frame(e,"Shelf.java",11);}
   check(l.render("ART:7:9").equals("7"));
   check(new Gateway().create()==504);
   new Search().dispatch(new Search.Query());
 }
}`,
  );
  execFileSync("javac", ["--release", "21", "-g", "Inspect.java"], { cwd });
  execFileSync("java", ["-cp", cwd, "Inspect"], { cwd });
  assert.equal(investigations.decode.initial.expected[1], 0);
  assert.equal(investigations.decode.return.expected[1], 2);
  console.log(
    "Eight Java excerpts compiled. Unboxing, retries, conversion, guard, inserts, missing/empty fields, three exception chains and timeout checked.",
  );
} finally {
  rmSync(cwd, { force: true, recursive: true });
}
