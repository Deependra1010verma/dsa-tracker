import {javaTopics} from "../knowledge/catalog.js";
import type {LearningReference} from "./identity.js";
import {workFor} from "./javaWork.js";

// Attribute only a known exercise, never infer which concept launched a broad chapter.
export const focus:Record<string,string[]> = {
  "java:stores":[],
  "java:framing":[],
  "java:filecommit":[],
  "java:jupiter":[],
  "java:doubles":[],
  "java:incident":[],
  "java:heaplab":[],
  "java:capacity":[],
  "java:receiptbatch":[],
  "java:types":["primitive-copy","wrapper-equality"],
  "java:scope":["block-scope","unassigned-local"],
  "java:method-calls":["method-variant","overload-selection"],
  "java:null":["nullable-unboxing"],
  "java:string-building":["buffer-snapshot"],
  "java:optional":["optional-variant","absence-pipeline"],
  "java:resources":["close-variant","owned-leak"],
  "java:class-loading":["initialization-variant"],
  "java:atomicity":["increment-variant"],
  "java:cancellation":["cancellation-variant","timeout-is-observation"],
  "oop:classes":["class-fields"],
  "oop:constructors":["constructor-shadow","compact-constructor"],
  "oop:encapsulation":["private-access","shared-record-element"],
  "oop:object-contracts":["record-equality"],
  "oop:interfaces":["default-conflict"],
  "oop:inheritance":["class-precedence"],
  "oop:dispatch":["constructor-dispatch"],
  "oop:abstract-types":[],
  "oop:enum-models":["state-edges","wire-code"],
  "oop:dependency-direction":[],
  "oop:behavior-refactor":[],
  "oop:model-interview":[],
};
export function exerciseTopic(ref:LearningReference,id:string) {
  return workFor(ref,id)?.topic ?? Object.keys(focus).find(topic=>focus[topic].includes(id)) ?? javaTopics[ref];
}
