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
} as const;
export type StudioRef = keyof typeof studioRoutes;
export type TransferRef = PilotRef | StudioRef;
export const isStudioRef = (id: unknown): id is StudioRef =>
  typeof id === "string" && Object.hasOwn(studioRoutes, id);
export const isPilotRef = (id: unknown): id is TransferRef =>
  typeof id === "string" && (Object.hasOwn(pilotRoutes, id) || isStudioRef(id));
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
export type Attempt = { first: Prediction; at: string; after?: number };
export type Pilot = { initial: Attempt; delayed?: Attempt };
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
  revision: string | null;
  prompt: Prompt;
  saved?: Attempt;
  review?: Review;
  due?: string;
};
