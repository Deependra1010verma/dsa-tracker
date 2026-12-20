import {
  buildLayers,
  containerStep,
  newContainer,
  orderInContainer,
  reconcilePods,
  runPipeline,
  traceRelease,
  usageCost,
} from "./models";
import { deliveryInputs, deliveryModes } from "../../api/learning/deliveryModes";

type Step = [string, string, string];
export function deliveryTrace(topic: string, s: number, input: string) {
  const n = Number(input) || deliveryInputs[topic]?.[1] || 1;
  const name = deliveryModes[topic][s],
    steps: Step[] = [];
  function add(...row: Step) {
    steps.push(row);
  }
  function done(assumption: string, question: string, choices: string[], answer: number) {
    const expected = choices[answer];
    return {
      steps,
      summary: expected + " · " + steps.at(-1)![1],
      assumption,
      question,
      choices,
      expected,
    };
  }
  add(
    "Predict the outcome",
    name,
    "Change one condition at a time. Compare the result with a healthy run.",
  );
  switch (topic) {
    case "devops:ci": {
      const run = runPipeline(
        (["none", "build", "unit", "integration", "none", "deployment"] as const)[s],
        false,
        s !== 4,
      );
      for (const stage of run.steps)
        add(
          stage.name,
          stage.state,
          stage.state === "failed"
            ? "Block dependent stages. Keep logs for this revision."
            : stage.state === "skipped"
              ? "Upstream requirements are unmet."
              : stage.state === "awaiting"
                ? "Wait for explicit environment approval."
                : "Record the revision and forward the same artifact when available.",
        );
      return done(
        "One sequential pipeline with a manual gate.",
        "Which boundary prevents release?",
        ["Promoted", "Before packaging", "Approval pending", "Deployment failed"],
        run.decision === "running" ? 0 : !run.image ? 1 : run.decision === "approval" ? 2 : 3,
      );
    }
    case "devops:image-security": {
      const rows = buildLayers((["none", "base", "dependencies", "source", "runtime"] as const)[s]);
      for (const row of rows)
        add(
          row.name,
          row.rebuilt ? "Rebuild" : "Reuse",
          row.rebuilt
            ? "The first changed input invalidates dependent steps."
            : "The input and its ancestors match the cached build.",
        );
      const counts = [0, 2, 3, 4];
      return done(
        "Linear image build. Runtime values stay outside the context.",
        "How many layers rebuild?",
        counts.map((x) => x + " rebuilt"),
        counts.indexOf(rows.filter((x) => x.rebuilt).length),
      );
    }
    case "devops:containers": {
      const mounted = s < 2,
        connected = s % 2 === 0;
      const stored = containerStep(newContainer, "write", mounted);
      const after = containerStep(stored, "replace", mounted);
      add(
        "Database writes a marker",
        mounted ? "Named volume" : "Writable layer",
        "The marker is seeded inside the database container.",
      );
      add(
        "API connects",
        connected ? "db:5432 reachable" : "localhost refused",
        "Only db resolves to the other service in this bridge network.",
      );
      add(
        "Database container replaced",
        orderInContainer(after, mounted) ?? "No marker",
        "Replacement discards the writable layer. A reattached named volume survives.",
      );
      return done(
        "One Compose network with an independently seeded database.",
        "Can the API read the marker after replacement?",
        ["Readable", "Stored but unreachable", "Marker lost"],
        !mounted ? 2 : connected ? 0 : 1,
      );
    }
    case "devops:orchestration": {
      const need = [250, 700, 500][s],
        slots = 2 * Math.floor(500 / need),
        placed = Math.min(n, slots);
      add("Deployment sets desired state", n + " Pods", "A ReplicaSet creates the desired Pods.");
      add(
        "Check each node",
        Math.floor(500 / need) + " fit per node",
        "Two nodes each have 500m unreserved CPU. A Pod cannot span nodes.",
      );
      add(
        "Reconcile",
        placed + " running · " + (n - placed) + " pending",
        "Assume immediate successful startup for scheduled Pods. Pending Pods cannot serve.",
      );
      return done(
        "CPU requests only, ignoring memory and affinity.",
        "What fraction can start?",
        ["All", "Some", "None"],
        placed === n ? 0 : placed ? 1 : 2,
      );
    }
    case "devops:probes": {
      const frames = reconcilePods(n, (["readiness", "liveness", "deleted", "startup"] as const)[s]);
      for (const f of frames)
        add(
          f.title,
          f.pods.filter((p) => p.state === "Ready").length + " ready of " + n,
          f.pods
            .map((p) => "Pod " + p.id + " · " + p.state + " · " + p.restarts + " restarts")
            .join(", ") || "No eligible endpoint.",
        );
      return done(
        "One affected Pod. Thresholds have elapsed. Ordinary ready-endpoint routing.",
        "What happens to the original instance?",
        ["Readiness recovers", "Container restarts", "Pod replaced"],
        Math.min(s, 2),
      );
    }
    case "devops:compute": {
      const cpu = [30, 60, 90, 150][s],
        desired = Math.ceil((n * cpu) / 60),
        actual = Math.min(9, desired);
      add("Measure", n + " replicas at " + cpu + "%", "Utilization is relative to CPU requests.");
      add("Calculate", desired + " desired", "Round up current replicas × utilization ÷ 60%.");
      add(
        "Apply maximum",
        actual + " replicas",
        "Configured maximum is nine. Check pending Pods and database capacity.",
      );
      return done(
        "One ideal HPA interval with complete metrics. No stabilization or rate limits.",
        "Which direction after the cap?",
        ["Scale down", "Hold", "Scale up"],
        actual === n ? 1 : actual < n ? 0 : 2,
      );
    }
    case "devops:release": {
      const r = traceRelease(
        "canary",
        s === 0 ? "none" : s === 4 ? "probe" : "errors",
        s === 2 ? "overall" : "candidate",
        s === 3 ? "incompatible" : "compatible",
      );
      add(
        "Check readiness",
        s === 4 ? "No traffic" : "Ready",
        "Hold traffic until a candidate is eligible.",
      );
      add(
        "Apply error gate",
        r.samples
          .map(
            (x) =>
              x.weight +
              "% traffic → " +
              x.overallBp / 100 +
              "% overall, " +
              x.newBp / 100 +
              "% candidate",
          )
          .join(" · ") || "No sample",
        "The chosen signal stops promotion at 5% errors.",
      );
      add(
        "Recovery decision",
        r.phase === "complete"
          ? "100% promoted"
          : r.canRollback
            ? "0% candidate"
            : "Pause and repair forward",
        "A previous reader must understand already committed rows.",
      );
      return done(
        "Stable errors 1%. Candidate faults 30%. No statistical uncertainty.",
        "What happens to the candidate?",
        ["Promote", "Stop before traffic", "Stop at 5%", "Stop at 25%", "Rollback unsafe"],
        s === 0 ? 0 : s === 4 ? 1 : s === 3 ? 4 : s === 2 ? 3 : 2,
      );
    }
    case "devops:networking": {
      const hops = [
        "DNS → edge route",
        "Balancer → private target",
        "Service → ready Pod",
        "App → managed database",
      ];
      hops.forEach((x, i) =>
        add(
          x,
          s && i + 1 > s ? "Not reached" : i + 1 === s ? "Blocked" : "Passed",
          [
            "Resolve the name and check the route.",
            "Verify source group and listener port.",
            "A matching selector still needs readiness.",
            "Allow the application identity and private database port.",
          ][i],
        ),
      );
      return done(
        "One synthetic request. No real VPC.",
        "Where does progress stop?",
        ["Success", "Edge route", "Target policy", "Readiness", "Database path"],
        s,
      );
    }
    default: {
      const count = Math.ceil((n * 100) / 200) + (s === 1 ? 1 : 0),
        gb = s === 2 ? 1200 : 600;
      const total = usageCost(count * 720, gb, 4, 2);
      add("Size serving capacity", count + " nodes", "200 requests/s per node plus the selected spare.");
      add("Compute", count * 720 * 4 + " credits", "720 hours at 4 credits per instance-hour.");
      add("Include transfer", total + " credits", gb + " GB outbound at 2 credits per GB.");
      return done(
        "Illustrative credits. Excludes storage, NAT and tax.",
        "Is the 12,000-credit ceiling exceeded?",
        ["Within budget", "Over budget"],
        Number(total > 12000),
      );
    }
  }
}
