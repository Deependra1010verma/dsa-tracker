// Only compile checked-in examples. Each browser context has a synthetic HTTP origin.
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const names = [
  "forms",
  "responsive",
  "focus",
  "closures",
  "promises",
  "unions",
  "architecture",
  "keys",
  "state",
  "effects",
  "races",
  "storage",
  "http-cache",
  "performance",
];
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: "tsx",
    contents: `
import {createRoot} from "react-dom/client";
${names.map((n, i) => "import E" + i + ' from "./scripts/frontend/examples/' + n + '";').join("\n")}
const Example=[${names.map((_, i) => "E" + i)}][Number(location.search.slice(1))];
const root=createRoot(document.querySelector("main"));
Object.assign(window,{root,renders:0,calls:[],listeners:new Set()});
let attempt=0;
const props={
 find:(q,s)=>{calls.push(q);if(q==="x")return Promise.reject();if(q==="A"){s.onabort=()=>window.cancelled=true;return new Promise(resolve=>window.release=()=>resolve("A"))}return Promise.resolve(q)},
 load:async key=>{calls.push(key);switch(key){case "Paid":return 7;case "Pending":return attempt++?3:"3";case "first":return {ids:["A","B"],next:"second"};default:return {ids:["B","C"],next:null}}},
 subscribe:f=>{listeners.add(f);return ()=>listeners.delete(f)},
 save:()=>attempt++?Promise.resolve():new Promise((_,reject)=>window.reject=reject)
};
root.render(<Example {...props}/>)
`,
  },
  bundle: true,
  write: false,
  jsx: "automatic",
  plugins: [
    {
      name: "measure",
      setup(b) {
        b.onLoad({ filter: /performance\.tsx$/ }, ({ path }) => ({
          loader: "tsx",
          contents: readFileSync(path, "utf8").replace(
            "return <output>",
            "window.renders++; return <output>",
          ),
        }));
      },
    },
  ],
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [i, name] of names.entries()) {
    const p = await browser.newPage({ viewport: { width: 320, height: 844 } });
    p.setDefaultTimeout(3500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) =>
      new URL(r.request().url()).origin !== "http://fixture.invalid"
        ? r.abort()
        : r.request().url().endsWith(".js")
          ? r.fulfill({ contentType: "text/javascript", body: bundle.outputFiles[0].text })
          : r.fulfill({
              contentType: "text/html",
              body: '<!doctype html><html lang="en"><title>Test</title><main></main><script src="/test.js"></script></html>',
            }),
    );
    await p.goto("http://fixture.invalid/?" + i);
    const input = p.locator("input"),
      click = (n) => p.getByRole("button", { name: n, exact: true }).click(),
      see = (t) => p.getByText(t, { exact: true }).first().waitFor();
    await p.locator("main > *").first().waitFor();
    switch (name) {
      case "forms":
        for (const n of ["", "2.5", "5001", "0"]) {
          await input.fill(n);
          assert.equal(await input.evaluate((e) => e.checkValidity()), false);
        }
        await input.fill("250");
        await input.press("Enter");
        await see("250 cents accepted");
        break;
      case "responsive":
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
        await p.setViewportSize({ width: 1100, height: 800 });
        assert.equal(
          await p.locator("section").evaluateAll((es) => new Set(es.map((e) => e.offsetTop)).size),
          1,
        );
        break;
      case "focus":
        await p.keyboard.press("Tab");
        await p.keyboard.press("Enter");
        await p.locator("dialog[open]").waitFor();
        await p.keyboard.press("Escape");
        await p.locator("button:focus").waitFor();
        assert.equal(await p.locator(":focus").innerText(), "Menu");
        await click("Menu");
        await click("Close");
        await p.locator("button:focus").waitFor();
        break;
      case "closures":
        await input.fill("Be");
        await input.press("ArrowDown");
        await input.press("ArrowDown");
        await input.press("Enter");
        assert.equal(await input.inputValue(), "Berlin");
        await input.fill("Z");
        await see("No locations");
        break;
      case "promises":
        await input.fill("Z");
        await input.fill("A");
        await p.waitForFunction(() => window.release);
        await input.fill("B");
        await see("B");
        assert.deepEqual(await p.evaluate(() => [window.cancelled, ...window.calls]), [
          true,
          "A",
          "B",
        ]);
        await p.evaluate(() => window.release());
        await input.fill("x");
        await see("Search failed");
        break;
      case "unions":
        await see("7");
        await click("Retry Pending");
        await see("3");
        break;
      case "architecture":
        await click("Amount");
        assert.equal(await p.locator("tbody td").first().innerText(), "B");
        await input.fill("a");
        assert.equal(await p.locator("tbody tr").count(), 1);
        await input.fill("zz");
        await see("No rows");
        break;
      case "keys":
        await click("Proposal");
        await click("Reply");
        await see("Agreed");
        await click("Proposal");
        assert.equal(await p.locator("li").count(), 1);
        break;
      case "state":
        await click("Remove Tea");
        await see("0 cents");
        await click("Add Tea");
        await click("Add Bun");
        await see("205 cents");
        break;
      case "effects":
        await p.waitForFunction(() => window.listeners.size === 1);
        await p.evaluate(() => window.listeners.forEach((f) => ["A", "A", "B"].forEach(f)));
        await see("2 unread");
        await click("Mark read");
        await see("0 unread");
        assert.equal(
          await p.evaluate(() => {
            window.root.unmount();
            return window.listeners.size;
          }),
          0,
        );
        break;
      case "races":
        await click("Reviewed");
        assert.ok(await p.locator("button[aria-pressed=true]").isDisabled());
        await p.evaluate(() => window.reject());
        await see("Rejected. Try again.");
        assert.equal(await p.locator("button").getAttribute("aria-pressed"), "false");
        await click("Reviewed");
        await see("Confirmed");
        break;
      case "storage":
        await input.fill("Jaya");
        await click("Continue");
        await click("Back");
        await p.reload();
        assert.equal(await input.inputValue(), "Jaya");
        await click("Continue");
        await click("Confirm");
        assert.equal(await input.inputValue(), "");
        break;
      case "http-cache":
        await see("End of activity");
        assert.deepEqual(await p.locator("li").allInnerTexts(), ["A", "B", "C"]);
        assert.deepEqual(await p.evaluate(() => window.calls), ["first", "second"]);
        break;
      case "performance":
        await input.pressSequentially("draft");
        assert.equal(await p.evaluate(() => window.renders), 1);
        await click("Add entry");
        await see("1 entries");
        assert.equal(await p.evaluate(() => window.renders), 2);
        break;
    }
    assert.deepEqual(errors, []);
    console.log(name, "passed");
    await p.context().close();
  }
} finally {
  await browser.close();
}
