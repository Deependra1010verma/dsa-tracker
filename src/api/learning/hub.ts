import type {SqlAttempt} from "./sql.js";
import type { Level } from "./journey.js";

export type Item = {
  id:string; family:string; topic:string; title:string; kind:string; level:Level;
  variation:string; minutes:number; route:string; roles:string[];
  engine:"frontend"|"delivery"|"architecture"|"pattern"|"systems"|"spring"|"orm"|"sql"|"foundation"|"java-practical"|"lesson"|"career"|"interview"|"key"|"transfer"|"engineering"|"decision"|"external"|"visual"|"episode";
  aliases?:string[]; prerequisites?:string[]; company?:import("./questions.js").CompanySource;
};
export type Entry = {source:string; at?:string; outcome:string; label:string; confidence?:string; response?:string; explanation?:string; counted:boolean};
export type Status = {
  count:number; last?:string; outcome?:string; confidence?:string; weak?:boolean; exhausted?:boolean; incorrect?:boolean; seen?:boolean;
  independent?:boolean; held?:boolean; due?:string; review?:string; lock?:string; resume?:string; fresh?:string;
};
export type Mark = {id:string; star:boolean; note:string; mistake:string};
export type Run = {ids:string[]; index:number; skipped:string[]; paused:boolean; start:string};
export type Hub = {postgres?:string[];code?:string[];_id:"bank";version:string; focus?:string; marks:Mark[]; sql?:SqlAttempt[]; run?:Run};
export type Summary = {
  state:Hub|null; status:Record<string,Status>; complete:string[]; unmapped:number; now:number;
};
export type Command =
  | {action:"sql";id:string;answer:string;operation:string}
  | {action:"mark";mark:Mark}
  | {action:"focus";id:string}
  | {action:"start";ids:string[]}
  | {action:"pause"|"resume"|"next"|"skip"};
export const sessionLimit=30;
export function pickQuestions(items:Item[],status:Summary["status"],limit:number,budget:number,variants:boolean) {
  const chosen:Item[]=[];
  const families=new Set<string>();
  let minutes=0;
  for(const item of items) {
    if (chosen.length>=limit) break;
    if (status[item.id]?.lock || ["interview","episode"].includes(item.engine) ||
      (!variants && families.has(item.family)) || minutes+item.minutes>budget) continue;
    chosen.push(item);
    families.add(item.family);
    minutes+=item.minutes;
  }
  return {chosen,minutes};
}
