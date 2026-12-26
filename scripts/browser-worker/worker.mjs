import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { SourceMap } from "node:module";
import { build } from "esbuild";
import { createInterface } from "node:readline";
import { component, plan, evaluatePlan } from "./checks.mjs";
import { grade } from "./grade.mjs";
const input = createInterface({ input: process.stdin })[Symbol.asyncIterator]();
let {
  files,
  live,
  mode,
  id,
  dataset,
  actions = [],
  width = 390,
} = JSON.parse((await input.next()).value);
const write = (o) => process.stdout.write(JSON.stringify(o) + "\n");
const seed = id.slice(3);
const origin = "https://exercise.invalid";
// Protocol replies and UI events can arrive in either order during a request.
const pending = [],
  edits = [],
  waiting = [];
async function pump() {
  for await (const line of input) {
    const msg = JSON.parse(line);
    if (msg.files) {
      if (waiting.length) waiting.shift()(msg);
      else edits.push(msg);
    } else pending.shift()?.(msg);
  }
  for (const done of [...pending, ...waiting]) done(null);
}
const nextEdit = () =>
  edits.length ? Promise.resolve(edits.shift()) : new Promise((done) => waiting.push(done));
const apiReply = () => new Promise((done) => pending.push(done));
const css = () =>
  Object.entries(files)
    .filter(([key]) => key.endsWith(".css"))
    .map(([, value]) => value)
    .join("\n");
const code = (source) =>
  JSON.stringify(Object.entries(source).filter(([name]) => !name.endsWith(".css")));
const product = ["product", "revalidate"].includes(seed);
function staticProduct(sku) {
  // Exported server markup only. No learner-supplied filesystem paths.
  const page = readFileSync(new URL("./products/" + sku + "/index.html", import.meta.url), "utf8");
  return page
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<link\b[^>]*>/gi, "")
    .replace("</head>", '<link rel="stylesheet" href="/style.css"></head>')
    .replace("</body>", '<script defer src="/main.js"></script></body>');
}
const checks = seed.endsWith("-checks");
const entry = checks
  ? component.replace("FORM", String(seed === "form-checks"))
  : `import React from "react";import {createRoot} from "react-dom/client";import App from "./Solution.tsx";
const root=createRoot(document.getElementById("root"));
const request=async (path,signal)=>{const r=await fetch("/fixture/"+path,{signal});if(!r.ok)throw Error("Rejected");return r.json()};
const subs=new Set();
let Render=App;
const props={sku:document.getElementById("root").dataset.sku,subscribe:fn=>{subs.add(fn);return ()=>subs.delete(fn)},find:(q,s)=>request(encodeURIComponent(q),q==="a"?undefined:s),save:v=>request(String(v)),load:name=>request(name)};
if(` +
    JSON.stringify(seed) +
    `==="profile"){
 const Pricing=React.createContext(1);
 Render=function Currency({children}){
   const [factor,change]=React.useState(1);
   return React.createElement(Pricing.Provider,{value:factor},
      React.createElement("button",{onClick:()=>change(n=>n===1?2:1)},"Change rate"),children);
 };
 props.Rows=function Rows({revision}){
 const factor=React.useContext(Pricing);
 performance.mark("warehouse-row-render");
 const start=performance.now();
 const items=Array.from({length:600},(_,i)=>React.createElement("li",{key:i},"Item "+i+" · "+((i*factor+revision)/100).toFixed(2)));
 performance.measure("warehouse-calculation",{start,end:performance.now()});
 return React.createElement("section",null,React.createElement("output",null,"Revision "+revision),React.createElement("ul",null,...items))
 }
}
function mount(){
 const child=React.createElement(App,props);
 root.render(Render===App?child:React.createElement(Render,null,child))
}
mount();
if(` +
    JSON.stringify(seed) +
    `==="effects"||` +
    JSON.stringify(seed) +
    `==="subscribe"){
for(const command of ["Deliver A","Deliver B","Reconnect"]){
 const b=document.createElement("button");b.textContent=command;document.body.appendChild(b);
 b.onclick=()=>{if(command==="Reconnect"){root.render(null);setTimeout(mount,60)}else subs.forEach(fn=>fn(command.slice(-1)))}
}}
`;
async function bundle() {
  const out = await build({
    stdin: { contents: entry, loader: "jsx", resolveDir: process.cwd() },
    jsx: "automatic",
    sourcemap: "external",
    outfile: "bundle.js",
    bundle: true,
    write: false,
    define: { "process.env.NODE_ENV": '"production"' },
    logLevel: "silent",
    plugins: [
      {
        name: "files",
        setup(b) {
          b.onResolve({ filter: /.*/ }, (a) => {
            if (a.importer.startsWith("/opt/studio/node_modules/")) return;
            if (["react", "react/jsx-runtime", "react-dom/client", "react-dom"].includes(a.path))
              return { path: import.meta.resolve(a.path).slice(7) };
            if (a.path.startsWith("./")) {
              const n = a.path.slice(2);
              for (const ext of ["", ".tsx", ".ts", ".jsx", ".js", ".css"])
                if (Object.hasOwn(files, n + ext)) return { path: n + ext, namespace: "editor" };
            }
            return { errors: [{ text: "Use local files or React imports only" }] };
          });
          b.onLoad({ filter: /.*/, namespace: "editor" }, ({ path }) => ({
            contents: files[path],
            loader: path.endsWith(".css") ? "empty" : path.split(".").pop(),
          }));
        },
      },
    ],
  });
  return {
    script: out.outputFiles.find((f) => f.path.endsWith(".js")).text,
    map: new SourceMap(JSON.parse(out.outputFiles.find((f) => f.path.endsWith(".js.map")).text)),
  };
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let browser;
async function run() {
  let script, map, rows;
  if (checks && mode !== "custom") {
    try {
      rows = plan(files);
    } catch {
      return {
        status: "compile",
        stderr: "Checks.json: use 1–20 valid steps as shown in the brief.",
      };
    }
  }
  try {
    ({ script, map } = await bundle());
  } catch (e) {
    const err = e.errors?.[0],
      l = err?.location;
    return {
      status: "compile",
      stderr:
        (l?.file?.replace("editor:", "") || "Solution.tsx") +
        ":" +
        (l?.line || 1) +
        ":" +
        (l?.column || 0) +
        " " +
        (err?.text || "Build failed").slice(0, 320),
    };
  }
  if (mode === "compile") {
    if (checks) return { status: "compiled", stdout: "Test steps validated." };
    const problems = await (await import("./types.mjs")).diagnose(files);
    return problems
      ? { status: "compile", stderr: problems }
      : { status: "compiled", stdout: "Browser bundle built. TypeScript checks passed." };
  }
  browser = await chromium.launch({
    executablePath: "/usr/bin/chromium-headless-shell",
    args: [
      "--disable-dev-shm-usage",
      "--disable-background-networking",
      "--no-zygote",
      "--disable-gpu",
    ],
    timeout: 5000,
  });
  let step = "Mount the component",
    logs = [],
    trace = [];
  const preview = mode === "custom";
  for (const hidden of typeof dataset === "boolean"
    ? [dataset]
    : mode === "submit"
      ? [false, true]
      : [false]) {
    const ctx = await browser.newContext({
      serviceWorkers: "block",
      acceptDownloads: false,
      viewport: { width: preview ? width : hidden ? 360 : 880, height: 510 },
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(1700);
    p.on("crash", () => {
      void browser.close().catch(() => {});
      process.exitCode = 1;
    });
    let error = "",
      count = 0;
    const calls = [],
      delivered = [];
    let aborted = false,
      feedCount = 0;
    p.on("requestfailed", (req) => {
      if (
        req.method() === "POST" &&
        req.url().includes("/api/stock?") &&
        req.failure()?.errorText.includes("ABORTED")
      )
        aborted = true;
    });
    const add = (xs, x) => {
      if (!hidden && xs.length < 18) xs.push(x.slice(0, 140));
    };
    p.on("console", (m) => {
      // Expected API rejections already appear with method and status in the request log.
      if (
        m.type() === "log" ||
        (m.type() === "error" && !m.text().startsWith("Failed to load resource:"))
      )
        add(logs, m.text());
    });
    p.on("pageerror", (e) => {
      const frames = Array.from((e.stack || "").matchAll(/main\.js:(\d+):(\d+)/g));
      let location = "";
      for (const [, line, col] of frames) {
        const item = map.findEntry(Number(line) - 1, Number(col) - 1);
        const file = item.originalSource?.replace(/^editor:/, "");
        if (file && Object.hasOwn(files, file)) {
          location = file + ":" + (item.originalLine + 1) + ":" + (item.originalColumn + 1) + " ";
          break;
        }
      }
      error = location + e.message.slice(0, 300);
    });
    p.on("dialog", (d) => d.dismiss().catch(() => {}));
    const policy =
      "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-src 'none'; object-src 'none'; sandbox allow-scripts allow-same-origin allow-forms";
    await ctx.route("**/*", async (route) => {
      const r = route.request(),
        u = new URL(r.url());
      if (u.origin !== origin || ++count > 55 || r.frame() !== p.mainFrame()) return route.abort();
      const send = (contentType, body, status = 200) =>
        route.fulfill({
          status,
          contentType,
          body,
          headers: { "Content-Security-Policy": policy, "X-Content-Type-Options": "nosniff" },
        });
      if (product && /^\/products\/(tea|bun|rice)\/$/.test(u.pathname))
        return send("text/html", staticProduct(u.pathname.split("/")[2]));
      if (u.pathname === "/")
        return send(
          "text/html",
          '<link rel="stylesheet" href="/style.css">' +
            (checks ? '<div id="root"></div>' : files["index.html"]) +
            '<script defer src="/main.js"></script>',
        );
      if (u.pathname === "/main.js") return send("text/javascript", script);
      if (u.pathname === "/style.css")
        return send(
          "text/css",
          Object.entries(checks ? {} : files)
            .filter(([n]) => n.endsWith(".css"))
            .map(([, v]) => v)
            .join("\n"),
        );
      if (
        u.pathname.startsWith("/api/") &&
        ["intake","routing","receipts", "reserve", "return", "ledger", "uncertain", "abort", "overlap"].includes(
          seed,
        ) &&
        calls.length < 18
      ) {
        const path = u.pathname + u.search;
        calls.push(path);
        write({ request: path, method: r.method() });
        const reply = await apiReply();
        if (!reply) return route.abort();
        if (seed === "overlap" && path.endsWith("page=0")) await pause(750);
        delivered.push(path);
        add(trace, r.method() + " " + path + " → " + reply.status);
        if (
          r.method() === "POST" &&
          reply.status === 201 &&
          ["uncertain", "abort"].includes(seed)
        ) {
          await pause(seed === "abort" ? 850 : 420);
          if (seed === "uncertain") {
            add(trace, "Reply lost after commit");
            return route.abort("connectionreset");
          }
          add(trace, "Late response after commit");
        }
        return send("application/json", JSON.stringify(reply.body), reply.status);
      }
      if (!u.pathname.startsWith("/fixture/")) return route.abort();
      const name = u.pathname.slice(9);
      calls.push(name);
      add(trace, "GET " + name);
      const n = calls.filter((x) => x === name).length;
      let value = name.toUpperCase(),
        status = 200,
        delay = 100;
      if (checks && name === "feed") {
        status = ++feedCount % 2 ? 503 : 200;
        delay = 400;
      }
      if (product) {
        delay = 360;
        value = {
          price:
            (name === "price-tea" ? 30 : name === "price-bun" ? 12 : 48) +
            (seed === "revalidate" && n >= 3 ? 5 : 0),
        };
        if ((name === "price-bun" && n === 1) || (seed === "revalidate" && n === 2)) status = 503;
      }
      if (seed === "guard") value = { amount: n === 1 ? (hidden ? -1 : "24") : hidden ? 0 : 24 };
      if (seed === "escape") value = hidden ? "<em>Tea & Bun</em>" : "<b>Receipt</b>";
      if (seed === "promises") {
        delay = name.length === 1 ? 650 : 60;
        if (name === "bad") status = 503;
      }
      if (seed === "races") {
        delay = 350;
        if (calls.length === 1) status = 409;
      }
      if (seed === "unions") {
        value = name === "Paid" ? 42 : n === 1 ? (hidden ? -1 : "invalid") : 7;
      }
      if (seed === "http-cache") {
        if (name === "first") value = { ids: ["A", "B"], next: "second" };
        else if (n === 1) status = 503;
        else value = { ids: ["B", hidden ? "D" : "C"], next: null };
      }
      await pause(delay);
      return send("application/json", JSON.stringify(value), status);
    });
    try {
      if (checks && !preview)
        return await evaluatePlan(p, rows, seed === "form-checks", mode === "submit", origin);
      await p.goto(origin + (product ? "/products/" + (hidden ? "rice" : "tea") + "/" : ""));
      await pause(70);
      if (preview) {
        let cycles = 0;
        for (;;) {
          for (const a of actions) {
            if (a.click) await p.mouse.click(...a.click);
            else if (a.key) await p.keyboard.press(a.key);
            else if (a.text) await p.keyboard.insertText(a.text);
            else if (a.scroll) await p.mouse.wheel(0, a.scroll);
          }
          await pause(cycles ? 65 : 320);
          const frame = (await p.screenshot({ type: "jpeg", quality: 78, timeout: 1700 })).toString(
            "base64",
          );
          const tree = await p
            .locator("body")
            .ariaSnapshot({ timeout: 900 })
            .catch(() => "");
          const result = {
            status: error ? "runtime" : "ran",
            frame,
            tree: tree.slice(0, 3500),
            stdout: logs.join("\\n"),
            trace: trace.join("\\n"),
            stderr: error,
          };
          if (!live) return result;
          if (++cycles > 72)
            return { status: "cancelled", stderr: "Interaction limit reached. Restart preview." };
          write(result);
          const change = await nextEdit();
          if (!change) return { status: "cancelled" };
          const rebuild = code(change.files) !== code(files);
          const style = css();
          ({ actions, files } = change);
          if (width !== change.width) {
            width = change.width;
            await p.setViewportSize({ width, height: 510 });
          }
          if (rebuild) {
            try {
              ({ script, map } = await bundle());
            } catch (e) {
              const issue = e.errors?.[0];
              return {
                status: "compile",
                stderr:
                  (issue?.location?.file || "Solution.tsx") +
                  ":" +
                  (issue?.location?.line || 1) +
                  " " +
                  (issue?.text || "Build failed"),
              };
            }
            error = "";
            logs = [];
            trace = [];
            count = 0;
            await p.reload();
          } else if (css() !== style) {
            await p
              .locator('link[href^="/style.css"]')
              .first()
              .evaluate((link, n) => (link.href = "/style.css?v=" + n), cycles);
          }
        }
      }
      await grade({
        p,
        seed,
        hidden,
        calls,
        delivered,
        cancelled: () => aborted,
        report: (line) => add(logs, line),
        pause,
        check: (s) => {
          step = s;
        },
      });
      if (error) throw Error();
    } catch {
      return {
        status: error ? "runtime" : "wrong",
        group: hidden ? "Protected interaction" : step,
        stderr: hidden ? "Check the edge cases in the brief." : error || step,
        stdout: logs.join("\n"),
        trace: trace.join("\n"),
      };
    } finally {
      await ctx.close();
    }
  }
  return {
    status: mode === "submit" ? "accepted" : "sample",
    stdout: ["Browser interactions passed", ...logs].join("\n"),
    trace: trace.join("\n"),
  };
}
try {
  void pump();
  write(await run());
} catch {
  write({ status: "infrastructure", stderr: "Browser worker unavailable" });
} finally {
  await browser?.close();
  process.exitCode = 0;
  process.stdin.destroy();
}
