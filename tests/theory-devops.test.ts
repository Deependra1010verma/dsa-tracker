import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildLayers, containerStep, newContainer, orderInContainer, reconcilePods, rolloutStrategies, runPipeline,
  traceRelease, usageCost, type LayerChange, type PipelineFailure, type PodScenario,
} from "../src/theory/devops/models";
import { devopsConcepts } from "../src/theory/devops/content";
import catalog from "../src/theory/curriculum-index.json";
import { conceptRoute, learningPaths } from "../src/theory/curriculumRoutes";

test("published curriculum has 239 distinct concepts, 29 Watch and Explore pairs and five reachable paths", () => {
  const entries = catalog.flatMap((subject) => subject.concepts);
  const ids = new Set(entries.map(({id}) => id));
  const routes = new Set(entries.map(({id}) => conceptRoute(id)));
  assert.equal(catalog.length,11);
  assert.equal(ids.size,239);
  assert.equal(routes.size,239);
  assert.equal(entries.filter((entry) => entry.interactive).length,29);
  assert.deepEqual(devopsConcepts.flatMap(({lab}) => lab ?? []),["pipeline","container","kubernetes","release"]);
  assert.equal(learningPaths.length,5);
  for (const path of learningPaths) assert.equal(path.lessons.filter((id) => ids.has(id)).length,path.lessons.length);
});

test("pipeline stops at the first failure or unresolved approval in all 24 configurations", () => {
  const order = ["commit","build","unit","integration","gate","artifact","image","approval","deployment"];
  for (const failure of ["none","build","unit","integration","gate","deployment"] as PipelineFailure[]) {
    for (const auto of [false,true]) for (const approved of [false,true]) {
      const record = runPipeline(failure,auto,approved);
      const failureIndex = failure === "none" ? 9 : order.indexOf(failure);
      const approvalIndex = !auto && !approved ? 7 : 9;
      const stop = Math.min(failureIndex,approvalIndex);
      assert.deepEqual(record.steps.map((step) => step.id),order);
      assert.deepEqual(record.steps.map((step) => step.state),
        order.map((_,i) => i<stop ? "passed" : i>stop ? "skipped" : i===approvalIndex ? "awaiting" : "failed"));
      assert.equal(record.image,stop>6);
      assert.equal(record.decision,order[stop] ?? "running");
    }
  }
});

test("five image cache boundaries and four container storage outcomes are distinct", () => {
  const masks: Record<LayerChange,number> = { none:0,base:15,dependencies:14,source:12,runtime:0 };
  for (const [change,mask] of Object.entries(masks)) {
    assert.equal(buildLayers(change as LayerChange).reduce((bits,layer,i) => bits | (Number(layer.rebuilt)<<i),0),mask);
  }
  for (const mount of [false,true]) {
    const initial = containerStep(newContainer,"write",mount);
    assert.equal(orderInContainer(containerStep(initial,"stop-start",mount),mount),"order-17");
    assert.equal(orderInContainer(containerStep(initial,"replace",mount),mount),mount ? "order-17" : null);
    assert.equal(newContainer.volume,null);
    assert.equal(newContainer.writable,null);
  }
});

test("30 reconciliation traces distinguish endpoints, Pod identity and container restarts", () => {
  for (let desired=0; desired<=5; desired++) for (const scenario of ["readiness","liveness","deleted","startup","rolling"] as PodScenario[]) {
    const frames = reconcilePods(desired,scenario);
    assert.equal(frames[0].pods.length,desired);
    const last = frames.at(-1)!;
    assert.ok(last.pods.every((pod) => pod.state === "Ready"));
    assert.equal(last.pods.length,desired);
    if (!desired) { assert.equal(frames.length,1); continue; }
    if (scenario === "readiness" || scenario === "liveness") {
      assert.equal(frames[1].pods.filter((pod) => pod.state !== "Ready").length,1);
      assert.equal(last.pods[0].id,1);
      assert.equal(last.pods[0].restarts,scenario === "readiness" ? 0 : 1);
    } else if (scenario === "rolling") {
      assert.ok(frames.every((frame) => frame.pods.length <= desired+1 &&
        frame.pods.filter((pod) => pod.state === "Ready").length === desired));
      assert.equal(new Set(last.pods.map((pod) => pod.id)).size,desired);
      assert.ok(last.pods.every((pod) => pod.rev === 2));
    } else {
      assert.equal(frames[1].pods.length,desired-1);
      assert.equal(frames[2].pods.filter((pod) => pod.state === "Starting").length,1);
      assert.ok(last.pods.some((pod) => pod.id === desired+1 && pod.restarts === 0));
      assert.ok(last.pods.every((pod) => pod.id !== 1));
    }
  }
});

test("36 rollout configurations preserve cohort arithmetic, gate state and rollback boundaries", () => {
  for (const strategy of rolloutStrategies) for (const fault of ["none","errors","probe"] as const)
    for (const guard of ["overall","candidate"] as const) for (const schema of ["compatible","incompatible"] as const) {
      const trace = traceRelease(strategy,fault,guard,schema);
      const exposure = fault === "probe" ? [] : fault === "none"
        ? {canary:[5,25,100],rolling:[25,50,100],"blue-green":[100]}[strategy]
        : {canary:guard === "candidate" ? [5] : [5,25],rolling:[25],"blue-green":[100]}[strategy];
      assert.deepEqual(trace.samples.map(({weight}) => weight),exposure);
      assert.equal(trace.weight,exposure.at(-1) ?? 0);
      assert.equal(trace.phase,fault === "probe" ? "probe-blocked" : fault === "errors" ? "error-gate" : "complete");
      assert.equal(trace.canRollback,schema === "compatible");
      assert.equal(trace.rollbackWeight, schema === "compatible" ? 0 : trace.weight);
      for (const sample of trace.samples) {
        const cohortSize = sample.weight*100;
        const totalErrors = (10000-cohortSize)/100 + cohortSize*(fault === "errors" ? 30 : 1)/100;
        assert.equal(sample.overallBp,totalErrors);
      }
    }
});

test("resource estimate uses synthetic unit rates and supports zero usage", () => {
  assert.equal(usageCost(48,18,3,2),180);
  assert.equal(usageCost(0,18,3,2),36);
  assert.equal(usageCost(0,0,3,2),0);
  assert.equal(usageCost(120,25.5,.5,2),111);
});
