// Each group gets a separate synthetic database to stay below the shared notebook quota.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const args = process.argv.slice(2);
const groups = {
  fundamentals: {
    H_ONLY:
      "^(web|bug)-(boot|di|beans|autoconfig|configuration|profiles|mvc|validation|errors|testing|fallback|budget|ports)$",
  },
  database: {
    H_ONLY:
      "^(web|bug)-(service|transactions|propagation|repositories|pagination|integration-tests|idempotency|spring-interview|proxy|version|audit|products|library|reserve|subscription)$",
    BOOT_GATES: "1",
  },
  incidents: { H_ONLY: "^bug-(fanout|detached|recursion|unique)$" },
  browser: { H_UI: "1" },
  restore: { H_RECOVERY: "1" },
  replay: { BOOT_REPLAY: "1" },
};
if (!args.length) {
  const { bootPilots } = await import("../dist/api/boot/catalog.js");
  for (const [id] of bootPilots)
    assert.equal(
      Object.values(groups).filter((g) => g.H_ONLY && new RegExp(g.H_ONLY).test(id)).length,
      1,
      id,
    );
}
for (const name of args.length ? args : Object.keys(groups)) {
  assert.ok(Object.hasOwn(groups, name));
  const run = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("./hibernate-browser.mjs", import.meta.url))],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        BOOT_TEST: "1",
        H_ONLY: "",
        BOOT_GATES: "",
        H_UI: "",
        H_RECOVERY: "",
        BOOT_REPLAY: "",
        ...groups[name],
      },
    },
  );
  assert.equal(run.status, 0, name);
}
