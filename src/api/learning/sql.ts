// Stable public identities. Append new cases without renumbering existing editions.
export const sqlCases = [
  {"id":"pg17-first-select-1@1","topic":"db:relational","title":"Select columns from one table","seed":"supplies"},
  {"id":"pg17-relational-1@1","topic":"db:relational","title":"Trace reporting lines","seed":"team"},
  {"id":"pg17-first-write-1@1","topic":"db:constraints","title":"Maintain three inventory rows","seed":"supplies"},
  {"id":"pg17-constraints-1@1","topic":"db:constraints","title":"Reject a reused payment identity","seed":"pay"},
  {"id":"pg17-first-filter-1@1","topic":"db:filtering","title":"Build a restock shortlist","seed":"supplies"},
  {"id":"pg17-filtering-1@1","topic":"db:filtering","title":"Normalize a daily export","seed":"shop"},
  {"id":"pg17-first-join-1@1","topic":"db:joins","title":"Keep branches without shipments","seed":"branches"},
  {"id":"pg17-joins-1@1","topic":"db:joins","title":"Count without losing customers","seed":"shop"},
  {"id":"pg17-aggregation-1@1","topic":"db:aggregation","title":"Audit high-volume buyers","seed":"shop"},
  {"id":"pg17-subqueries-1@1","topic":"db:subqueries","title":"Find inactive accounts","seed":"shop"},
  {"id":"pg17-cte-1@1","topic":"db:cte","title":"Expand an employee hierarchy","seed":"team"},
  {"id":"pg17-windows-1@1","topic":"db:windows","title":"Top two salary bands","seed":"team"},
  {"id":"pg17-normalization-1@1","topic":"db:normalization","title":"Split repeated team metadata","seed":"team"},
  {"id":"pg17-transactions-1@1","topic":"db:transactions","title":"Roll back a partial transfer","seed":"stock"},
  {"id":"pg17-conditional-update-1@1","topic":"db:conditional-update","title":"Claim a seat once","seed":"book"},
  {"id":"pg17-isolation-1@1","topic":"db:isolation","title":"Protect a stock revision","seed":"stock"},
  {"id":"pg17-locks-1@1","topic":"db:locks","title":"Reserve two products in order","seed":"stock"},
  {"id":"pg17-mvcc-1@1","topic":"db:mvcc","title":"Read your own snapshot","seed":"stock"},
  {"id":"pg17-wal-1@1","topic":"db:wal","title":"Commit a durable handoff","seed":"pay"},
  {"id":"pg17-pages-1@1","topic":"db:pages","title":"Measure a broad scan","seed":"search"},
  {"id":"pg17-b-tree-1@1","topic":"db:b-tree","title":"Find an exact product","seed":"search"},
  {"id":"pg17-index-range-1@1","topic":"db:index-range","title":"Filter a price interval","seed":"search"},
  {"id":"pg17-composite-index-1@1","topic":"db:composite-index","title":"Cover active product search","seed":"search"},
  {"id":"pg17-query-plan-1@1","topic":"db:query-plan","title":"Investigate a slow lookup","seed":"search"},
  {"id":"pg17-index-cost-1@1","topic":"db:index-cost","title":"Keep a selective index small","seed":"search"},
  {"id":"pg17-pagination-1@1","topic":"db:pagination","title":"Resume a tied feed","seed":"feed"},
  {"id":"pg17-backup-1@1","topic":"db:backup","title":"Reconcile after restore","seed":"pay"},
  {"id":"pg17-replication-1@1","topic":"db:replication","title":"Route a read after write","seed":"feed"},
  {"id":"pg17-db-interview-1@1","topic":"db:db-interview","title":"Receipt import capstone","seed":"pay"},
  {"id":"pg17-windows-2@1","topic":"db:windows","title":"Build a running ledger","seed":"shop"},
  {"id":"pg17-windows-3@1","topic":"db:windows","title":"Find gaps and islands","seed":"shop"},
  {"id":"pg17-windows-4@1","topic":"db:windows","title":"Rolling calendar revenue","seed":"shop"},
  {"id":"pg17-aggregation-2@1","topic":"db:aggregation","title":"Measure next-day retention","seed":"shop"},
  {"id":"pg17-constraints-2@1","topic":"db:constraints","title":"Clean duplicate import rows","seed":"pay"},
  {"id":"pg17-normalization-2@1","topic":"db:normalization","title":"Migrate stock without breaking old writers","seed":"stock"},
  {"id":"pg17-pages-2@1","topic":"db:pages","title":"Partition a growing audit log","seed":"feed"},
  {"id":"pg17-transactions-2@1","topic":"db:transactions","title":"Audit a stock change","seed":"stock"},
  {"id":"pg17-db-interview-2@1","topic":"db:db-interview","title":"Independent extension · Payment exception queue","seed":"pay"},
];
export const ormCases=[
  {
    "id": "orm66-entities@1",
    "topic": "hibernate:entities",
    "title": "Map a tenant receipt key",
    "seed": "entities"
  },
  {
    "id": "orm66-context@1",
    "topic": "hibernate:context",
    "title": "Count identity lookups",
    "seed": "context"
  },
  {
    "id": "orm66-states@1",
    "topic": "hibernate:states",
    "title": "Merge an offline correction",
    "seed": "states"
  },
  {
    "id": "orm66-flush@1",
    "topic": "hibernate:flush",
    "title": "Catch an unintended write",
    "seed": "flush"
  },
  {
    "id": "orm66-transactions@1",
    "topic": "hibernate:transactions",
    "title": "Verify rollback outside the session",
    "seed": "transactions"
  },
  {
    "id": "orm66-associations@1",
    "topic": "hibernate:associations",
    "title": "Repair the dispatch foreign key",
    "seed": "associations"
  },
  {
    "id": "orm66-cascade@1",
    "topic": "hibernate:cascade",
    "title": "Remove one private dispatch",
    "seed": "cascade"
  },
  {
    "id": "orm66-fetch@1",
    "topic": "hibernate:fetch",
    "title": "Load a dispatch graph",
    "seed": "fetch"
  },
  {
    "id": "orm66-n-plus-one@1",
    "topic": "hibernate:n-plus-one",
    "title": "Budget collection queries",
    "seed": "n-plus-one"
  },
  {
    "id": "orm66-fetch-pagination@1",
    "topic": "hibernate:fetch-pagination",
    "title": "Page roots before jobs",
    "seed": "fetch-pagination"
  },
  {
    "id": "orm66-queries@1",
    "topic": "hibernate:queries",
    "title": "Project a tenant report",
    "seed": "queries"
  },
  {
    "id": "orm66-bulk@1",
    "topic": "hibernate:queries",
    "title": "Invalidate stale bulk state",
    "seed": "bulk"
  },
  {
    "id": "orm66-locking@1",
    "topic": "hibernate:locking",
    "title": "Reject a stale correction",
    "seed": "locking"
  },
  {
    "id": "orm66-batching@1",
    "topic": "hibernate:batching",
    "title": "Bound a ten-row import",
    "seed": "batching"
  },
  {
    "id": "orm66-cache@1",
    "topic": "hibernate:cache",
    "title": "Compare two sessions",
    "seed": "cache"
  },
  {
    "id": "orm66-pool@1",
    "topic": "hibernate:pool",
    "title": "Recover a saturated connection pool",
    "seed": "pool"
  },
  {
    "id": "orm66-import@1",
    "topic": "hibernate:orm-interview",
    "title": "Receipt repository capstone",
    "seed": "import"
  },
  {
    "id": "orm66-reconcile@1",
    "topic": "hibernate:orm-interview",
    "title": "Independent extension · Lost dispatch audit",
    "seed": "reconcile"
  }
];
export const springCases=[
  {
    "id": "boot35-boot@1",
    "topic": "spring:boot",
    "title": "Start the receipt server",
    "seed": "boot"
  },
  {
    "id": "boot35-di@1",
    "topic": "spring:di",
    "title": "Choose a settlement adapter",
    "seed": "di"
  },
  {
    "id": "boot35-beans@1",
    "topic": "spring:beans",
    "title": "Remove shared request state",
    "seed": "beans"
  },
  {
    "id": "boot35-autoconfig@1",
    "topic": "spring:autoconfig",
    "title": "Back off when a custom client exists",
    "seed": "autoconfig"
  },
  {
    "id": "boot35-configuration@1",
    "topic": "spring:configuration",
    "title": "Bind and validate page limits",
    "seed": "configuration"
  },
  {
    "id": "boot35-profiles@1",
    "topic": "spring:profiles",
    "title": "Separate demo and live adapters",
    "seed": "profiles"
  },
  {
    "id": "boot35-mvc@1",
    "topic": "spring:mvc",
    "title": "Bind a receipt request",
    "seed": "mvc"
  },
  {
    "id": "boot35-validation@1",
    "topic": "spring:validation",
    "title": "Reject a bad payment before dispatch",
    "seed": "validation"
  },
  {
    "id": "boot35-errors@1",
    "topic": "spring:errors",
    "title": "Keep error bodies stable",
    "seed": "errors"
  },
  {
    "id": "boot35-service@1",
    "topic": "spring:service",
    "title": "Keep the transaction inside the use case",
    "seed": "service"
  },
  {
    "id": "boot35-transactions@1",
    "topic": "spring:transactions",
    "title": "Trace a transaction proxy",
    "seed": "transactions"
  },
  {
    "id": "boot35-propagation@1",
    "topic": "spring:propagation",
    "title": "Budget independent audit writes",
    "seed": "propagation"
  },
  {
    "id": "boot35-repositories@1",
    "topic": "spring:repositories",
    "title": "Project only receipt fields",
    "seed": "repositories"
  },
  {
    "id": "boot35-pagination@1",
    "topic": "spring:pagination",
    "title": "Bound a filtered list",
    "seed": "pagination"
  },
  {
    "id": "boot35-security-boundary@1",
    "topic": "spring:security-boundary",
    "title": "Protect receipt ownership",
    "seed": "security-boundary"
  },
  {
    "id": "boot35-security-filters@1",
    "topic": "spring:security-filters",
    "title": "Choose a matching chain",
    "seed": "security-filters"
  },
  {
    "id": "boot35-cors@1",
    "topic": "spring:cors",
    "title": "Allow one dashboard origin",
    "seed": "cors"
  },
  {
    "id": "boot35-csrf@1",
    "topic": "spring:csrf",
    "title": "Check browser write intent",
    "seed": "csrf"
  },
  {
    "id": "boot35-testing@1",
    "topic": "spring:testing",
    "title": "Choose a test double",
    "seed": "testing"
  },
  {
    "id": "boot35-integration-tests@1",
    "topic": "spring:integration-tests",
    "title": "Prove commit visibility",
    "seed": "integration-tests"
  },
  {
    "id": "boot35-actuator@1",
    "topic": "spring:actuator",
    "title": "Design probe behavior",
    "seed": "actuator"
  },
  {
    "id": "boot35-metrics@1",
    "topic": "spring:metrics",
    "title": "Measure query cost per request",
    "seed": "metrics"
  },
  {
    "id": "boot35-async@1",
    "topic": "spring:async",
    "title": "Bound background work",
    "seed": "async"
  },
  {
    "id": "boot35-events@1",
    "topic": "spring:events",
    "title": "Close the publish gap",
    "seed": "events"
  },
  {
    "id": "boot35-cache@1",
    "topic": "spring:cache",
    "title": "Prevent stale tenant reads",
    "seed": "cache"
  },
  {
    "id": "boot35-resilience@1",
    "topic": "spring:resilience",
    "title": "Budget retry time",
    "seed": "resilience"
  },
  {
    "id": "boot35-idempotency@1",
    "topic": "spring:idempotency",
    "title": "Resolve a lost acknowledgement",
    "seed": "idempotency"
  },
  {
    "id": "boot35-deployment@1",
    "topic": "spring:deployment",
    "title": "Drain an in-flight import",
    "seed": "deployment"
  },
  {
    "id": "boot35-security-testing@1",
    "topic": "spring:security-testing",
    "title": "Test negative access paths",
    "seed": "security-testing"
  },
  {
    "id": "boot35-spring-interview@1",
    "topic": "spring:spring-interview",
    "title": "Receipt REST capstone",
    "seed": "spring-interview"
  },
  {
    "id": "boot35-transactions-proxy@1",
    "topic": "spring:transactions",
    "title": "Separate audit advice",
    "seed": "proxy"
  },
  {
    "id": "boot35-repositories-version@1",
    "topic": "spring:repositories",
    "title": "Reject a stale edit",
    "seed": "version"
  },
  {
    "id": "boot35-spring-interview-audit@1",
    "topic": "spring:spring-interview",
    "title": "Independent transfer · dispatch audit",
    "seed": "audit"
  },
  {
    "id": "boot35-ops-fallback@1",
    "topic": "spring:autoconfig",
    "title": "Keep a custom exporter",
    "seed": "fallback"
  },
  {
    "id": "boot35-ops-budget@1",
    "topic": "spring:configuration",
    "title": "Fail startup on unsafe limits",
    "seed": "budget"
  },
  {
    "id": "boot35-ops-ports@1",
    "topic": "spring:profiles",
    "title": "Reject mixed providers",
    "seed": "ports"
  },
  {
    "id": "boot35-ops-identity@1",
    "topic": "spring:security-boundary",
    "title": "Separate login and API access",
    "seed": "identity"
  },
  {
    "id": "boot35-ops-jwt@1",
    "topic": "spring:security-filters",
    "title": "Expire and revoke access",
    "seed": "jwt"
  },
  {
    "id": "boot35-ops-preflight@1",
    "topic": "spring:cors",
    "title": "Diagnose a rejected preflight",
    "seed": "preflight"
  },
  {
    "id": "boot35-ops-desk@1",
    "topic": "spring:csrf",
    "title": "Guard the session write",
    "seed": "desk"
  },
  {
    "id": "boot35-ops-owner@1",
    "topic": "spring:security-testing",
    "title": "Authorize before a cache hit",
    "seed": "owner"
  },
  {
    "id": "boot35-ops-edits@1",
    "topic": "spring:cache",
    "title": "Protect concurrent review edits",
    "seed": "edits"
  },
  {
    "id": "boot35-ops-redis@1",
    "topic": "spring:cache",
    "title": "Measure three cache layers",
    "seed": "redis"
  },
  {
    "id": "boot35-ops-queue@1",
    "topic": "spring:async",
    "title": "Bound the dispatch queue",
    "seed": "queue"
  },
  {
    "id": "boot35-ops-kafka@1",
    "topic": "spring:events",
    "title": "Recover a duplicated notification",
    "seed": "kafka"
  },
  {
    "id": "boot35-ops-poison@1",
    "topic": "spring:events",
    "title": "Quarantine a failed delivery",
    "seed": "poison"
  },
  {
    "id": "boot35-ops-client@1",
    "topic": "spring:resilience",
    "title": "Contain an unavailable dependency",
    "seed": "client"
  },
  {
    "id": "boot35-ops-saga@1",
    "topic": "spring:service",
    "title": "Recover a partially completed workflow",
    "seed": "saga"
  },
  {
    "id": "boot35-ops-health@1",
    "topic": "spring:actuator",
    "title": "Separate health from admission",
    "seed": "health"
  },
  {
    "id": "boot35-ops-latency@1",
    "topic": "spring:metrics",
    "title": "Investigate the slow percentile",
    "seed": "latency"
  },
  {
    "id": "boot35-ops-pool@1",
    "topic": "spring:metrics",
    "title": "Locate checkout starvation",
    "seed": "pool"
  },
  {
    "id": "boot35-ops-drain@1",
    "topic": "spring:deployment",
    "title": "Rehearse a compatible rollback",
    "seed": "drain"
  },
  {
    "id": "boot35-ops-handoff@1",
    "topic": "spring:spring-interview",
    "title": "Defend the production receipt path",
    "seed": "handoff"
  }
];
import {patterns} from "./patterns.js";
import {systemsCases} from "./systemsCases.js";
import {architectureIndex} from "./architectureIndex.js";
import {delivery} from "./delivery.js";
import {uiTasks} from "./uiTasks.js";
export const writtenCases=[...uiTasks,...delivery,...architectureIndex,...patterns,...systemsCases,...sqlCases,...ormCases,...springCases];
export const sqlSteps = (topic:string)=>writtenCases.filter(c=>c.topic===topic).flatMap(c=>
  (["write","debug"] as const).map(mode=>({
    ...c,mode,step:(/^(systems|pattern|arch|ops|ui)-/.test(c.id)?"":topic.startsWith("spring:")?"spring-":topic.startsWith("hibernate:")?"orm-":"sql-")+c.id.replace(/@1$/,"").replace("@","-v")+"-"+mode,question:c.id+"/"+mode,
    label:mode==="write"?c.title:"Diagnose · "+c.title
  })));
export type SqlStep=ReturnType<typeof sqlSteps>[number];
export type SqlAttempt={id:string;operation:string;at:string;answer:string};
export type SqlCard={version:string|null;setup:string;prompt:string;expected?:string[];attempts:SqlAttempt[];reference?:string;why?:string;observation?:string;excerpt?:{file:string;code:string}};
