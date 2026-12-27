import { frontendRecoverySkills, designRecoverySkills, persistenceRecoverySkills, springRecoverySkills, systemsRecoverySkills } from "./recoverySkills.js";
import { runtimeCaseSkills } from "./runtimeCaseSkills.js";
import { advancedCaseSkills, advancedInitial } from "./advancedCaseSkills.js";

const foundationSkills: Readonly<Record<string,string>> = {
  "flow.block@1":"block-scope",
  "flow.calls@1":"method-invocation",
  "java.alias@1":"argument-aliasing",
  "flow.unbox@1":"nullable-unboxing",
  "flow.text@1":"string-value",
  "flow.publishText@1":"builder-snapshot",
  "flow.instances@1":"instance-state",
  "flow.creation@1":"construction-invariant",
  "flow.balance@1":"encapsulation",
};

export const stages = ["initial", "repair", "delayed", "reassessment", "retention"] as const;
export type Stage = (typeof stages)[number];

// Legacy prompts and answers stay readable. These stages assessed a different skill.
const adjacentRepair = new Set([
  "flow.devopsIam@1",
  "flow.hldApis@1",
  "flow.hldBalancing@1",
  "flow.lldRequirements@1",
  "flow.lldObserver@1",
  "flow.copies@1",
  "flow.calls@1",
  "flow.text@1",
  "flow.bounds@1",
  "flow.optional@1",
  "flow.collect@1",
  "flow.causes@1",
  "flow.future@1",
  "java.stores@1",
  "java.filecommit@1",
  "flow.states@1",
  "flow.metrics@1",
  "flow.facts@1",
  "flow.chunks@1",
  "flow.anti@1",
  "flow.reporting@1",
  "flow.cycle@1",
  "flow.seek@1",
  "flow.repair@1",
  "flow.negative@1",
  "flow.session@1",
  "flow.boundaryTrace@1",
  "flow.generated@1",
  "flow.defense@1",
  "flow.springRepositories@1",
  "flow.springMetrics@1",
  "flow.springDeployment@1",
  "flow.lldAdapter@1",
  "flow.lldRepository@1",
  "flow.lldErrors@1",
  "flow.hldCache@1",
  "flow.hldReplication@1",
  "flow.hldQueues@1",
  "flow.devopsGit@1",
  "flow.devopsBuild@1",
  "flow.devopsImageSecurity@1",
  "flow.devopsIncident@1",
  "flow.frontendResponsive@1",
  "flow.frontendHttpCache@1",
  "flow.frontendPerformance@1",
  "flow.frontendDebugging@1",
]);
const adjacentDelayed = new Set([
  "flow.devopsRelease@1",
  "flow.lldRequirements@1",
  "flow.lldCommands@1",
  "flow.lldObserver@1",
  "flow.lldScheduler@1",
  "flow.events@1",
  "flow.containers@1",
  "flow.causes@1",
  "flow.instances@1",
  "flow.states@1",
  "flow.frames@1",
  "flow.receipt@1",
  "flow.context@1",
  "flow.stale@1",
  "flow.defense@1",
  "flow.anti@1",
  "flow.reporting@1",
  "flow.loops@1",
  "flow.peer@1",
  "flow.generated@1",
  "flow.defense@1",
  "flow.springRepositories@1",
  "flow.lldAdapter@1",
  "flow.hldInvalidation@1",
  "flow.hldOverload@1",
  "flow.devopsBuild@1",
  "flow.frontendResponsive@1",
  "flow.frontendFocus@1",
  "flow.frontendUnions@1",
  "flow.frontendHttpCache@1",
  "flow.frontendSecurity@1",
]);
const nearRepeatRecall = new Set(["flow.cycle@1", "flow.frontendFocus@1", "flow.frontendRaces@1"]);
export const revisedSkills: Readonly<Record<string, string>> = {
  ...foundationSkills,
  ...advancedCaseSkills,
  ...runtimeCaseSkills,
  ...persistenceRecoverySkills,
  ...springRecoverySkills,
  ...systemsRecoverySkills,
  ...designRecoverySkills,
  ...frontendRecoverySkills,
  "flow.copies@1": "reference-copy",
  "flow.bounds@1": "generic-variance",
  "flow.generated@1": "identifier-allocation",
  "flow.frontendHttpCache@1": "http-validation",
  "flow.redo@1": "commit-durability",
  "flow.members@1": "sql-candidate-keys",
  "flow.guard@1": "sql-integrity",
  "flow.groups@1": "sql-grouping",
  "flow.anti@1": "sql-existence",
  "flow.nulls@1": "sql-null-filtering",
  "flow.outer@1": "sql-join-cardinality",
  "flow.reporting@1": "sql-query-scope",
  "flow.cycle@1": "sql-lock-cycles",
  "flow.seek@1": "sql-index-lookup",
  "flow.loops@1": "sql-plan-observations",
  "flow.frontendResponsive@1": "container-sizing",
  "flow.lldErrors@1": "uncertain-outcome",
  "flow.frontendDebugging@1": "verify-durable-repair",
};
export const hasRecovery = (ref: string) => Object.hasOwn(revisedSkills, ref);
export const recoveryWait = 86400000;
export function caseVersion(ref: string, stage: Stage): 2 | undefined {
  if (!hasRecovery(ref)) return;
  if (stage !== "initial" || ref === "flow.events@1" || ref === "flow.frontendHttpCache@1" || Object.hasOwn(foundationSkills,ref) || advancedInitial.has(ref)) return 2;
}
export function assessedSkill(ref: string, stage: Stage, version?: number) {
  if (version === 2) return revisedSkills[ref];
  if (
    stage === "reassessment" ||
    stage === "retention" ||
    (stage === "repair" && adjacentRepair.has(ref)) ||
    (stage === "delayed" && (adjacentDelayed.has(ref) || nearRepeatRecall.has(ref))) ||
    (stage === "initial" && advancedInitial.has(ref)) ||
    (stage === "initial" && ref === "flow.events@1") ||
    ref === "flow.frontendHttpCache@1"
  )
    return;
  return revisedSkills[ref] ?? ref;
}
