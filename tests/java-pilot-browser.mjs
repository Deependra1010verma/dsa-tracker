import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const password = randomUUID();
Object.assign(process.env, {
  NODE_ENV: "test",
  VERCEL: "",
  VERCEL_ENV: "",
  VERCEL_TARGET_ENV: "",
  RAILWAY_ENVIRONMENT: "",
  USERNAME: "",
  PASSWORD: "",
  JWT_SECRET: "",
  SESSION_SECRET: "",
  PREVIEW_MONGODB_URI: "",
  MONGODB_URI: "",
  DOTENV_CONFIG_PATH: "/dev/null",
  DSA_DEMO: "",
  LOGIN_USERNAME: "theory-test",
  LOGIN_PASSWORD: password,
});
const { default: app } = await import("../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const { memoryTheory } = await import("../dist/api/theory/progress.js");
const { pilotRoutes, studioRoutes } =
  await import("../dist/api/theory/javaPilot.js");
const inspectDiagrams=process.argv.includes("--inspect40");
const ranges = {f41a:[211,219],f41b:[219,227],f41c:[227,235],inspect40:[166,211],h40a:[166,173],h40b:[173,180],h40c:[180,187],h40d:[187,191],v40a:[191,198],v40b:[198,205],v40c:[205,211],s39a:[116,130],s39b:[130,138],s39c:[138,146],d39a:[146,153],d39b:[153,160],d39c:[160,166],spring39:[116,146],lld39:[146,166],net3:[110,116],net2:[103,110],net1:[96,103],os3:[90,96],os2:[83,90],os1:[76,83],orm3:[75,76],orm2:[68,75],orm1:[63,68],db4:[59,63],db3:[52,59],original:[0,8],values:[8,15],"19b2":[15,22],"19b3":[22,28],oop1:[28,33],oop2:[33,40],db1:[40,45],db2:[45,52]};
const range = Object.entries(ranges).find(([name])=>process.argv.includes("--"+name))?.[1];
const diagramSample=process.argv.includes("--diagram-sample40");
const changed = diagramSample
  ? Object.entries(studioRoutes).filter(([, [,id]])=>["hld:scaling","hld:replication","hld:rate-limit","devops:git","devops:ci"].includes(id))
  : process.argv.includes("--computed39")
  ? Object.entries(studioRoutes).filter(([, [,id]])=>["spring:pagination","spring:metrics","spring:resilience","spring:deployment","lld:adapter","lld:value-objects","lld:state","spring:profiles","spring:transactions","spring:propagation","lld:responsibilities","lld:strategy","lld:boundaries","lld:repository","lld:factory"].includes(id))
  : process.argv.includes("--systems-diagrams")
  ? Object.entries(studioRoutes).filter(([key])=>["spaces","pathname","bits","gap"].some(id=>key==="flow."+id+"@1"))
  : null;
const group = Boolean(range || changed);
const trace = process.argv.includes("--trace")||group;
const { caseFile } = await import("../dist/api/theory/javaFeedback.js");
const browser = await chromium.launch({ channel: "chrome" });
const shots = process.env.PILOT_SHOTS;
if (shots) await mkdir(shots, { recursive: true });
const errors = [];
try {
  for (const width of trace ? [1366, 390, 820] : [1366, 390]) {
    memoryTheory.clear(); // Only this process's synthetic, in-memory test account.
    const mobile = width === 390;
    const p = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 900 },
      isMobile: mobile,
      hasTouch: mobile,
      colorScheme: mobile ? "dark" : "light",
      reducedMotion: mobile ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => errors.push(e.message));
    const label = (name) => p.getByLabel(name, { exact: true });
    const button = (name) => p.getByRole("button", { name, exact: true });
    const root = p.locator(".java-study-path");
    const check = async () => {
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      if (process.env.DSA_AXE_PATH) {
        if (!(await p.evaluate(() => !!window.axe)))
          await p.addScriptTag({ path: process.env.DSA_AXE_PATH });
        const violations = await p.evaluate(async () =>
          (await window.axe.run(".java-study-path")).violations.map((v) => [
            v.id,
            v.nodes.map((n) => [n.target, n.failureSummary]),
          ]),
        );
        assert.deepEqual(violations, []);
      }
    };
    await p.goto(base + "/#theory");
    await label("Username").fill("theory-test");
    await label("Password").fill(password);
    await p.locator(".auth-form button").click();
    await button("Open Java visual path").click();
    for (const [index, [ref, [path, id]]] of Object.entries(
      changed ? Object.fromEntries(changed) : range ? Object.fromEntries(Object.entries(studioRoutes).slice(...range)) : trace ? studioRoutes : pilotRoutes,
    ).entries()) {
      if (trace) {
        console.log("Checking", width, id);
        await p.goto(base + "/#theory/" + path.split("/transfer")[0]);
        await p.waitForFunction(
          (id) =>
            document.querySelector("select[aria-label=Concept]")?.value === id,
          id,
        );
        await button("Trace lab").click();
      } else {
        await label("Concept").selectOption(id);
        await p.waitForURL("**/#theory/java/" + id);
      }
      const diagram = trace ? ".trace-scene" : ".pilot-frame svg";
      const chapter = label("Chapter"),
        slider = label("Playback position");
      await chapter.waitFor();
      if (/^(hld|devops|frontend):/.test(id)) {
        const nodes=p.getByRole("group",{name:"Interactive diagram"}).getByRole("button",{name:/\S/});
        const history=p.locator(".trace-history");
        assert.equal(await nodes.count(),3,id);
        await nodes.nth(0).press("Enter");
        await chapter.selectOption("4");
        assert.equal((await history.innerText()).split(" → ").length,5,id);
        await nodes.nth(1).click();
        assert.equal(await nodes.nth(0).getAttribute("aria-pressed"),"false");
        assert.equal(await nodes.nth(1).getAttribute("aria-pressed"),"true");
        await check();
        if(inspectDiagrams && shots)
          await root.screenshot({path:shots+"/"+ref.split(".")[1].split("@")[0]+"-"+width+".png"});
        await nodes.nth(1).press("Space");
        assert.equal(await nodes.nth(1).getAttribute("aria-pressed"),"false");
        await chapter.selectOption("0");
        if(inspectDiagrams){
          assert.equal(memoryTheory.size,0);
          console.log(width,ref,"inspected");
          continue;
        }
      }
      assert.equal(memoryTheory.size, index);
      await label("Playback speed").selectOption("0.5");
      await slider.fill("8");
      await slider.press("ArrowLeft");
      assert.equal(await slider.inputValue(), "3");
      await button("+5 s · Forward 5 seconds").click();
      assert.equal(await slider.inputValue(), "8");
      await label("Playback speed").selectOption("2");
      await button("Fullscreen").click();
      await button("Exit fullscreen").click();
      await label("Subtitles").uncheck();
      assert.equal(await p.locator(".film-caption").count(), 0);
      await label("Subtitles").check();
      await p.evaluate(() => {
        if (window.observed) return;
        window.observed = [];
        const speak = speechSynthesis.speak.bind(speechSynthesis);
        speechSynthesis.speak = (u) => {
          u.addEventListener("start", () =>
            window.observed.push([
              u.voice.localService,
              u.text,
              document.querySelector(".film-caption").textContent,
              u.voice.name,
            ]),
          );
          speak(u);
        };
      });
      for (const language of ["en", "hinglish"]) {
        await chapter.selectOption("0");
        await label("Language").selectOption(language);
        assert.equal(
          await p.locator(".film-caption").getAttribute("lang"),
          language === "en" ? "en" : "hi-Latn",
        );
        const voice = p.getByRole("checkbox", {
          name: "Narration",
          exact: true,
        });
        if (await voice.isEnabled()) {
          await voice.check();
          const count = await p.evaluate(() => window.observed.length);
          await p.locator(".film-play").press("Enter");
          await p.waitForFunction((n) => window.observed.length > n, count);
          await button("Pause film").click();
          const [local, spoken, caption, name] = await p.evaluate(() =>
            window.observed.at(-1),
          );
          assert.equal(local, true);
          // The player spells technical acronyms aloud. Require exact speech at the active caption.
          assert.equal(spoken, caption.replace(/\b(SQL|DNS|TCP|TLS|HTTP|HTTPS|OS|JVM|GC|HTML)\b/g, word=>word.split("").join(" ")));
          if(trace){
            const {stories}=await import("../src/theory/studio/stories.ts");
            assert.equal(caption,stories[ref][0][language]);
          }
          console.log(width, ref, language, name);
          await voice.uncheck();
        } else console.log("Local voice unavailable", language);
      }
      await label("Language").selectOption("en");
      // Step every cue from the keyboard. SVG clipping is invisible to document overflow checks.
      await slider.focus();
      const total = await chapter.locator("option").count();
      for (let i = 0; i < total; i++) {
        for (
          let skip = 0;
          skip < 4 && Number(await chapter.inputValue()) < i;
          skip++
        )
          await slider.press("ArrowRight");
        assert.equal(await chapter.inputValue(), String(i));
        assert.equal(
          await p
            .locator(
              trace
                ? ".film-stage + .film-code code"
                : ".pilot-code [aria-current=step]",
            )
            .count(),
          1,
        );
        const escaped = await p
          .locator(diagram + " text")
          .evaluateAll((nodes) =>
            nodes
              .filter((node) => {
                const box = node.getBoundingClientRect(),
                  parent = node.ownerSVGElement.getBoundingClientRect();
                return (
                  box.x < parent.x - 1 ||
                  box.right > parent.right + 1 ||
                  box.y < parent.y - 1 ||
                  box.bottom > parent.bottom + 1
                );
              })
              .map((node) => node.textContent),
          );
        assert.deepEqual(escaped, []);
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      }
      const frame = trace ? 3 : [3, 3, 5, 5][index];
      await chapter.selectOption(String(frame));
      const before = await p.locator(diagram).innerHTML();
      const t = Number(await slider.inputValue());
      await p.locator(".film-play").press("Enter");
      await p.waitForFunction(
        (t) =>
          Number(
            document.querySelector(
              'input[type="range"][aria-label="Playback position"]',
            ).value,
          ) >
          t + 1.6,
        t,
      );
      await button("Pause film").press("Enter");
      assert.equal((await p.locator(diagram).innerHTML()) === before, mobile);
      await slider.fill(String(t + 6));
      await p.reload();
      await chapter.waitFor();
      assert.equal(Number(await slider.inputValue()), t + 6);
      assert.equal(await chapter.inputValue(), String(frame));
      await check();
      if (shots)
        await root.screenshot({
          path:
            shots +
            "/" +
            ref.split(".")[1].split("@")[0] +
            "-" +
            width +
            ".png",
        });
      const result = p.locator(trace ? ".trace-trial" : ".pilot-lab output");
      if (trace) {
        const destinations = await result.locator("aside a").evaluateAll(links=>links.map(link=>link.hash));
        const extra = /^(spring|lld|hld|devops|frontend):/.test(id) ? ["#career/projects","#career/interviews"] : [];
        assert.equal(destinations.length,4+extra.length);
        assert.match(destinations[0],/^#engineering\/[a-z]+$/);
        assert.deepEqual(destinations.slice(1),["#career/assessments","#knowledge/"+id,"#tutor",...extra]);
        await button("Trace my choices").click();
        const steps = result.locator("li");
        assert.ok((await steps.count()) >= 2);
        const old = await steps.allTextContents();
        const compare=/^(hld|devops|frontend):/.test(id);
        if(compare)await button("Pin this run").click();
        const example = result.locator("pre code");
        assert.equal(await example.count(), 1);
        const beforeChange = await example.innerText();
        await result
          .locator("fieldset")
          .first()
          .getByRole("button")
          .nth(1)
          .click();
        assert.equal(await steps.count(), 0);
        assert.notEqual(await example.innerText(), beforeChange);
        await button("Trace my choices").press("Enter");
        assert.notDeepEqual(await steps.allTextContents(), old);
        if(compare){
          const pinned=result.locator(".architecture-pin");
          assert.ok((await pinned.innerText()).includes(old.join(" → ")));
          await button("Clear comparison").click();
          assert.equal(await pinned.count(),0);
        }
      } else {
        await button("Quick Revision").click();
        await p.getByText("Recall aloud", { exact: false }).waitFor();
        await button("Interview Mode").click();
        await p.getByText("Explain it in English", { exact: true }).waitFor();
        await button("Explore & Experiment").click();

        if (index === 0) {
          await button("Redirect p").click();
          await button("Append via p").click();
          assert.match(await result.innerText(), /B \[ lime/);
        } else if (index === 1) {
          await label("Storage policy").selectOption("2");
          await p.getByText("Supplier changes Item quantity").click();
          assert.match(await result.innerText(), /Receipt · qty 2/);
          await label("Storage policy").selectOption("3");
          assert.match(await result.innerText(), /Receipt · qty 1/);
        } else if (index === 2) {
          await label("Publication").selectOption("1");
          assert.match(await result.innerText(), /Permitted/);
          await label("Publication").selectOption("2");
          assert.match(await result.innerText(), /Excluded/);
        } else {
          for (const step of [
            "A · read",
            "B · read",
            "A · write 1",
            "B · write 1",
          ])
            await button(step).click();
          assert.match(await result.innerText(), /count · 1/);
          await label("Critical section").selectOption("4");
          await button("A · move one").click();
          assert.match(await result.innerText(), /= 2/);
        }
      }
      await check();
      assert.equal(memoryTheory.size, index);
      const active = p.waitForResponse((r) =>
        r.url().endsWith("/transfer/initial"),
      );
      await button("Try unseen case").first().click();
      assert.deepEqual(Object.keys(await (await active).json()).sort(), [
        "prompt",
        "revision",
      ]);
      await p
        .locator(".pilot-lab textarea")
        .fill("Synthetic reasoning for recovery");
      await p.reload();
      if (!trace) await button("Try unseen case").click();
      assert.equal(
        await p.locator(".pilot-lab textarea").inputValue(),
        "Synthetic reasoning for recovery",
      );
      await check();
      // Derive positive and negative fixtures inside the test process. Never serve a key to the page.
      let pair;
      for (let a = 0; a < 3; a++)
        for (let b = 0; b < 3; b++) {
          const { review } = caseFile(
            ref,
            "initial",
            {
              pilot: {
                initial: {
                  at: new Date().toISOString(),
                  first: { prediction: a, mechanism: b },
                },
              },
            },
            Date.now(),
          );
          if (review.outcome === mobile && review.reason === mobile)
            pair = [a, b];
        }
      const fields = p.locator(".pilot-lab fieldset fieldset");
      for (const [i, n] of [...pair, 1].entries())
        await fields.nth(i).getByRole("radio").nth(n).check();
      const saves = [];
      p.on("request", (r) => {
        if (r.method() === "PUT" && r.url().endsWith("/api/theory/" + ref))
          saves.push(r.postData());
      });
      const submit = button("Save first response & compare");
      if (index === 0) {
        await p.route("**/api/theory/" + ref, (r) => r.abort(), { times: 1 });
        await submit.click();
        await p.getByText(/Save unconfirmed/).waitFor();
        assert.equal(memoryTheory.size, 0);
      }
      await submit.press("Enter");
      await button("Rebuild the mechanism").waitFor();
      if (trace && index === 0) {
        assert.equal(saves.length, 2);
        assert.equal(saves[0], saves[1]);
      }
      assert.equal(
        await p
          .locator(".pilot-lab strong")
          .getByText(/Matched/)
          .count(),
        mobile ? 2 : 0,
      );
      assert.equal(
        await p
          .locator(".pilot-lab strong")
          .getByText(/Revisit/)
          .count(),
        mobile ? 0 : 2,
      );
      await button("Fairly sure").click();
      await p.getByText(/Confidence after feedback ·/).waitFor();
      await p.reload();
      if (!trace) await button("Try unseen case").click();
      await p.getByText(/Confidence after feedback ·/).waitFor();
      assert.equal(memoryTheory.get(ref).pilot.initial.after, 1);
      await check();
      if (trace || index === 3) {
        // Simulate the passage of time in the disposable fixture, never in an owner account.
        const saved = memoryTheory.get(ref);
        saved.pilot.initial.at = new Date(
          Date.now() - 8 * 86400000,
        ).toISOString();
        await p.reload();
        if (!trace) await button("Try unseen case").press("Enter");
        await button("Open seven-day follow-up").press("Enter");
        await p.locator(".pilot-lab textarea").waitFor();
        assert.equal(await p.locator(".pilot-lab blockquote").count(), 0);
        assert.equal(await p.locator(".pilot-lab textarea").inputValue(), "");
        if (trace)
          await p
            .locator(".pilot-lab textarea")
            .fill("Separate retrieval draft");
        await p.reload();
        assert.ok(p.url().endsWith("/transfer/delayed"));
        await p.locator(".pilot-lab textarea").waitFor();
        if (trace) {
          assert.equal(
            await p.locator(".pilot-lab textarea").inputValue(),
            "Separate retrieval draft",
          );
          for (const i of [0, 1, 2])
            await fields.nth(i).getByRole("radio").first().check();
          await p.getByLabel(/I used help/).check();
          await submit.click();
          await button("First case").waitFor();
          assert.equal(
            memoryTheory.get(ref).pilot.delayed.first.assisted,
            true,
          );
          assert.deepEqual(
            memoryTheory.get(ref).pilot.initial,
            saved.pilot.initial,
          );
          await button("First case").click();
        }
        if (!trace) await button("Try unseen case").press("Enter");
      }
      if (trace) await button("Review first response").click();
      await button("Rebuild the mechanism").click();
      await result.waitFor();
      if (!trace) await p.locator(".pilot-bridge button").click();
      await chapter.waitFor();
      console.log(width, ref, "verified");
    }
    if(inspectDiagrams)assert.equal(memoryTheory.size,0);
    else if(group)assert.equal(memoryTheory.size,changed ? (diagramSample ? 5 : process.argv.includes("--computed39") ? 15 : 4) : range[1]-range[0]);
    else if (trace) {
      const { pairs } = await import("../src/theory/studio/pairs.ts");
      for (const [id, [question, , a, , b, hi]] of Object.entries(pairs)) {
        const section = id.startsWith("db:")
          ? "db"
          : id.startsWith("hibernate:")
            ? "hibernate"
            : "java";
        await p.goto(base + "/#theory/" + section + "/" + id + "/quick");
        const panel = p.locator(".comparison");
        await panel.getByText(question, { exact: true }).waitFor();
        await panel.getByText("Check my reasoning").press("Enter");
        await panel.getByText(a, { exact: true }).waitFor();
        await panel.locator("fieldset button").nth(1).press("Enter");
        await panel.getByText("Check my reasoning").click();
        await panel.getByText(b, { exact: true }).waitFor();
        await panel.getByText(hi, { exact: true }).waitFor();
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          id,
        );
      }
      assert.equal(memoryTheory.size, 235);
      await check();
      console.log(width, "68 pairs verified");
    }
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    inspectDiagrams ? "All diagram inspections passed" : trace ? "All trace workflows passed" : "All pilot workflows passed",
  );
} finally {
  await browser.close();
  server.close();
}
