import { javaEqualityRef } from "./identity.js";
import type { Level, StepKind } from "./journey.js";

export const keyLabEdition="request-keys@1";
export const labPath="#learn/topic/java:equality/lab/";
export const keyTasks = [
  ["build","Repair the retry store","build","coding","practical"],
  ["solo","Build a regional importer","build","coding","advanced"],
  ["missing","A cached miss","absence","prediction","foundation"],
  ["defaults","An explicit null","absence","theory","practical"],
  ["remove","Clean up expired sessions","iteration","debugging","practical"],
  ["touch","A read changes the order","iteration","debugging","advanced"],
  ["capacity","Size a batch index","cost","application","practical"],
  ["bins","Investigate a hot bucket","cost","theory","advanced"],
  ["range","Select a time index","choice","application","practical"],
  ["race","Claim a request concurrently","choice","application","advanced"],
  ["objects","Two scanned tickets","compare-identity","prediction","foundation"],
  ["arrays","Tokens containing arrays","compare-identity","prediction","practical"],
  ["fold","Case-insensitive handles","hash-contract","debugging","practical"],
  ["overload","The missing override","hash-contract","debugging","practical"],
  ["replace","Replace a stock count","collision-invoices","prediction","foundation"],
  ["delete","Delete a colliding route","collision-invoices","prediction","practical"],
  ["snapshot","A changing list of stops","debug-customer","debugging","practical"],
  ["rename","Re-key a renamed user","debug-customer","debugging","advanced"],
  ["period","Reused sequence numbers","record-scenario","application","practical"],
  ["migrate","Merge two ID schemes","record-scenario","application","advanced"],
  ["claim","Fresh check · Pending invoices","flow.keys@1","assessment","practical"],
  ["adjust","Fresh check · Inventory corrections","flow.keys@1","assessment","advanced"],
  ["recall","Seven-day check · Reconcile shipments","flow.keys@1","assessment","advanced"],
] as const satisfies readonly (readonly [string,string,string,StepKind,Level])[];
export type TaskId=typeof keyTasks[number][0];
export const keyTask=(id:unknown)=>keyTasks.find(t=>t[0]===id);
export const labFamily=(group:string)=>group==="flow.keys@1" ? group :
  (["build","absence","iteration","cost","choice"].includes(group) ? keyLabEdition : javaEqualityRef)+"/"+group;
export const labQuestion=(id:TaskId)=>labFamily(keyTask(id)![2])+"/"+id;
export const checks=["Separate equal keys","Unequal hash collision","Tenant isolation","First receipt survives retry","Display name edit","Invalid input"];
export const regionalChecks=["Canonical ID across case","Separate regions","Tenant isolation","Preserve leading zeroes","First row wins","Invalid input"];
export const buildTests=(id:TaskId)=>id==="solo"?regionalChecks:checks;
export const executionFor=(id:"build"|"solo")=>({
  runtime:"java21",fixtureEdition:keyLabEdition+"/"+id,tests:[...buildTests(id)],
  entry:"Main.java",command:"java Main.java",mode:"external-report" as const,
});
export const reusedKeys={
  "q1ebfsaj":{exercise:"hash-contract",seed:0,label:"Equal keys, different hashes"},
  "qv5o2hx":{exercise:"collision-invoices",seed:2,label:"Invoice collisions · seed 2"},
} as const;

export type ResponseKind="hint"|"reveal"|"answer"|"report";
export type KeyInput={id:TaskId;operationId:string;kind:ResponseKind;choice?:number;reason?:number;text?:string;help?:boolean;result?:"passed"|"failed"|"not-run";log?:string};
export type KeyEvent=KeyInput & {at:string;verdict:"hint"|"revealed"|"reported"|"miss"|"assisted"|"repeat"|"independent";matched?:boolean};
export type KeyView={
  version:number; prompt:string; options?:string[]; reasons?:string[]; code?:string; defect?:string;
  hints:string[]; history:KeyEvent[]; feedback?:string; solution?:string; correction?:string;
  next?:TaskId; exhausted:boolean; prerequisite?:string; locked?:string; due?:string;
};
