// Stable transfer editions. Only public identifiers and wire types cross the bundle boundary.
export const pilotRoutes = {
  "java.alias@1": ["java/java:reference-copy", "java:reference-copy"],
  "java.snapshot@1": ["java/oop:records", "oop:records"],
  "java.publish@1": ["java/java:memory-model", "java:memory-model"],
  "java.reserve@1": ["java/java:atomicity", "java:atomicity"],
} as const;
export type PilotRef = keyof typeof pilotRoutes;
export const studioRoutes = {
  "flow.optional@1": ["java/java:optional/transfer", "java:optional"],
  "flow.streams@1": ["java/java:streams/transfer", "java:streams"],
  "flow.creation@1": ["java/oop:constructors/transfer", "oop:constructors"],
  "flow.balance@1": ["java/oop:encapsulation/transfer", "oop:encapsulation"],
  "flow.nulls@1": ["db/db:filtering/transfer", "db:filtering"],
  "flow.groups@1": ["db/db:aggregation/transfer", "db:aggregation"],
  "flow.context@1": [
    "hibernate/hibernate:context/transfer",
    "hibernate:context",
  ],
  "flow.flush@1": ["hibernate/hibernate:flush/transfer", "hibernate:flush"],
  "flow.copies@1": ["java/java:types/transfer", "java:types"],
  "flow.block@1": ["java/java:scope/transfer", "java:scope"],
  "flow.calls@1": ["java/java:method-calls/transfer", "java:method-calls"],
  "flow.unbox@1": ["java/java:null/transfer", "java:null"],
  "flow.text@1": ["java/java:strings/transfer", "java:strings"],
  "flow.publishText@1": [
    "java/java:string-building/transfer",
    "java:string-building",
  ],
  "flow.causes@1": ["java/java:exceptions/transfer", "java:exceptions"],
  "flow.cleanup@1": ["java/java:resources/transfer", "java:resources"],
  "flow.bounds@1": ["java/java:generics/transfer", "java:generics"],
  "flow.containers@1": ["java/java:collections/transfer", "java:collections"],
  "flow.keys@1": ["java/java:equality/transfer", "java:equality"],
  "flow.ordering@1": ["java/java:comparators/transfer", "java:comparators"],
  "flow.sharing@1": ["java/java:views/transfer", "java:views"],
  "flow.cursor@1": ["java/java:iteration/transfer", "java:iteration"],
  "flow.capture@1": ["java/java:lambdas/transfer", "java:lambdas"],
  "flow.collect@1": ["java/java:collectors/transfer", "java:collectors"],
  "flow.init@1": ["java/java:class-loading/transfer", "java:class-loading"],
  "flow.roots@1": ["java/java:reachability/transfer", "java:reachability"],
  "flow.future@1": ["java/java:executors/transfer", "java:executors"],
  "flow.cancel@1": ["java/java:cancellation/transfer", "java:cancellation"],
  "flow.instances@1": ["java/oop:classes/transfer", "oop:classes"],
  "flow.promise@1": ["java/oop:interfaces/transfer", "oop:interfaces"],
  "flow.decorate@1": ["java/oop:composition/transfer", "oop:composition"],
  "flow.subtype@1": ["java/oop:inheritance/transfer", "oop:inheritance"],
  "flow.dispatch@1": ["java/oop:dispatch/transfer", "oop:dispatch"],
  "flow.lifecycle@1": [
    "java/oop:abstract-types/transfer",
    "oop:abstract-types",
  ],
  "flow.states@1": ["java/oop:enum-models/transfer", "oop:enum-models"],
  "flow.variants@1": ["java/oop:sealed-models/transfer", "oop:sealed-models"],
  "flow.identity@1": [
    "java/oop:object-contracts/transfer",
    "oop:object-contracts",
  ],
  "flow.ports@1": [
    "java/oop:dependency-direction/transfer",
    "oop:dependency-direction",
  ],
  "flow.metrics@1": [
    "java/oop:behavior-refactor/transfer",
    "oop:behavior-refactor",
  ],
  "flow.duplicates@1": [
    "java/oop:model-interview/transfer",
    "oop:model-interview",
  ],
  "flow.members@1": ["db/db:relational/transfer", "db:relational"],
  "flow.guard@1": ["db/db:constraints/transfer", "db:constraints"],
  "flow.outer@1": ["db/db:joins/transfer", "db:joins"],
  "flow.anti@1": ["db/db:subqueries/transfer", "db:subqueries"],
  "flow.reporting@1": ["db/db:cte/transfer", "db:cte"],
  "flow.frames@1": ["db/db:windows/transfer", "db:windows"],
  "flow.facts@1": ["db/db:normalization/transfer", "db:normalization"],
  "flow.atomic@1": ["db/db:transactions/transfer", "db:transactions"],
  "flow.claim@1": [
    "db/db:conditional-update/transfer",
    "db:conditional-update",
  ],
  "flow.snapshotRead@1": ["db/db:isolation/transfer", "db:isolation"],
  "flow.cycle@1": ["db/db:locks/transfer", "db:locks"],
  "flow.versions@1": ["db/db:mvcc/transfer", "db:mvcc"],
  "flow.redo@1": ["db/db:wal/transfer", "db:wal"],
  "flow.scan@1": ["db/db:pages/transfer", "db:pages"],
  "flow.seek@1": ["db/db:b-tree/transfer", "db:b-tree"],
  "flow.interval@1": ["db/db:index-range/transfer", "db:index-range"],
  "flow.prefix@1": ["db/db:composite-index/transfer", "db:composite-index"],
  "flow.loops@1": ["db/db:query-plan/transfer", "db:query-plan"],
  "flow.workload@1": ["db/db:index-cost/transfer", "db:index-cost"],
  "flow.paging@1": ["db/db:pagination/transfer", "db:pagination"],
  "flow.restore@1": ["db/db:backup/transfer", "db:backup"],
  "flow.standby@1": ["db/db:replication/transfer", "db:replication"],
  "flow.receipt@1": ["db/db:db-interview/transfer", "db:db-interview"],
  "flow.generated@1": [
    "hibernate/hibernate:entities/transfer",
    "hibernate:entities",
  ],
  "flow.detached@1": [
    "hibernate/hibernate:states/transfer",
    "hibernate:states",
  ],
  "flow.reversal@1": [
    "hibernate/hibernate:transactions/transfer",
    "hibernate:transactions",
  ],
  "flow.owning@1": [
    "hibernate/hibernate:associations/transfer",
    "hibernate:associations",
  ],
  "flow.orphan@1": [
    "hibernate/hibernate:cascade/transfer",
    "hibernate:cascade",
  ],
  "flow.lazy@1": ["hibernate/hibernate:fetch/transfer", "hibernate:fetch"],
  "flow.fanout@1": [
    "hibernate/hibernate:n-plus-one/transfer",
    "hibernate:n-plus-one",
  ],
  "flow.parentPage@1": [
    "hibernate/hibernate:fetch-pagination/transfer",
    "hibernate:fetch-pagination",
  ],
  "flow.tuples@1": [
    "hibernate/hibernate:queries/transfer",
    "hibernate:queries",
  ],
  "flow.stale@1": ["hibernate/hibernate:locking/transfer", "hibernate:locking"],
  "flow.chunks@1": [
    "hibernate/hibernate:batching/transfer",
    "hibernate:batching",
  ],
  "flow.layers@1": ["hibernate/hibernate:cache/transfer", "hibernate:cache"],
  "flow.defense@1": [
    "hibernate/hibernate:orm-interview/transfer",
    "hibernate:orm-interview",
  ],
  "flow.forked@1": ["os/os:processes/transfer", "os:processes"],
  "flow.stacks@1": ["os/os:threads/transfer", "os:threads"],
  "flow.kernel@1": ["os/os:syscalls/transfer", "os:syscalls"],
  "flow.quantum@1": ["os/os:scheduling/transfer", "os:scheduling"],
  "flow.resume@1": ["os/os:context/transfer", "os:context"],
  "flow.spaces@1": ["os/os:vm/transfer", "os:vm"],
  "flow.offset@1": ["os/os:paging/transfer", "os:paging"],
  "flow.repair@1": ["os/os:faults/transfer", "os:faults"],
  "flow.mapping@1": ["os/os:memory-mapping/transfer", "os:memory-mapping"],
  "flow.handles@1": ["os/os:files/transfer", "os:files"],
  "flow.pathname@1": ["os/os:filesystem/transfer", "os:filesystem"],
  "flow.permit@1": ["os/os:sync/transfer", "os:sync"],
  "flow.predicate@1": ["os/os:conditions/transfer", "os:conditions"],
  "flow.orderLocks@1": ["os/os:deadlock/transfer", "os:deadlock"],
  "flow.framing@1": ["os/os:ipc/transfer", "os:ipc"],
  "flow.ready@1": ["os/os:io/transfer", "os:io"],
  "flow.reap@1": ["os/os:signals/transfer", "os:signals"],
  "flow.quota@1": ["os/os:containers/transfer", "os:containers"],
  "flow.sample@1": ["os/os:observability/transfer", "os:observability"],
  "flow.workers@1": ["os/os:os-interview/transfer", "os:os-interview"],
  "flow.envelope@1": ["net/net:layers/transfer", "net:layers"],
  "flow.origin@1": ["net/net:url/transfer", "net:url"],
  "flow.resolver@1": ["net/net:dns/transfer", "net:dns"],
  "flow.negative@1": ["net/net:dns-cache/transfer", "net:dns-cache"],
  "flow.route@1": ["net/net:ip/transfer", "net:ip"],
  "flow.bits@1": ["net/net:cidr/transfer", "net:cidr"],
  "flow.neighbor@1": ["net/net:lan/transfer", "net:lan"],
  "flow.translate@1": ["net/net:nat/transfer", "net:nat"],
  "flow.deliveryMode@1": ["net/net:transport/transfer", "net:transport"],
  "flow.halfClose@1": ["net/net:tcp/transfer", "net:tcp"],
  "flow.gap@1": ["net/net:tcp-loss/transfer", "net:tcp-loss"],
  "flow.peer@1": ["net/net:tls/transfer", "net:tls"],
  "flow.session@1": ["net/net:http/transfer", "net:http"],
  "flow.validate@1": ["net/net:http-cache/transfer", "net:http-cache"],
  "flow.multiplex@1": ["net/net:http-versions/transfer", "net:http-versions"],
  "flow.hop@1": ["net/net:proxies/transfer", "net:proxies"],
  "flow.balanceLoad@1": [
    "net/net:load-balancing/transfer",
    "net:load-balancing",
  ],
  "flow.events@1": ["net/net:websocket/transfer", "net:websocket"],
  "flow.deadline@1": ["net/net:timeouts/transfer", "net:timeouts"],
  "flow.boundaryTrace@1": [
    "net/net:net-interview/transfer",
    "net:net-interview",
  ],
  "flow.springBoot@1": ["spring/spring:boot/transfer", "spring:boot"],
  "flow.springDi@1": ["spring/spring:di/transfer", "spring:di"],
  "flow.springBeans@1": ["spring/spring:beans/transfer", "spring:beans"],
  "flow.springAutoconfig@1": [
    "spring/spring:autoconfig/transfer",
    "spring:autoconfig",
  ],
  "flow.springConfiguration@1": [
    "spring/spring:configuration/transfer",
    "spring:configuration",
  ],
  "flow.springProfiles@1": [
    "spring/spring:profiles/transfer",
    "spring:profiles",
  ],
  "flow.springMvc@1": ["spring/spring:mvc/transfer", "spring:mvc"],
  "flow.springValidation@1": [
    "spring/spring:validation/transfer",
    "spring:validation",
  ],
  "flow.springErrors@1": ["spring/spring:errors/transfer", "spring:errors"],
  "flow.springService@1": ["spring/spring:service/transfer", "spring:service"],
  "flow.springTransactions@1": [
    "spring/spring:transactions/transfer",
    "spring:transactions",
  ],
  "flow.springPropagation@1": [
    "spring/spring:propagation/transfer",
    "spring:propagation",
  ],
  "flow.springRepositories@1": [
    "spring/spring:repositories/transfer",
    "spring:repositories",
  ],
  "flow.springPagination@1": [
    "spring/spring:pagination/transfer",
    "spring:pagination",
  ],
  "flow.springSecurityBoundary@1": [
    "spring/spring:security-boundary/transfer",
    "spring:security-boundary",
  ],
  "flow.springSecurityFilters@1": [
    "spring/spring:security-filters/transfer",
    "spring:security-filters",
  ],
  "flow.springCors@1": ["spring/spring:cors/transfer", "spring:cors"],
  "flow.springCsrf@1": ["spring/spring:csrf/transfer", "spring:csrf"],
  "flow.springTesting@1": ["spring/spring:testing/transfer", "spring:testing"],
  "flow.springIntegrationTests@1": [
    "spring/spring:integration-tests/transfer",
    "spring:integration-tests",
  ],
  "flow.springActuator@1": [
    "spring/spring:actuator/transfer",
    "spring:actuator",
  ],
  "flow.springMetrics@1": ["spring/spring:metrics/transfer", "spring:metrics"],
  "flow.springAsync@1": ["spring/spring:async/transfer", "spring:async"],
  "flow.springEvents@1": ["spring/spring:events/transfer", "spring:events"],
  "flow.springCache@1": ["spring/spring:cache/transfer", "spring:cache"],
  "flow.springResilience@1": [
    "spring/spring:resilience/transfer",
    "spring:resilience",
  ],
  "flow.springIdempotency@1": [
    "spring/spring:idempotency/transfer",
    "spring:idempotency",
  ],
  "flow.springDeployment@1": [
    "spring/spring:deployment/transfer",
    "spring:deployment",
  ],
  "flow.springSecurityTesting@1": [
    "spring/spring:security-testing/transfer",
    "spring:security-testing",
  ],
  "flow.springSpringInterview@1": [
    "spring/spring:spring-interview/transfer",
    "spring:spring-interview",
  ],
  "flow.lldRequirements@1": [
    "lld/lld:requirements/transfer",
    "lld:requirements",
  ],
  "flow.lldResponsibilities@1": [
    "lld/lld:responsibilities/transfer",
    "lld:responsibilities",
  ],
  "flow.lldValueObjects@1": [
    "lld/lld:value-objects/transfer",
    "lld:value-objects",
  ],
  "flow.lldBoundaries@1": ["lld/lld:boundaries/transfer", "lld:boundaries"],
  "flow.lldUml@1": ["lld/lld:uml/transfer", "lld:uml"],
  "flow.lldStrategy@1": ["lld/lld:strategy/transfer", "lld:strategy"],
  "flow.lldFactory@1": ["lld/lld:factory/transfer", "lld:factory"],
  "flow.lldAdapter@1": ["lld/lld:adapter/transfer", "lld:adapter"],
  "flow.lldDecorator@1": ["lld/lld:decorator/transfer", "lld:decorator"],
  "flow.lldObserver@1": ["lld/lld:observer/transfer", "lld:observer"],
  "flow.lldState@1": ["lld/lld:state/transfer", "lld:state"],
  "flow.lldCommands@1": ["lld/lld:commands/transfer", "lld:commands"],
  "flow.lldRepository@1": ["lld/lld:repository/transfer", "lld:repository"],
  "flow.lldErrors@1": ["lld/lld:errors/transfer", "lld:errors"],
  "flow.lldConcurrency@1": ["lld/lld:concurrency/transfer", "lld:concurrency"],
  "flow.lldTesting@1": ["lld/lld:testing/transfer", "lld:testing"],
  "flow.lldReservation@1": ["lld/lld:reservation/transfer", "lld:reservation"],
  "flow.lldScheduler@1": ["lld/lld:scheduler/transfer", "lld:scheduler"],
  "flow.lldRefactoring@1": ["lld/lld:refactoring/transfer", "lld:refactoring"],
  "flow.lldLldInterview@1": [
    "lld/lld:lld-interview/transfer",
    "lld:lld-interview",
  ],
  "flow.hldRequirements@1": [
    "hld/hld:requirements/transfer",
    "hld:requirements",
  ],
  "flow.hldEstimation@1": ["hld/hld:estimation/transfer", "hld:estimation"],
  "flow.hldApis@1": ["hld/hld:apis/transfer", "hld:apis"],
  "flow.hldOwnership@1": ["hld/hld:ownership/transfer", "hld:ownership"],
  "flow.hldBalancing@1": ["hld/hld:balancing/transfer", "hld:balancing"],
  "flow.hldScaling@1": ["hld/hld:scaling/transfer", "hld:scaling"],
  "flow.hldCache@1": ["hld/hld:cache/transfer", "hld:cache"],
  "flow.hldInvalidation@1": [
    "hld/hld:invalidation/transfer",
    "hld:invalidation",
  ],
  "flow.hldCdn@1": ["hld/hld:cdn/transfer", "hld:cdn"],
  "flow.hldPartitioning@1": [
    "hld/hld:partitioning/transfer",
    "hld:partitioning",
  ],
  "flow.hldReplication@1": ["hld/hld:replication/transfer", "hld:replication"],
  "flow.hldMultiRegion@1": [
    "hld/hld:multi-region/transfer",
    "hld:multi-region",
  ],
  "flow.hldQueues@1": ["hld/hld:queues/transfer", "hld:queues"],
  "flow.hldStreaming@1": ["hld/hld:streaming/transfer", "hld:streaming"],
  "flow.hldOutbox@1": ["hld/hld:outbox/transfer", "hld:outbox"],
  "flow.hldSagas@1": ["hld/hld:sagas/transfer", "hld:sagas"],
  "flow.hldRateLimit@1": ["hld/hld:rate-limit/transfer", "hld:rate-limit"],
  "flow.hldOverload@1": ["hld/hld:overload/transfer", "hld:overload"],
  "flow.hldReliability@1": ["hld/hld:reliability/transfer", "hld:reliability"],
  "flow.hldObservability@1": [
    "hld/hld:observability/transfer",
    "hld:observability",
  ],
  "flow.hldDisasterRecovery@1": [
    "hld/hld:disaster-recovery/transfer",
    "hld:disaster-recovery",
  ],
  "flow.hldFeed@1": ["hld/hld:feed/transfer", "hld:feed"],
  "flow.hldStorage@1": ["hld/hld:storage/transfer", "hld:storage"],
  "flow.hldNotifications@1": [
    "hld/hld:notifications/transfer",
    "hld:notifications",
  ],
  "flow.hldHldInterview@1": [
    "hld/hld:hld-interview/transfer",
    "hld:hld-interview",
  ],
  "flow.devopsGit@1": ["devops/devops:git/transfer", "devops:git"],
  "flow.devopsBuild@1": ["devops/devops:build/transfer", "devops:build"],
  "flow.devopsCi@1": ["devops/devops:ci/transfer", "devops:ci"],
  "flow.devopsDeployment@1": [
    "devops/devops:deployment/transfer",
    "devops:deployment",
  ],
  "flow.devopsContainers@1": [
    "devops/devops:containers/transfer",
    "devops:containers",
  ],
  "flow.devopsImageSecurity@1": [
    "devops/devops:image-security/transfer",
    "devops:image-security",
  ],
  "flow.devopsNetworking@1": [
    "devops/devops:networking/transfer",
    "devops:networking",
  ],
  "flow.devopsConfig@1": ["devops/devops:config/transfer", "devops:config"],
  "flow.devopsIam@1": ["devops/devops:iam/transfer", "devops:iam"],
  "flow.devopsStorage@1": ["devops/devops:storage/transfer", "devops:storage"],
  "flow.devopsCompute@1": ["devops/devops:compute/transfer", "devops:compute"],
  "flow.devopsOrchestration@1": [
    "devops/devops:orchestration/transfer",
    "devops:orchestration",
  ],
  "flow.devopsProbes@1": ["devops/devops:probes/transfer", "devops:probes"],
  "flow.devopsRelease@1": ["devops/devops:release/transfer", "devops:release"],
  "flow.devopsIac@1": ["devops/devops:iac/transfer", "devops:iac"],
  "flow.devopsObservability@1": [
    "devops/devops:observability/transfer",
    "devops:observability",
  ],
  "flow.devopsIncident@1": [
    "devops/devops:incident/transfer",
    "devops:incident",
  ],
  "flow.devopsBackup@1": ["devops/devops:backup/transfer", "devops:backup"],
  "flow.devopsCost@1": ["devops/devops:cost/transfer", "devops:cost"],
  "flow.devopsDevopsInterview@1": [
    "devops/devops:devops-interview/transfer",
    "devops:devops-interview",
  ],
  "flow.frontendForms@1": [
    "frontend/frontend:forms/transfer",
    "frontend:forms",
  ],
  "flow.frontendResponsive@1": [
    "frontend/frontend:responsive/transfer",
    "frontend:responsive",
  ],
  "flow.frontendFocus@1": [
    "frontend/frontend:focus/transfer",
    "frontend:focus",
  ],
  "flow.frontendClosures@1": [
    "frontend/frontend:closures/transfer",
    "frontend:closures",
  ],
  "flow.frontendEventLoop@1": [
    "frontend/frontend:event-loop/transfer",
    "frontend:event-loop",
  ],
  "flow.frontendPromises@1": [
    "frontend/frontend:promises/transfer",
    "frontend:promises",
  ],
  "flow.frontendNarrowing@1": [
    "frontend/frontend:narrowing/transfer",
    "frontend:narrowing",
  ],
  "flow.frontendUnions@1": [
    "frontend/frontend:unions/transfer",
    "frontend:unions",
  ],
  "flow.frontendRendering@1": [
    "frontend/frontend:rendering/transfer",
    "frontend:rendering",
  ],
  "flow.frontendHttpCache@1": [
    "frontend/frontend:http-cache/transfer",
    "frontend:http-cache",
  ],
  "flow.frontendStorage@1": [
    "frontend/frontend:storage/transfer",
    "frontend:storage",
  ],
  "flow.frontendState@1": [
    "frontend/frontend:state/transfer",
    "frontend:state",
  ],
  "flow.frontendEffects@1": [
    "frontend/frontend:effects/transfer",
    "frontend:effects",
  ],
  "flow.frontendKeys@1": ["frontend/frontend:keys/transfer", "frontend:keys"],
  "flow.frontendArchitecture@1": [
    "frontend/frontend:architecture/transfer",
    "frontend:architecture",
  ],
  "flow.frontendRaces@1": [
    "frontend/frontend:races/transfer",
    "frontend:races",
  ],
  "flow.frontendNextRendering@1": [
    "frontend/frontend:next-rendering/transfer",
    "frontend:next-rendering",
  ],
  "flow.frontendNextCache@1": [
    "frontend/frontend:next-cache/transfer",
    "frontend:next-cache",
  ],
  "flow.frontendNextRouting@1": [
    "frontend/frontend:next-routing/transfer",
    "frontend:next-routing",
  ],
  "flow.frontendPerformance@1": [
    "frontend/frontend:performance/transfer",
    "frontend:performance",
  ],
  "flow.frontendSecurity@1": [
    "frontend/frontend:security/transfer",
    "frontend:security",
  ],
  "flow.frontendTesting@1": [
    "frontend/frontend:testing/transfer",
    "frontend:testing",
  ],
  "flow.frontendApiRecovery@1": [
    "frontend/frontend:api-recovery/transfer",
    "frontend:api-recovery",
  ],
  "flow.frontendDebugging@1": [
    "frontend/frontend:debugging/transfer",
    "frontend:debugging",
  ],
} as const;
export const productionRoutes={
  "orm.pool@1":["hibernate/hibernate:pool/transfer","hibernate:pool"],
  "java.stores@1":["java/java:stores/transfer","java:stores"],
  "java.framing@1":["java/java:framing/transfer","java:framing"],
  "java.filecommit@1":["java/java:filecommit/transfer","java:filecommit"],
  "java.jupiter@1":["java/java:jupiter/transfer","java:jupiter"],
  "java.doubles@1":["java/java:doubles/transfer","java:doubles"],
  "java.incident@1":["java/java:incident/transfer","java:incident"],
  "java.heaplab@1":["java/java:heaplab/transfer","java:heaplab"],
  "java.capacity@1":["java/java:capacity/transfer","java:capacity"],
  "java.receiptbatch@1":["java/java:receiptbatch/transfer","java:receiptbatch"],
} as const;
export type ProductionRef=keyof typeof productionRoutes;
export function productionFor(id:string) {
  return (Object.keys(productionRoutes) as ProductionRef[]).find(k=>productionRoutes[k][1]===id);
}
export type StudioRef = keyof typeof studioRoutes;
export type TransferRef = PilotRef | StudioRef | ProductionRef;
export const isStudioRef = (id: unknown): id is StudioRef =>
  typeof id === "string" && Object.hasOwn(studioRoutes, id);
export const isPilotRef = (id: unknown): id is TransferRef =>
  typeof id === "string" && (Object.hasOwn(pilotRoutes, id) || Object.hasOwn(productionRoutes,id) || isStudioRef(id));
export function studioFor(id: string) {
  return (Object.keys(studioRoutes) as StudioRef[]).find(
    (ref) => studioRoutes[ref][1] === id,
  );
}
export function pilotFor(id: string) {
  return (Object.keys(pilotRoutes) as PilotRef[]).find(
    (key) => pilotRoutes[key][1] === id,
  );
}
export type Prediction = {
  prediction: number;
  mechanism: number;
  explanation: string;
  assisted: boolean;
  before: number;
};
import type { Stage } from "./assessmentPolicy.js";

export type Attempt = { first: Prediction; at: string; after?: number; caseVersion?: 2 };
const transferRoutes={...pilotRoutes,...studioRoutes,...productionRoutes};
export function repairTopic(ref:TransferRef) {
  const id=transferRoutes[ref][1];
  return /^(java|oop|db|hibernate|spring|os|net|lld|hld|devops|frontend):/.test(id) ? id : undefined;
}
export type Pilot = { initial: Attempt } & Partial<Record<Exclude<Stage,"initial">,Attempt>>;
export const delay = 7 * 86400000;
export type Prompt = {
  question: string;
  outcomes: string[];
  mechanisms: string[];
};
export type Review = {
  outcome: boolean;
  reason: boolean;
  detail: string;
  revisit: string;
};
export type CaseFile = {
  caseVersion?: 2;
  revision: string | null;
  prompt: Prompt;
  saved?: Attempt;
  review?: Review;
  due?: string;
};
