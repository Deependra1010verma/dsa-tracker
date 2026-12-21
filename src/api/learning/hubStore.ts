import {validDb} from "../postgres/records.js";
import {validStoredBooks} from "../execution/records.js";
import {completeBoard} from "./board.js";
import {completeReport} from "./systemsCases.js";
import mongoose from "mongoose";
import {randomUUID} from "node:crypto";
import {validPreferenceVersion as uuid} from "../studyPreferences.js";
import {inventory} from "./practiceCatalog.js";
import {sessionLimit,type Hub,type Mark,type Run,type Command} from "./hub.js";

export const HubModel=mongoose.model<Hub>("PracticeHub",new mongoose.Schema<Hub>({
  _id:String,version:String,focus:String,postgres:{type:[mongoose.Schema.Types.Mixed],default:undefined},code:{type:[mongoose.Schema.Types.Mixed],default:undefined},sql:{type:[mongoose.Schema.Types.Mixed],default:undefined},marks:[mongoose.Schema.Types.Mixed],run:mongoose.Schema.Types.Mixed,
},{versionKey:false,strict:"throw"}));
export const memoryHub=new Map<string,Hub>();
const only=(obj:unknown,keys:string[])=>!!obj && typeof obj==="object" && !Array.isArray(obj) &&
  Object.keys(obj).every(key=>keys.includes(key));
function validMark(mark:Mark) {
  return only(mark,["id","star","note","mistake"]) && inventory.has(mark.id) && typeof mark.star==="boolean" &&
    typeof mark.note==="string" && mark.note.length<=1500 && typeof mark.mistake==="string" && mark.mistake.length<=320;
}
function validRun(run:Run) {
  return only(run,["ids","index","skipped","paused","start"]) && Array.isArray(run.ids) && !!run.ids.length &&
    run.ids.length<=sessionLimit && new Set(run.ids).size===run.ids.length && run.ids.every(id=>inventory.has(id)) &&
    Number.isInteger(run.index) && run.index>=0 && run.index<=run.ids.length && Array.isArray(run.skipped) &&
    new Set(run.skipped).size===run.skipped.length && run.skipped.every(id=>run.ids.slice(0,run.index).includes(id)) &&
    typeof run.paused==="boolean" && typeof run.start==="string" && Number.isFinite(Date.parse(run.start)) &&
    new Date(run.start).toISOString()===run.start;
}
function validSql(rows:Hub["sql"]) {
  return rows===undefined || (Array.isArray(rows) && rows.length>0 && rows.length<=500 &&
    rows.every(r=>only(r,["id","operation","at","answer"]) && ["sql","orm","spring","systems","pattern","architecture","frontend","delivery"].includes(inventory.get(r.id)?.engine??"") &&
      uuid(r.operation) && typeof r.answer==="string" && !!r.answer.trim() && r.answer.length<=4000 && (!r.id.startsWith("arch-") || !r.id.endsWith("/write") || completeBoard(r.answer)) &&
      typeof r.at==="string" && Number.isFinite(Date.parse(r.at)) && new Date(r.at).toISOString()===r.at) &&
    new Set(rows.map(r=>r.operation)).size===rows.length);
}
export function validHub(row:Hub) {
  return only(row,["_id","version","focus","marks","run","sql","code","postgres"]) && validDb(row.postgres) && validStoredBooks(row.code) && validSql(row.sql) && row._id==="bank" && uuid(row.version) &&
    (row.focus===undefined || inventory.has(row.focus)) && Array.isArray(row.marks) && row.marks.every(validMark) &&
    new Set(row.marks.map(m=>m.id)).size===row.marks.length && (row.run===undefined || validRun(row.run));
}
export function changeHub(row:Hub|null,cmd:Command,now=new Date()):Hub|undefined {
  const next:Hub={_id:"bank",marks:[],...row,version:randomUUID()};
  const run=row?.run;
  if(cmd?.action==="sql") {
    if(typeof cmd.id==="string" && cmd.id.startsWith("systems-") && cmd.id.endsWith("/debug") && (typeof cmd.answer!=="string" || !completeReport(cmd.answer))) return;
    next.sql=[...(row?.sql??[]),{id:cmd.id,operation:cmd.operation,answer:cmd.answer,at:now.toISOString()}];
    next.focus=cmd.id;
  } else if (cmd?.action==="mark" && validMark(cmd.mark)) {
    const {id,note,star,mistake}=cmd.mark;
    next.marks=next.marks.filter(m=>m.id!==id);
    if(star || note.trim() || mistake.trim()) next.marks.push({id,note,star,mistake});
  } else if (cmd?.action==="focus" && inventory.has(cmd.id)) next.focus=cmd.id;
  else if(cmd?.action==="start" && (!run || run.index===run.ids.length)) {
    next.run={ids:cmd.ids,index:0,paused:false,start:now.toISOString(),skipped:[]};
  } else if(run && run.index<run.ids.length) {
    if(cmd?.action==="resume" || cmd?.action==="pause") next.run={...run,paused:cmd.action==="pause"};
    else if(!run.paused && (cmd?.action==="next" || cmd?.action==="skip"))
      next.run={...run,index:run.index+1,skipped:cmd.action==="skip"?[...run.skipped,run.ids[run.index]]:run.skipped};
    else return;
  } else return;
  return validHub(next)?next:undefined;
}
export async function loadHub(memory:boolean):Promise<Hub|null> {
  return memory?memoryHub.get("bank")??null:HubModel.findById("bank").lean<Hub>();
}
export async function commitHub(memory:boolean,expected:string|null,next:Hub) {
  if(memory) {
    if((memoryHub.get("bank")?.version??null)!==expected) return false;
    memoryHub.set("bank",next);
    return true;
  }
  if(expected) return !!(await HubModel.replaceOne({_id:"bank",version:expected},next)).matchedCount;
  try {await HubModel.create(next);return true;}
  catch(e) {if ((e as {code?:number}).code===11000) return false;throw e;}
}
