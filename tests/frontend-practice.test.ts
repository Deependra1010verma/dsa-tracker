import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { journey } from "../src/api/learning/catalog";
import { inventory } from "../src/api/learning/practiceCatalog";
import { uiTasks } from "../src/api/learning/uiTasks";
import { sqlCard } from "../src/api/theory/sqlFeedback";
import { validHub, changeHub } from "../src/api/learning/hubStore";
import { positionFor } from "../src/api/learning/position";
import { encodeSimulation } from "../src/api/learning/simulation";
test("Frontend comparisons stay behind the matching saved variant", () => {
  assert.equal(uiTasks.length, 14);
  for (const t of uiTasks)
    for (const mode of ["write", "debug"]) {
      const id = t.id + "/" + mode;
      assert.equal(inventory.get(id)?.engine, "frontend");
      assert.ok(positionFor({ hash: inventory.get(id)!.route.replace("/reference", "") }));
      assert.equal(sqlCard(id, null)?.reference, undefined);
      const row = changeHub(null, {
        action: "sql",
        id,
        answer: "Test a changed contract",
        operation: randomUUID(),
      })!;
      assert.ok(row && validHub(row));
      assert.ok(sqlCard(id, row)?.reference);
      assert.equal(
        sqlCard(t.id + (mode === "write" ? "/debug" : "/write"), row)?.reference,
        undefined,
      );
    }
});
test("All frontend models restore bounded choices", () => {
  for (const [id] of journey.topics)
    if (id.startsWith("frontend:")) {
      const hash = "#learn/topic/" + id + "/simulate",
        count = ["frontend:forms", "frontend:api-recovery"].includes(id) ? 8 : 4;
      for (let i = 0; i < count; i++) {
        const chapter = encodeSimulation("", i, 2, 1);
        assert.equal(positionFor({ hash, chapter })?.chapter, chapter, id);
      }
      assert.equal(positionFor({ hash, chapter: encodeSimulation("", count, 0) }), undefined);
    }
});
