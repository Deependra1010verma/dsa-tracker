import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { bays, parkingTrace, paymentOutcome, type Dispatch, type PaymentMethod } from "../src/theory/design/models.js";

const target = mkdtempSync(join(tmpdir(), "careeros-design-"));
const binary = (name: string) => process.env.JAVA_HOME ? join(process.env.JAVA_HOME, "bin", name) : name;
try {
  const source = fileURLToPath(new URL("./design-verification/DesignFixtures.java", import.meta.url));
  execFileSync(binary("javac"), ["--release", "21", "-encoding", "UTF-8", "-d", target, source], { timeout: 20000 });
  const output = execFileSync(binary("java"), ["-cp", target, "DesignFixtures"], { encoding: "utf8", timeout: 20000 });
  const seen = new Set<string>();
  for (const row of output.trim().split("\n")) {
    const [kind, ...cells] = row.split("|");
    const key = kind + cells.slice(0, kind === "pay" ? 4 : 3).join("|");
    assert.ok(!seen.has(key), "Duplicate case " + key);
    seen.add(key);
    if (kind === "pay") {
      const [dispatch, method, vouchers, approve, status, calls] = cells;
      assert.deepEqual(paymentOutcome(dispatch as Dispatch, method as PaymentMethod, vouchers === "true", approve === "true"),
        {status, calls: Number(calls)}, key);
    } else if (kind === "park") {
      const [smallest, hourly, index, status, occupants] = cells;
      const step = parkingTrace(smallest === "true" ? "smallest" : "first", hourly === "true" ? "hourly" : "flat")[Number(index)];
      assert.equal(step.result, status, key);
      assert.equal(bays.map((bay) => step.lot.tickets.find((ticket) => ticket.active && ticket.bay === bay.id)?.plate ?? "Free").join(","),
        occupants, key);
    } else {
      assert.equal(row, "checked|24|20|6|16");
    }
  }
  assert.equal(seen.size, 45);
  assert.ok(seen.has("checked24|20|6"));
  console.log("JDK 21 verified 24 fake-payment configurations, 20 parking trace states, 6 invalid-operation assertions and 16 coordinated capacity contests.");
} finally {
  rmSync(target, { recursive: true, force: true });
}
