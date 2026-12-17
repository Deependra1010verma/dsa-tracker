// Extend the retained harness with current read shapes, larger growth fixtures,
// functional search timings and response encoding measurements.
import { readFile, unlink, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

let code = await readFile(new URL("../batch-48a/benchmark.mjs", import.meta.url), "utf8");
function replace(target, value) {
  if (!code.includes(target)) throw new Error("Retained benchmark changed at " + target);
  code = code.replace(target, value);
}
replace('  "general-notes", "discovery",', `  "problems?brief=1&set=set1&view=list",
  "activity?limit=5000&set=set1&view=study", "activity?limit=5000&set=set1&view=history",
  "dsa-evidence/pattern?name=Binary%20search", "study-calendar?set=set1",
  "general-notes", "discovery",`);
replace('const diagnostic = process.argv.includes("--diagnostic");', `const diagnostic = process.argv.includes("--diagnostic");
  const apiOnly = process.argv.includes("--api-only");`);
replace('uri + (diagnostic ? "?monitorCommands=true" : "")', 'uri + "?monitorCommands=true"');
replace('artifacts.profiles = diagnostic ? []', 'artifacts.profiles = diagnostic || apiOnly ? []');
replace('if (!diagnostic && (!filter', 'if (!diagnostic && !apiOnly && (!filter');
replace('for (let cycle = 0; cycle <= 12; cycle++)', 'for (let cycle = 0; cycle < 30; cycle++)');
replace('  await page.getByLabel("Search problems").fill("Koko Eating Bananas");', `
  await journey("search-functional", () => page.getByLabel("Search problems").fill("Koko Eating Bananas"),
    () => page.locator(".library-table tbody tr[data-pid]").filter({hasText:"Koko Eating Bananas"}).first().waitFor());
  await journey("search-filter-functional", async () => {
    const difficulty = page.getByRole("combobox", { name: "Difficulty", exact: true });
    await difficulty.selectOption("Easy");
    await page.getByText("No matching problems.", { exact: false }).waitFor();
    await difficulty.selectOption("Medium");
  }, () => page.locator(".library-table tbody tr[data-pid]").filter({hasText:"Koko Eating Bananas"}).first().waitFor());
`);
if (process.argv.includes("--focused")) {
  replace('  await journey("today-to-dsa", () => button("DSA").click(), () => page.getByLabel("Search problems").waitFor());', `
  await journey("first-problem-rows", () => button("DSA").click(), async () => {
    const group = page.locator(".topic-header-content").first();
    await group.waitFor();
    if (await group.getAttribute("aria-expanded") === "false") await group.click();
    await ready(".library-table tbody tr[data-pid]");
  });`);
  // The same focused journeys and 30 memory cycles run on both builds.
  replace('  await journey("theory-first"', `
  await journey("sort-functional", async () => {
    await button("Back to list").click();
    await page.getByLabel("Search problems").fill("");
    await page.getByTitle("Sort solving order").selectOption("title");
  }, () => ready(".library-table tbody tr[data-pid]"));
  await journey("topic-switch", async () => {
    await page.getByTitle("Sort solving order").selectOption("optimal");
    await page.getByRole("combobox", {name:"Difficulty", exact:true}).selectOption("all");
    if (profile.width < 1181) await button("Open menu").click();
    const topics = page.locator(".context-topics");
    await topics.locator("summary").click();
    const topic = topics.locator("button").first();
    const name = await topic.locator("span").first().textContent();
    await topic.click();
    if (profile.width < 1181 && await button("Close menu").isVisible()) await button("Close menu").click();
    await page.locator(".section-note").filter({ hasText: name }).waitFor();
  }, () => ready(".library-table tbody tr[data-pid]"));
  return { context, page, cdp };
  await journey("theory-first"`);
  replace('    // Fixed-size synthetic history.', `
    await writeFile(output, JSON.stringify(artifacts, null, 2) + "\\n");
    await mongo.close();
    return;
    // Fixed-size synthetic history.`);
}
replace('  await journey("return-to-theory"', `  await journey("warm-dsa-rows", () => goto("#dsa/problems"),
    () => ready(".library-table tbody tr[data-pid]"));
  await journey("return-to-theory"`);
replace('    const now = Date.now();\n    for (let batch = 0; batch < 12; batch++) {', `
    const now = Math.floor(Date.now() / 3600000) * 3600000;
    for (let batch = 0; batch < 36; batch++) {`);
replace('    }\n    await db.collection("generalnotes").insertMany', `
      if (batch === 1 || batch === 11 || batch === 35) {
        const count = (batch + 1) * 1000;
        artifacts.api["events" + count] = await apiPass(mongo, username, password,
          paths.filter(path => /^activity|^career|^dsa-evidence|^study-calendar|^tutor|^knowledge/.test(path)));
        await writeFile(output, JSON.stringify(artifacts, null, 2) + "\\n");
      }
    }
    await db.collection("generalnotes").insertMany`);
replace('    await mongo.close();\n    await writeFile', `
    if (process.argv.includes("--index-trial")) {
      const activity = db.collection("activities");
      assert.equal(db.databaseName, name);
      const baselineFilter = { topic: { $in: topicIds } };
      const sort = { occurredAt: -1, _id: -1 };
      const existing = await activity.indexes();
      const temporary = [];
      async function provision(key, name) {
        const found = existing.find(index => JSON.stringify(index.key) === JSON.stringify(key));
        if (found) return found.name;
        const created = await activity.createIndex(key, { name });
        temporary.push(created);
        return created;
      }
      const trial = await provision(sort, "batch48d_trial_order");
      const byProblem = await provision({ problem: 1, occurredAt: -1 }, "batch48d_trial_latest");
      const latest = [{ $sort: { problem: 1, occurredAt: -1 } },
        { $group: { _id: "$problem", at: { $first: "$occurredAt" } } }];
      const page = (filter, limit) => activity.find(filter).sort(sort).limit(limit);
      try {
        const run = async (filter, limit) => ({
          automatic: plan(await page(filter, limit).explain("executionStats")),
          trial: plan(await page(filter, limit).hint(trial).explain("executionStats")),
          prior: plan(await page(filter, limit).hint("topic_1").explain("executionStats")),
        });
        artifacts.indexTrial = {
          count: await activity.countDocuments(),
          latestByProblem: {
            automatic: plan(await activity.aggregate(latest).explain("executionStats")),
            hinted: plan(await activity.aggregate(latest, { hint: byProblem }).explain("executionStats")),
            bytes: (await db.command({ collStats: "activities", scale: 1 })).indexSizes[byProblem],
          },
          sized: (await db.command({ collStats: "activities", scale: 1 })).indexSizes[trial],
          allTopics: await run(baselineFilter, 5001),
          oneTopic: await run({ topic: topicIds[0] }, 101),
          recent: await run({ ...baselineFilter, occurredAt: { $gte: new Date(now - 15 * 86400000) } }, 5001),
        };
      } finally {
        for (const name of temporary) await activity.dropIndex(name);
      }
    }
    await mongo.close();
    await writeFile`);
replace('    for (const col of await db.listCollections', `
    artifacts.queryPlans.orderedActivityMaxByProblem = plan(await db.collection("activities")
      .aggregate([{ $sort: { problem: 1, occurredAt: -1 } },
        { $group: { _id: "$problem", at: { $first: "$occurredAt" } } }]).explain("executionStats"));
    for (const col of await db.listCollections`);
replace('    artifacts.api.growth = await apiPass(mongo, username, password, ["backup"].concat(paths.filter(path => path !== "backup")));',
  '    artifacts.api.growth = await apiPass(mongo, username, password, ["backup"]);');
replace('      ["activityPage",', `      ["studyActivityWindow", "activities", { topic: { $in: topicIds }, occurredAt: { $gte: new Date(now - 15 * 86400000) } }, { occurredAt: -1, _id: -1 }],
      ["activityPage",`);
replace('bytes: body.byteLength });', 'bytes: body.byteLength, encodedBytes: Number(response.headers.get("content-length")) || body.byteLength, encoding: response.headers.get("content-encoding") ?? "identity" });');
replace('encodedBytes: row.encodedBodySize,', 'encodedBytes: row.encodedBodySize, decodedBytes: row.decodedBodySize,');
const script = new URL("./run-" + randomUUID() + ".mjs", import.meta.url);
await writeFile(script, code);
try {
  const child = spawn(process.execPath, [fileURLToPath(script), ...process.argv.slice(2)], { stdio: "inherit" });
  const [status] = await once(child, "exit");
  process.exitCode = status ?? 1;
} finally {
  await unlink(script);
}
