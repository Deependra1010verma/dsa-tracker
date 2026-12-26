// Inject a renderer crash only inside a disposable copy of the local browser image.
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { limits } from "../dist/api/execution/sandbox.js";
const image = process.env.CAREER_BROWSER_IMAGE;
assert.match(image, /^sha256:[a-f0-9]{64}$/);
const args = limits.map((x) =>
  x
    .replace("320m", "640m")
    .replace("32m", "96m")
    .replace("limit=64", "limit=128")
    .replace("128:128", "512:512"),
);
const fault = `const {chromium}=require("/opt/studio/node_modules/playwright-core");
const launch=chromium.launch.bind(chromium);
chromium.launch=async opts=>{
 const browser=await launch(opts);
 const context=browser.newContext.bind(browser);
 browser.newContext=async options=>{
  const ctx=await context(options);
  ctx.on("page",p=>p.once("load",async()=>{
   p.on("crash",()=>console.error("synthetic renderer stopped"));
   const client=await ctx.newCDPSession(p);
   await client.send("Page.crash").catch(()=>{});
  }));
  return ctx;
 };
 return browser;
};
import("/opt/studio/worker.mjs");`;
for (const inject of [true, false]) {
  const name = "career-browser-" + randomUUID();
  const r = spawnSync(
    "docker",
    [
      "run",
      ...args,
      "--name",
      name,
      ...(inject ? ["--entrypoint=/usr/bin/timeout", image, "18", "node", "-e", fault] : [image]),
    ],
    {
      encoding: "utf8",
      timeout: 30000,
      input:
        JSON.stringify({
          files: {
            "index.html": '<div id="root"></div>',
            "Solution.tsx": "export default function Demo(){return <p>Recovered</p>}",
          },
          mode: "custom",
          id: "ui-forms",
        }) + "\n",
    },
  );
  if (inject) {
    assert.match(r.stderr, /synthetic renderer stopped/);
    assert.doesNotMatch(r.stdout, /"frame":/);
    console.log("Renderer crash observed, no preview or grade returned", r.status);
  } else {
    assert.equal(r.status, 0);
    assert.match(JSON.parse(r.stdout).tree, /Recovered/);
    console.log("Clean replacement rendered successfully");
  }
}
