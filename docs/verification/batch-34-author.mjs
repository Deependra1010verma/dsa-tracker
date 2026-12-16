// Fixed repository examples only. Never import learner records or run learner submissions.
import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { workCases as w } from "../../src/api/engineering/work.ts";
import { workWalks } from "../../src/components/workWalks.ts";
const dir = mkdtempSync(join(tmpdir(), "work-author-"));
const put = (path, text) => writeFileSync(join(dir, path), text + "\n");
const code = (packet, n = 0) => packet.board.files[n].lines.join("\n");
try {
  const sources = [];
  for (const packet of [
    w.tracework.initial,
    w.tracework.return,
    w.patchwork.initial,
    w.patchwork.return,
    w.evolve.return,
    w.integrate.return,
  ]) {
    for (const f of packet.board.files.filter((f) =>
      f.file.endsWith(".java"),
    )) {
      put(f.file, f.lines.join("\n"));
      sources.push(f.file);
    }
  }
  for (let i = 0; i < 3; i++)
    put(["base", "ours", "theirs"][i], code(w.integrate.initial, i));
  const merge = spawnSync(
    "git",
    ["merge-file", "-p", "ours", "base", "theirs"],
    { cwd: dir, encoding: "utf8" },
  );
  assert.equal(merge.status, 1);
  assert.equal(merge.stdout.trim(), code(w.integrate.initial, 3));
  // Apply independent edits to different files using Git's three-way algorithm.
  for (const [i, f] of w.integrate.return.board.files.slice(0, 2).entries()) {
    const merged = f.lines.join("\n");
    const base =
      i === 0
        ? merged.replace("page - 1", "page")
        : merged.replace("index + 1", "index - 1");
    put("base", base);
    put("ours", i === 0 ? merged : base);
    put("theirs", i === 1 ? merged : base);
    assert.equal(
      execFileSync("git", ["merge-file", "-p", "ours", "base", "theirs"], {
        cwd: dir,
        encoding: "utf8",
      }).trim(),
      merged,
    );
  }
  put(
    "Check.java",
    `import java.util.*;
class Search {${code(workWalks[0], 1)}}
class Example {
 ${code(workWalks[0])}
 ${code(workWalks[1])}
 ${code(workWalks[3])}
}
class FixedRepo {
 static int offset(int index){return index*10;}
}
class FixedController {
 static int start(int page){return FixedRepo.offset(page-1);}
}
class Check {
 static void check(boolean b){if(!b)throw new AssertionError();}
 static int clamp(int n){return Math.min(50,Math.max(1,n));}
 public static void main(String[] args){
   Example e=new Example();check(e.size(25)==20 && e.size(12)==12);
   check(e.count(1,1)==0 && e.count(2,4)==2);
   check((long)Integer.MAX_VALUE-Integer.MIN_VALUE+1==4294967296L);
   check(e.count()==0);e.add();check(new Example().count()==1);
   check(Quote.amount(1)==430 && Quote.amount(2)==960);
   List<Integer> in=List.of(-3,4,5,6);
   check(Shelf.list(in).equals(List.of(4)));
   check(in.stream().filter(Policy::visible).limit(2).toList().equals(List.of(4,5)));
   check(Volume.bytes(50000,50000)==-1794967296L);
   for(int n:new int[]{0,46340,46341,50000,Integer.MAX_VALUE}){
     check((long)n*n==Math.multiplyExact((long)n,n));
     check((Volume.bytes(n,n)==(long)n*n)==(n<=46340));
   }
   var a=new ArrayList<>(List.of(-1,-2,3,-4));Cleanup.purge(a);
   check(a.equals(List.of(-2,3)));
   a.removeIf(n->n<0); check(a.equals(List.of(3)));
   for(int n:new int[]{Integer.MIN_VALUE,-4,1,20,50,80,Integer.MAX_VALUE}){
     int want=n<1?1:n>50?50:n;
     check(clamp(n)==want && clamp(clamp(n))==want);
   }
   for(int v:new int[]{1,2})for(String label:new String[]{null,""," ","x"}){
     boolean fixed=label==null?v==1:!label.isBlank();
     check((Rules.accepts(v,label)!=fixed)==(v==1 && label==null));
   }
   for(int page:new int[]{1,2,100}){
     check(Controller.start(page)==page*10);
     check(FixedController.start(page)==page*10-10);
   }
 }
}`,
  );
  execFileSync("javac", ["--release", "21", ...sources, "Check.java"], {
    cwd: dir,
  });
  execFileSync("java", ["Check"], { cwd: dir });
  console.log(
    "JDK examples, boundary checks and git merge-file conflict passed",
  );
  if (!process.argv.includes("--jdk-only")) {
    const app = `import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
${code(w.evolve.initial)}
${code(w.evolve.initial, 1).replace("const retries", "const legacy")}
${code(w.ticket.return)}
const inputs=[undefined,null,0,1,2];
const keys=[];
let i=0;
const draft={},newKey=()=>++i,send=(_,k)=>keys.push(k);
${code(w.ticket.return, 1)}
const stable=newKey();
submit(draft,()=>stable,send);submit(draft,()=>stable,send);
const oldSize=(()=>{ ${code(workWalks[4])} return size; })();
const newSize=(()=>{ ${code(workWalks[4], 1)} return size; })();
window.out=[inputs.map(retries),inputs.map(legacy),inputs.map(n=>n??2),keys,[0,1,10,11].map(oldSize),[0,1,10,11].map(newSize)];
function Picker({fixed}){
const [selected,setSelected]=useState<number[]>([9]);
const visible=[2,4];
${code(w.ticket.initial)}
const union=()=>setSelected(old=>[...new Set([...old,...visible])]);
return <button onClick={fixed?union:addVisible}>{selected.join(",")}</button>
}
createRoot(document.querySelector("main")).render(<><Picker fixed={false}/><Picker fixed={true}/></>);`;
    const result = await build({
      stdin: { contents: app, resolveDir: process.cwd(), loader: "tsx" },
      bundle: true,
      write: false,
    });
    const browser = await chromium.launch({ channel: "chrome" });
    try {
      const p = await browser.newPage();
      await p.setContent("<main></main>");
      await p.addScriptTag({ content: result.outputFiles[0].text });
      assert.deepEqual(await p.evaluate(() => window.out), [
        [2, 2, 2, 1, 2],
        [2, 2, 0, 1, 2],
        [2, 2, 0, 1, 2],
        [1, 2, 3, 3],
        [0, 1, 10, 10],
        [1, 1, 10, 10],
      ]);
      const buttons = p.locator("button");
      await buttons.first().click();
      await buttons.last().click();
      assert.deepEqual(await buttons.allTextContents(), ["9,4", "9,2,4"]);
      await buttons.last().click();
      assert.equal(await buttons.last().textContent(), "9,2,4");
      console.log(
        "TypeScript defaults, JS retry keys and React snapshot versus functional update passed",
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  rmSync(dir, { force: true, recursive: true });
}
