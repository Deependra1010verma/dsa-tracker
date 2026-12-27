import {labOf,investigation,labRefs,validWork,type LabRef,type Work} from "../engineering/contract.js";
import {isLab} from "../engineering/contract.js";
import { mixedRef,validDeck,type Deck } from "../dsaChallenge/mixed.js";
import { productionRoutes,type ProductionRef, repairTopic, isPilotRef, delay, type Attempt, studioRoutes, type StudioRef, type TransferRef, type Pilot, type Prediction } from "./javaPilot.js";
import { isolationRef, isolationScenarios, isolationFrames } from "./isolationIdentity.js";
export { isolationRef } from "./isolationIdentity.js";
import {
  indexRef,
  isIndexQuery,
  scanFrames,
  treeFrames,
} from "./indexIdentity.js";
export { indexRef } from "./indexIdentity.js";
import {
  validAction,
  visualEdition,
  jvmVisualEdition,
  indexVisualEdition,
  isolationVisualEdition,
  locksVisualEdition,
  springVisualEdition,
  lldVisualEdition,
  hldVisualEdition,
  devopsVisualEdition,
  validVisual,
  type RecallAction,
  type VisualRecall,
} from "./visualRecall.js";
export const devopsRef = "devops.order-delivery@1";
export const lldRef = "lld.design-interview@1";
export const hldRef = "hld.design-interview@1";
export const springRef = "spring.order-service@1";
export const locksRef = "os.waiting-forever@1";
export const ticketRef = "dbms.last-ticket@1";
export const networkRef = "networks.journey-of-a-click@1";
export const jvmRef = "java.retained-export@1";
export const heapFrames = [
  "empty",
  "allocate",
  "alias",
  "link",
  "publish",
  "release",
  "return",
  "evict",
] as const;
export type EpisodeRef = LabRef | typeof mixedRef | TransferRef |
  typeof ticketRef | typeof networkRef | typeof jvmRef | typeof indexRef | typeof isolationRef | typeof locksRef | typeof springRef | typeof lldRef | typeof hldRef | typeof devopsRef;
export type Position = { scene: string; scenario: string; frame: string };

export const ticketScenes = [
  "departure",
  "race",
  "repair",
  "field-card",
  "recall",
] as const;
export const ticketFrames = [
  "start",
  "read-first",
  "read-second",
  "write-first",
  "write-second",
] as const;
const dns = ["url", "lookup", "recurse", "root", "tld"] as const;
const https = ["tcp", "tls", "http", "render"] as const;
export const networkFrames = {
  cold: [...dns, "authority", "deliver", ...https],
  warm: ["url", "lookup", "cached", ...https],
  missing: [...dns, "absent", "failed"],
} as const;

export const editions = {
  ...Object.fromEntries(Object.values(labRefs).map(id=>[id,{predictions:[],recall:[]}])) as Record<LabRef,{predictions:[],recall:[]}>,
  [mixedRef]: {predictions:[],recall:[]},
  ...Object.fromEntries(Object.keys(studioRoutes).map(id=>[id,{predictions:[],recall:[]}])) as Record<StudioRef,{predictions:[],recall:[]}>,
  ...Object.fromEntries(Object.keys(productionRoutes).map(id=>[id,{predictions:[],recall:[]}])) as Record<ProductionRef,{predictions:[],recall:[]}>,
  "java.alias@1": { predictions: [], recall: [] },
  "java.snapshot@1": { predictions: [], recall: [] },
  "java.publish@1": { predictions: [], recall: [] },
  "java.reserve@1": { predictions: [], recall: [] },

  [springRef]: { predictions: [], recall: [] },
  [lldRef]: { predictions: [], recall: [] },
  [hldRef]: { predictions: [], recall: [] },
  [devopsRef]: { predictions: [], recall: [] },
  [locksRef]: { predictions: [], recall: [] },
  [isolationRef]: { predictions: isolationScenarios, recall: [] },
  [ticketRef]: { predictions: ["double-confirmation"], recall: ["invitation"] },
  [indexRef]: { predictions: ["separator-child", "next-leaf"], recall: [] },
  [jvmRef]: {
    predictions: ["after-return-pinned", "after-return-local"],
    recall: [],
  },
  [networkRef]: {
    predictions: [
      "dns-cold",
      "dns-warm",
      "dns-missing",
      "transport-protection",
    ],
    recall: ["order", "roles", "faster", "diagnose", "interview"],
  },
} as const;

export function isEpisodeRef(value: unknown): value is EpisodeRef {
  return typeof value === "string" && Object.hasOwn(editions, value);
}
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const only = (row: Record<string, unknown>, keys: string[]) =>
  Object.keys(row).every((key) => keys.includes(key));
const uuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
const iso = (value: unknown): value is string =>
  typeof value === "string" &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString() === value;
const includes = (values: readonly string[], value: unknown): value is string =>
  typeof value === "string" && values.includes(value);

export function validPosition(
  ref: EpisodeRef,
  value: unknown,
): value is Position {
  if (!object(value) || !only(value, ["scene", "scenario", "frame"]))
    return false;
  const { scene, scenario, frame } = value;
  if (isLab(ref)||ref===mixedRef || isPilotRef(ref) || ref === locksRef || ref === springRef || ref === lldRef || ref === hldRef || ref === devopsRef) return false;
  if (ref === isolationRef)
    return scene === "trace" && includes(isolationScenarios, scenario) && includes(isolationFrames, frame);
  if (ref === indexRef)
    return (
      isIndexQuery(scenario) &&
      (scene === "table"
        ? includes(scanFrames, frame)
        : scene === "index" && includes(treeFrames(scenario), frame))
    );
  if (ref === jvmRef)
    return (
      scene === "trace" &&
      (scenario === "local" || scenario === "pinned") &&
      includes(heapFrames, frame)
    );
  if (ref === ticketRef)
    return (
      includes(ticketScenes, scene) &&
      (scenario === "A" || scenario === "B") &&
      (scene === "race" || scene === "repair"
        ? includes(ticketFrames, frame)
        : frame === "start")
    );
  if (scenario !== "cold" && scenario !== "warm" && scenario !== "missing")
    return false;
  return (
    (scene === "opening" && frame === "url") ||
    ((scene === "trace" || scene === "recall") &&
      includes(networkFrames[scenario], frame))
  );
}
export function canFinish(ref: EpisodeRef, position: Position) {
  if (isLab(ref)||ref===mixedRef || isPilotRef(ref) || ref === locksRef || ref === springRef || ref === lldRef || ref === hldRef || ref === devopsRef) return false;
  if (ref === isolationRef) return position.frame === "fresh";
  if (ref === indexRef) return position.frame === "result";
  if (ref === jvmRef) return position.frame === "evict";
  return ref === ticketRef
    ? position.scene === "field-card" || position.scene === "recall"
    : position.scene === "recall" ||
        (position.scene === "trace" &&
          (position.frame === "render" || position.frame === "failed"));
}
import { caseVersion, type Stage } from "./assessmentPolicy.js";

export type Change = {
  position?: Position | null;
  finish?: true;
  prediction?: { id: string; choice: number };
  recall?: Record<string, string>;
  revealRecall?: true;
  visual?: RecallAction;
  transfer?: { stage: Stage; caseVersion?: 2; first?: Prediction; after?: number };
};
export type Write = {
  expected: string | null;
  operation: string;
  change: Change;
};
export type Progress = {
  _id: EpisodeRef;
  revision: string;
  fingerprint: string;
  updatedAt: string;
  position: Position | null;
  completedAt?: string;
  predictions: Record<string, { choice: number; at: string }>;
  recall: Record<string, string>;
  recallExposedAt?: string;
  visual?: VisualRecall;
  pilot?: Pilot;
  mixed?: Deck;
  lab?: Work;
};
function choice(value: unknown) {
  return value === 0 || value === 1 || value === 2;
}
function validPrediction(row: unknown) {
  return object(row) && only(row, ["prediction","mechanism","explanation","assisted","before"]) &&
    choice(row.prediction) && choice(row.mechanism) && choice(row.before) &&
    typeof row.assisted === "boolean" && typeof row.explanation === "string" &&
    row.explanation.trim().length > 0 && row.explanation.length <= 1600;
}
function validRecall(ref: EpisodeRef, value: unknown) {
  return (
    object(value) &&
    Object.entries(value).every(
      ([key, body]) =>
        includes(editions[ref].recall, key) &&
        typeof body === "string" &&
        body.length <= 2200,
    )
  );
}
export function validWrite(ref: EpisodeRef, value: unknown): value is Write {
  if (
    !object(value) ||
    !only(value, ["expected", "operation", "change"]) ||
    !uuid(value.operation) ||
    !(value.expected === null || uuid(value.expected)) ||
    value.operation === value.expected ||
    !object(value.change)
  )
    return false;
  if(isLab(ref)||ref===mixedRef)return false;
  const change = value.change;
  if (isPilotRef(ref)) {
    const entry = change.transfer;
    return only(change, ["transfer"]) && object(entry) &&
      (entry.stage === "initial" || entry.stage === "delayed" || entry.stage==="repair" && !!repairTopic(ref) ||
        (entry.stage==="reassessment" || entry.stage==="retention") && !!caseVersion(ref,entry.stage)) &&
      ((only(entry, ["stage","first","caseVersion"]) &&
         (entry.caseVersion === undefined || entry.caseVersion === caseVersion(ref,entry.stage)) && validPrediction(entry.first)) ||
       (only(entry, ["stage","after"]) && choice(entry.after)));
  }
  if (Object.hasOwn(change, "visual")) {
    const edition = recallEdition(ref);
    return (
      !!edition &&
      only(change, ["visual"]) &&
      validAction(change.visual, edition)
    );
  }
  if (
    !Object.keys(change).length ||
    !only(change, [
      "position",
      "finish",
      "prediction",
      "recall",
      "revealRecall",
    ])
  )
    return false;
  const selection = change.prediction;
  return (
    (change.position === undefined ||
      change.position === null ||
      validPosition(ref, change.position)) &&
    (change.finish === undefined ||
      (change.finish === true &&
        validPosition(ref, change.position) &&
        canFinish(ref, change.position))) &&
    (change.recall === undefined || validRecall(ref, change.recall)) &&
    (change.revealRecall === undefined || change.revealRecall === true) &&
    (selection === undefined ||
      (object(selection) &&
        only(selection, ["id", "choice"]) &&
        includes(editions[ref].predictions, selection.id) &&
        choice(selection.choice)))
  );
}
export function validProgress(value: unknown): value is Progress {
  if (
    !object(value) ||
    !only(value, [
      "_id",
      "revision",
      "fingerprint",
      "updatedAt",
      "position",
      "completedAt",
      "predictions",
      "recall",
      "recallExposedAt",
      "visual",
      "pilot",
      "mixed",
      "lab",
    ]) ||
    !isEpisodeRef(value._id) ||
    !uuid(value.revision) ||
    typeof value.fingerprint !== "string" ||
    !/^[a-f0-9]{64}$/.test(value.fingerprint) ||
    !iso(value.updatedAt) ||
    !(value.position === null || validPosition(value._id, value.position)) ||
    !object(value.predictions) ||
    !validRecall(value._id, value.recall)
  )
    return false;
  const { _id, updatedAt } = value;
  if(isLab(_id))return value.visual===undefined&&value.pilot===undefined&&value.mixed===undefined&&
    value.completedAt===undefined&&value.recallExposedAt===undefined&&!Object.keys(value.predictions).length&&validWork(value.lab,updatedAt,investigation(labOf(_id)??""));
  if(value.lab!==undefined)return false;
  if(_id===mixedRef)return value.visual===undefined && value.pilot===undefined &&
    value.completedAt===undefined && value.recallExposedAt===undefined && !Object.keys(value.predictions).length &&
    validDeck(value.mixed,updatedAt);
  if(value.mixed!==undefined)return false;
  if (isPilotRef(_id)) {
    const data = value.pilot;
    function validAttempt(item: unknown, stage: Stage): item is Attempt {
      return object(item) && only(item, ["first","at","after","caseVersion"]) &&
        (item.caseVersion === undefined || item.caseVersion === caseVersion(_id,stage)) && validPrediction(item.first) &&
        iso(item.at) && item.at <= String(updatedAt) && (item.after === undefined || choice(item.after));
    }
    return value.visual === undefined && value.completedAt === undefined &&
      value.recallExposedAt === undefined && !Object.keys(value.predictions).length &&
      object(data) && only(data, ["initial","delayed","repair","reassessment","retention"]) && validAttempt(data.initial,"initial") &&
      (data.repair===undefined || (!!repairTopic(_id) && validAttempt(data.repair,"repair") && data.repair.at>=data.initial.at)) &&
      (data.delayed === undefined || (validAttempt(data.delayed,"delayed") &&
        Date.parse(data.delayed.at) >= Date.parse(data.initial.at) + delay &&
        (!data.repair || data.repair.at>=data.delayed.at || Date.parse(data.delayed.at)>=Date.parse(data.repair.at)+delay))) &&
      (data.reassessment === undefined || (validAttempt(data.reassessment,"reassessment") &&
        data.reassessment.caseVersion===2 && validAttempt(data.repair,"repair") && validAttempt(data.delayed,"delayed") &&
        Date.parse(data.reassessment.at) >= Math.max(Date.parse(data.repair.at),Date.parse(data.delayed.at)) + 86400000)) &&
      (data.retention === undefined || (validAttempt(data.retention,"retention") && data.retention.caseVersion===2 &&
        validAttempt(data.reassessment,"reassessment") && Date.parse(data.retention.at)>=Date.parse(data.reassessment.at)+delay));
  }
  if (value.pilot !== undefined) return false;
  const edition = recallEdition(_id);
  const earlier = (at: unknown) => iso(at) && at <= updatedAt;
  return (
    (value.visual === undefined ||
      (!!edition && validVisual(value.visual, updatedAt, edition))) &&
    (value.completedAt === undefined || earlier(value.completedAt)) &&
    (value.recallExposedAt === undefined || earlier(value.recallExposedAt)) &&
    Object.entries(value.predictions).every(
      ([key, row]) =>
        includes(editions[_id].predictions, key) &&
        object(row) &&
        only(row, ["choice", "at"]) &&
        choice(row.choice) &&
        earlier(row.at),
    )
  );
}

export type RecallEpisode = Exclude<EpisodeRef, LabRef | typeof ticketRef | TransferRef | typeof mixedRef>;
const recallEditions = {
  [networkRef]: visualEdition,
  [jvmRef]: jvmVisualEdition,
  [indexRef]: indexVisualEdition,
  [isolationRef]: isolationVisualEdition,
  [locksRef]: locksVisualEdition,
  [springRef]: springVisualEdition,
  [lldRef]: lldVisualEdition,
  [hldRef]: hldVisualEdition,
  [devopsRef]: devopsVisualEdition,
} as const;
export function recallEdition(ref: EpisodeRef) {
  return isLab(ref)||ref===mixedRef || isPilotRef(ref) || ref === ticketRef ? undefined : recallEditions[ref];
}
