import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const username = "tutor-fixture",
  password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test",
  VERCEL: "",
  VERCEL_ENV: "",
  VERCEL_TARGET_ENV: "",
  RAILWAY_ENVIRONMENT: "",
  DSA_DEMO: "",
  PREVIEW_MONGODB_URI: "",
  MONGODB_URI: "",
  DOTENV_CONFIG_PATH: "/dev/null",
  USERNAME: "",
  PASSWORD: "",
  JWT_SECRET: "",
  SESSION_SECRET: "",
  LOGIN_USERNAME: username,
  LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
async function login(p, ready = ".tutor-next") {
  await p.getByLabel("Username").fill(username);
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.locator(".auth-form button").click();
  await p.locator(ready).waitFor();
}
try {
  browser = await chromium.launch({ channel: "chrome" });
  for (const width of [1366, 390]) {
    const p = await browser.newPage({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
      isMobile: width === 390,
      hasTouch: width === 390,
    });
    p.setDefaultTimeout(10000);
    await p.goto(base + "/#home");
    await login(p, ".home-feature");
    const median = (a) =>
      Math.round(a.sort((x, y) => x - y)[Math.floor(a.length / 2)] * 10) / 10;
    for (const [hash, selector] of [
      ["home", ".home-feature"],
      ["dsa", ".table-problem-row"],
      ["theory/java/java:types", "select[aria-label='Concept']"],
      ["tutor", ".tutor-next"],
    ]) {
      const times = [];
      for (let n = 0; n < 4; n++) {
        const start = performance.now();
        await p.goto(base + "/?pass=" + n + "#" + hash);
        if (hash === "dsa")
          await p.getByLabel("Search problems").fill("Koko Eating Bananas");
        if (hash.startsWith("theory"))
          await p.getByLabel("Concept", { exact: true }).waitFor();
        else await p.locator(selector).first().waitFor();
        times.push(performance.now() - start);
      }
      console.log(
        width,
        hash,
        "first ms",
        Math.round(times[0]),
        "warm median",
        median(times.slice(1)),
      );
    }
    for (const path of [
      "tutor",
      "backup",
      ...(process.argv.includes("--map")
        ? ["knowledge?subject=db", "knowledge?id=oop:records"]
        : []),
    ]) {
      const t = await p.evaluate(async (path) => {
        const times = [];
        let bytes = 0;
        for (let n = 0; n < 11; n++) {
          const start = performance.now(),
            r = await fetch("/api/" + path);
          if (!r.ok) throw Error(String(r.status));
          bytes = (await r.arrayBuffer()).byteLength;
          times.push(performance.now() - start);
        }
        return { times, bytes };
      }, path);
      console.log(
        width,
        path,
        t.bytes,
        "bytes, warm median",
        median(t.times.slice(1)),
      );
    }
    await p.close();
  }
} finally {
  await browser?.close();
  server.close();
}
