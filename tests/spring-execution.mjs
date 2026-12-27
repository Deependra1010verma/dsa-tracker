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
      "^(web|bug)-(service|transactions|propagation|repositories|pagination|integration-tests|idempotency|spring-interview|proxy|version|audit|products|library|reserve|subscription|receipt-batch|receipt-correction)$",
    BOOT_GATES: "1",
  },
  incidents: { H_ONLY: "^bug-(fanout|detached|recursion|unique)$" },
  access: {
    H_ONLY:
      "^(web|bug)-(security-boundary|security-filters|security-testing|identity|jwt|csrf|cors|desk|preflight|owner|handoff|delegation|revocation)$",
  },
  services: {
    H_ONLY: "^(web|bug)-(cache|events|redis|kafka|poison|invalidate|catalogue|redelivery|refund)$",
  },
  contention: {
    H_ONLY: "^(web|bug)-(edits|allocation|payment|resilience|breaker|recovery|client)$",
  },
  checkoutBrowser: { H_UI: "1", CHECKOUT_TEST: "1" },
  checkoutRestore: { H_RECOVERY: "1", CHECKOUT_TEST: "1" },
  checkout: { H_ONLY: "^web-(checkout|backorder|return-stock)$" },
  operations: {
    H_ONLY: "^(web|bug)-(actuator|health|metrics|latency|async|queue|pool|deployment|drain|saga)$",
  },
  incidentReview: { H_UI: "1", BOOT_OPS_UI: "1" },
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
        CHECKOUT_TEST: "",
        ...groups[name],
      },
    },
  );
  assert.equal(run.status, 0, name);
}
