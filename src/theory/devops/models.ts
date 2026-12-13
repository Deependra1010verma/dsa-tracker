export const pipelineStages = [
  ["commit", "Commit and pull request"], ["build", "Compile"], ["unit", "Unit test"],
  ["integration", "Integration test"], ["gate", "Quality review"], ["artifact", "Package artifact"],
  ["image", "Build image"], ["approval", "Release gate"], ["deployment", "Deploy"],
] as const;
export type PipelineStage = (typeof pipelineStages)[number][0];
export type PipelineFailure = "none" | "build" | "unit" | "integration" | "gate" | "deployment";
export type StageState = "passed" | "failed" | "awaiting" | "skipped";
export function runPipeline(failure: PipelineFailure, automatic: boolean, approved: boolean) {
  let stopped = false;
  const steps = pipelineStages.map(([id, name]): { id: PipelineStage; name: string; state: StageState } => {
    if (stopped) return { id, name, state: "skipped" };
    if (id === failure) {
      stopped = true;
      return { id, name, state: "failed" };
    }
    if (id === "approval" && !automatic && !approved) {
      stopped = true;
      return { id, name, state: "awaiting" };
    }
    return { id, name, state: "passed" };
  });
  const decision = steps.some(({state}) => state === "failed") && failure !== "none" ? failure
    : steps.some(({state}) => state === "awaiting") ? "approval" : "running";
  return {
    steps,
    image: steps.some(({ id, state }) => id === "image" && state === "passed"),
    decision,
  } as const;
}

export const imageLayers = ["Base image", "Dependency inputs", "Application sources", "Build output"] as const;
export type LayerChange = "none" | "base" | "dependencies" | "source" | "runtime";
export function buildLayers(change: LayerChange) {
  const dirty = { none: 4, base: 0, dependencies: 1, source: 2, runtime: 4 }[change];
  return imageLayers.map((name, index) => ({ name, rebuilt: index >= dirty }));
}
type ContainerState = { writable: string | null; volume: string | null };
export type ContainerAction = "write" | "stop-start" | "replace";
export const newContainer: ContainerState = { writable: null, volume: null };
export function containerStep(state: ContainerState, action: ContainerAction, mounted: boolean) {
  if (action === "write") return mounted ? { ...state, volume: "order-17" } : { ...state, writable: "order-17" };
  if (action === "stop-start") return state;
  return { ...state, writable: null };
}
export function orderInContainer(state: ContainerState, mounted: boolean) {
  return mounted ? state.volume : state.writable;
}

export type PodScenario = "readiness" | "liveness" | "deleted" | "startup" | "rolling";
type Pod = { id: number; rev: 1 | 2; state: "Ready" | "Unready" | "Starting" | "Restarting"; restarts: number };
type PodFrame = { title: string; pods: Pod[] };
export function reconcilePods(desired: number, scenario: PodScenario): PodFrame[] {
  const initial: Pod[] = Array.from({length:desired}, (_, index) => ({ id:index+1, rev:1, state:"Ready", restarts:0 }));
  const [target, ...others] = initial;
  const frames: PodFrame[] = [{ title: "Deployment is stable", pods: initial }];
  if (!target) return frames;
  if (scenario === "readiness" || scenario === "liveness") {
    const broken: Pod = scenario === "readiness" ? { ...target, state:"Unready" } : { ...target, state:"Restarting", restarts:1 };
    frames.push({ title: scenario === "readiness" ? "Readiness fails, endpoint withdrawn" : "Liveness threshold met, container restarts", pods:[broken,...others] },
      { title: "Container is ready again", pods:[{...broken,state:"Ready"},...others] });
  } else if (scenario === "deleted" || scenario === "startup") {
    const replacement: Pod = { id:desired+1, rev:1, state:"Starting", restarts:0 };
    frames.push({ title:"Old Pod gone, reconciliation pending", pods:others },
      { title: scenario === "startup" ? "New Pod waits for startup gate" : "New Pod is starting", pods:[...others,replacement] },
      { title:"Replacement becomes eligible", pods:[...others,{...replacement,state:"Ready"}] });
  } else {
    const newPods: Pod[] = [];
    for (const oldPod of initial) {
      const pending: Pod = { id:desired+oldPod.id, rev:2, state:"Starting", restarts:0 };
      frames.push({ title:"Add one surge Pod", pods:[...newPods,...initial.slice(oldPod.id-1),pending] });
      newPods.push({...pending,state:"Ready"});
      frames.push({ title:"New Pod ready, retire one old Pod", pods:[...newPods,...initial.slice(oldPod.id)] });
    }
  }
  return frames;
}

export const rolloutStrategies = ["rolling", "blue-green", "canary"] as const;
export type RolloutStrategy = (typeof rolloutStrategies)[number];
export type ReleaseFault = "none" | "probe" | "errors";
export type ReleaseGuard = "overall" | "candidate";
export type Schema = "compatible" | "incompatible";
export function traceRelease(strategy: RolloutStrategy, fault: ReleaseFault, guard: ReleaseGuard, schema: Schema) {
  const plan = { rolling:[25,50,100], "blue-green":[100], canary:[5,25,100] }[strategy];
  const samples: { weight: number; overallBp: number; newBp: number }[] = [];
  let phase: "complete" | "probe-blocked" | "error-gate" = "complete";
  const newBp = fault === "errors" ? 3000 : 100;
  let weight = 0;
  if (fault === "probe") phase = "probe-blocked";
  else {
    for (const target of plan) {
      weight = target;
      const overallBp = ((100-target)*100 + target*newBp) / 100;
      samples.push({weight,overallBp,newBp});
      if ((guard === "overall" ? overallBp : newBp) >= 500) {
        phase = "error-gate";
        break;
      }
    }
  }
  return { samples, phase, weight, canRollback: schema === "compatible", rollbackWeight: schema === "compatible" ? 0 : weight };
}

export function usageCost(instanceHours: number, egressGb: number, hourlyCredits: number, egressCredits: number) {
  return instanceHours * hourlyCredits + egressGb * egressCredits;
}
