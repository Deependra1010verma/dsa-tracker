// Fixed author examples only. Generate an isolated Maven project for the reviewer.
// Run from the repository root with node --import tsx docs/verification/batch-30-excerpts.mjs.
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
} from "node:fs";
const { studioRoutes } = await import("../../src/api/theory/javaPilot.ts");
const { trials, simulate, excerpt } =
  await import("../../src/theory/studio/model.ts");
const dir = mkdtempSync(join(tmpdir(), "careeros-excerpts-")) + "/",
  path = "src/test/java/careeros/";
mkdirSync(dir + path, { recursive: true });
copyFileSync("scripts/db-verification/pom.xml", dir + "pom.xml");
let java = readFileSync("scripts/TheoryFlow.java", "utf8");
let db = readFileSync(
  "scripts/db-verification/" + path + "DatabaseFixturesTest.java",
  "utf8",
);
const compiler=[],members=[];
let j = [],
  d = [];
for (const [
  key,
  {
    controls: [a, b, c],
  },
] of Object.entries(trials)) {
  if (/^(os|net|spring|lld|hld|devops|frontend):/.test(studioRoutes[key][1])) continue;
  for (let x = 0; x < a.length - 1; x++)
    for (let y = 0; y < b.length - 1; y++)
      for (let z = 0; z < (c?.length ?? 2) - 1; z++) {
        const choices = [x, y, z];
        const q = excerpt(key, choices);
        const trace = simulate(key, choices),
          last = trace.at(-1);
        switch (key.split(".")[1].split("@")[0]) {
          case "variants": {
            const name="Fixture"+members.length;
            members.push("static class "+name+"{"+q+"}");
            j.push("check(new "+name+"().new Model().demo().equals("+JSON.stringify(last)+"));");
            break;
          }
          case "bounds":
            compiler.push([q,last==="compiles"]);
            break;
          case "instances":
          case "promise":
          case "decorate":
          case "subtype":
          case "dispatch":
          case "lifecycle":
          case "states":
          case "identity":
          case "ports":
          case "metrics":
          case "duplicates":
          case "capture": case "collect": case "init": case "roots": case "future": case "cancel":
            j.push(q+"\ncheck(result.equals("+JSON.stringify(last)+"));");
            break;
          case "cleanup": case "containers": case "keys": case "ordering": case "sharing": case "cursor":
          case "copies": case "block": case "calls": case "unbox":
          case "text": case "publishText": case "causes":
            j.push("try {"+q+"\ncheck(result.equals("+JSON.stringify(last)+"));}catch(NullPointerException ex){check("+(last==="NullPointerException")+");}");
            break;
          case "optional":
            j.push(
              "calls=0;down=" +
                !!z +
                ";try{" +
                q +
                "\ncheck(" +
                (last.startsWith("Bill")
                  ? "bill==" + last.split(" ")[1]
                  : "false") +
                ");}catch(IllegalStateException e){check(" +
                last.startsWith("Exception") +
                ");}check(calls==" +
                trace[2][0] +
                ");",
            );
            break;
          case "streams":
            j.push(
              q +
                (z
                  ? "check(result!=null);"
                  : "check(result.orElse(-1)==" +
                    (last.match(/\d+/)?.[0] || "-1") +
                    ");"),
            );
            break;
          case "creation":
            j.push(
              q +
                (last.endsWith("null")
                  ? "check(p==null);"
                  : "check(p.units==" + last.match(/\d+/)[0] + ");"),
            );
            break;
          case "balance":
            j.push(
              q + "check(w.getBalance()==" + last.split(" ").at(-1) + ");",
            );
            break;
          case "atomic":
          case "claim":
          case "snapshotRead":
          case "cycle":
          case "versions":
            d.push("transactionTrace("+[JSON.stringify(key),x,y,JSON.stringify(last)].join(",")+");");
            break;
          case "redo":
          case "scan":
          case "seek":
          case "interval":
          case "prefix":
          case "loops":
          case "workload":
          case "paging":
          case "restore":
          case "standby":
          case "receipt":
          case "generated":
          case "detached":
          case "reversal":
          case "owning":
          case "orphan":
          case "lazy":
          case "fanout":
          case "parentPage":
          case "tuples":
          case "stale":
          case "chunks":
          case "layers":
          case "defense":
            d.push("verifyStudio("+[JSON.stringify(key),x,y,JSON.stringify(last)].join(",")+");");
            break;
          case "members":
          case "guard":
          case "outer":
          case "anti":
          case "reporting":
          case "frames":
          case "facts":
          case "nulls":
          case "groups": {
            const answer =
              last === "Kept none" ? [] : last.slice(5).split(", ");
            d.push(
              "try(var c=open()){assertEquals(List.of(" +
                answer.map((v) => JSON.stringify(v)).join(",") +
                "),rows(c," +
                JSON.stringify(q) +
                "));}",
            );
            break;
          }
          case "context":
            d.push(
              "statements.clear();orm.inTransaction(session->{" +
                q +
                "\nassertEquals(" +
                trace[3][0] +
                ",statements.size());assertEquals(" +
                (trace[0].at(-1) === trace[2].at(-1)) +
                ",a==c);assertEquals(" +
                (trace[1].at(-1) === trace[2].at(-1)) +
                ",b==c);});",
            );
            break;
          case "flush":
            d.push(
              "try(var other=open();var session=orm.openSession()){execute(other,\"update purchases set status='draft' where id=7\");" +
                q.replace(
                  "// Second connection reads here",
                  'assertEquals(List.of("draft"),rows(other,query));session.doWork(c->assertEquals(List.of("' +
                    (x ? "draft" : "packed") +
                    '"),rows(c,query)));',
                ) +
                '\nassertEquals(List.of("' +
                last.split(" ").at(-1) +
                '"),rows(other,query));}',
            );
            break;
          default:
            throw Error(key);
        }
      }
}
assert.equal(j.length, 248);
assert.equal(compiler.length,6);
const {spawnSync}=await import("node:child_process");
for(const [code,ok] of compiler){
  const file=join(dir,"Trial.java");
  writeFileSync(file,"import java.util.*;class Trial { void check(){"+code+"}}");
  const compiled=spawnSync("javac",["--release","21","-XDrawDiagnostics",file],{encoding:"utf8"});
  assert.equal(compiled.status,ok?0:1,code+compiled.stderr);
  if(!ok)assert.match(compiled.stderr,/compiler.err.(cant.apply|prob.found.req)/);
}
assert.equal(d.length, 239);
java =
  java.trim().slice(0, -1) +members.join("\n")+
  "static boolean down;static int fetchPrice(){return price(down);}static void log(Exception e){}\nstatic void all() throws Exception {\n" +
  j.map((s) => "{" + s + "}\n").join("") +
  "}}";
db =
  db.trim().slice(0, -1) +
  '@Test @Order(19) void shownExcerpts() throws Exception { TheoryFlow.all(); String query="SELECT status FROM purchases WHERE id=7";\n' +
  d.join("\n") +
  "}}";
writeFileSync(dir + path + "TheoryFlow.java", "package careeros; import java.io.*; import java.util.function.*; import java.util.stream.*; import static java.util.stream.Collectors.*; import java.util.concurrent.*;\n" + java);
writeFileSync(dir + path + "DatabaseFixturesTest.java", db);
console.log(dir + "pom.xml");
