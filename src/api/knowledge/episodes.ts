import { mixedRef } from "../dsaChallenge/mixed.js";
import { productionRoutes,pilotRoutes,studioRoutes } from "../theory/javaPilot.js";
import {
  networkRef,
  jvmRef,
  indexRef,
  ticketRef,
  isolationRef,
  locksRef,
  springRef,
  lldRef,
  hldRef,
  devopsRef,
} from "../theory/contract.js";
export const episodeMap = {
  "engineering.replay@1": ["", ""],
  "engineering.access@1": ["", ""],
  "engineering.report@1": ["", ""],
  "engineering.client@1": ["", ""],
  "engineering.counter@1": ["", ""],
  "engineering.rollback@1": ["", ""],
  "engineering.dock@1": ["", ""],
  "engineering.rollout@1": ["", ""],
  "engineering.relay@1": ["", ""],
  "engineering.surge@1": ["", ""],
  "engineering.boundary@1":["",""],
  "engineering.wiring@1":["",""],
  "engineering.grain@1":["",""],
  "engineering.fetching@1":["",""],
  "engineering.transport@1":["",""],
  "engineering.checkout@1":["",""],
  "engineering.progress@1":["",""],
  "engineering.runtime@1":["",""],
  "engineering.tail@1":["",""],
  "engineering.freshness@1":["",""],
  "engineering.cascade@1":["",""],
  "engineering.canary@1":["",""],
  "engineering.delivery@1":["",""],
  "engineering.tracework@1":["",""],
  "engineering.patchwork@1":["",""],
  "engineering.reviewwork@1":["",""],
  "engineering.testwork@1":["",""],
  "engineering.evolve@1":["",""],
  "engineering.integrate@1":["",""],
  "engineering.ticket@1":["",""],
  "engineering.align@1":["",""],
  "engineering.escalate@1":["",""],
  "engineering.decode@1":["",""],
  "engineering.signal@1":["",""],
  "engineering.merge@1": ["", ""],
  [mixedRef]: ["", ""],
  ...pilotRoutes,
  ...productionRoutes,
  ...studioRoutes,
  [networkRef]: ["journey", "net:http"],
  [jvmRef]: ["jvm", "java:reachability"],
  [indexRef]: ["indexes", "db:index-range"],
  [ticketRef]: ["last-ticket", "db:transactions"],
  [isolationRef]: ["isolation", "db:isolation"],
  [locksRef]: ["locks", "os:deadlock"],
  [springRef]: ["spring", "spring:transactions"],
  [lldRef]: ["lld", "lld:requirements"],
  [hldRef]: ["hld", "hld:queues"],
  [devopsRef]: ["devops", "devops:release"],
} as const;
// An episode can teach several objectives. Credit only the objective tested by
// each fixed task. Other links remain navigational.
export function assessedConcept(ref: keyof typeof episodeMap, task: string) {
  if (ref === springRef && task === "transfer") return "spring:idempotency";
  if (ref === springRef && task === "diagram") return "spring:mvc";
  if (ref === indexRef && task === "transfer") return "db:index-cost";
  if (ref === lldRef) return "lld:reservation";
  if (ref === hldRef && task === "diagram") return "hld:outbox";
  if (ref === devopsRef && task === "diagram") return "devops:deployment";
  return episodeMap[ref][1];
}
