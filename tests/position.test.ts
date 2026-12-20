import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {loadPosition,memoryPositions,positionFor,savePosition,snapshot,validPosition} from "../src/api/learning/position";
import {compareBackup,decodeBackup,makeBackup,type Rows} from "../src/api/backup";
import {journey} from "../src/api/learning/catalog";
import {stepLink} from "../src/theory/courseModel";

const trace={hash:"#learn/topic/java:equality/trace",chapter:2};
const exercise={hash:"#learn/topic/java:equality/Practice/collision-invoices/2",returnHash:trace.hash,returnChapter:2};
test("all course steps have resumable public identities, excluding external handoffs",()=>{
  for(const t of journey.topics.values()) for(const step of t.steps) {
    const hash=stepLink(t,step);
    if (hash.startsWith("#learn/topic/")) assert.ok(positionFor({hash}),hash);
  }
  for(const hash of [trace.hash+"/reference",trace.hash+"/delayed","#learn/topic/java:unknown/watch",
    "#learn/lesson/java-equality@2/Practice/collision-invoices/2","#learn/topic/java:equality/Practice/debug-customer/2",
    "#learn/topic/java:equality/Learn/999","javascript:alert(1)","#learn/topic/java:equality/Notes"]) assert.equal(positionFor({hash}),undefined,hash);
  for(const input of [{...trace,answer:"private"},{...trace,chapter:-1},{...exercise,chapter:2},
    {...trace,returnHash:trace.hash},{...exercise,returnHash:"#learn/topic/unknown"}]) assert.equal(positionFor(input),undefined);
});
test("concurrent tabs, duplicate retry and a lost receipt never regress the confirmed position",async()=>{
  memoryPositions.clear();
  const first=await savePosition(true,null,positionFor(trace)!);
  assert.ok(first);
  assert.deepEqual(await savePosition(true,null,positionFor(trace)!),first);
  const pair=await Promise.all([exercise,{hash:"#learn/topic/java:equality/quick"}].map(place=>savePosition(true,first.version,positionFor(place)!)));
  assert.equal(pair.filter(Boolean).length,1);
  assert.equal(await savePosition(true,first.version,first.position),undefined);
  const latest=await loadPosition(true);
  assert.deepEqual(latest,pair.find(Boolean));
  assert.equal(snapshot({...first,position:{...first.position,edition:"obsolete@0"}}).position,null);
});
test("v1–v5 snapshots preserve legacy shape and versioned continuation conflicts are non-destructive",()=>{
  const rows={topics:[],problems:[],notes:[],archives:[],activities:[],tutor:[],preferences:[],learning:[],interviews:[],theory:[]} as unknown as Rows;
  const record={_id:"course",version:randomUUID(),position:positionFor(exercise)};
  assert.ok(validPosition(record));
  const full={...rows,positions:[record]};
  for(const version of [1,2,3,4,5] as const){
    assert.deepEqual(decodeBackup(makeBackup(rows,"memory",{version}),"memory"),rows);
    if (version!==5) assert.throws(()=>makeBackup(full,"memory",{version}),/version 5/);
  }
  const file=makeBackup(full,"memory");
  assert.ok(file.features?.includes("learning-position-v1"));
  const decoded=decodeBackup(file,"memory");
  assert.deepEqual(decoded,full);
  assert.equal(compareBackup(rows,decoded).report.added,1);
  assert.equal(compareBackup(full,decoded).report.skipped,1);
  const newer={...rows,positions:[{...record,version:randomUUID(),position:positionFor(trace)}]};
  assert.equal(compareBackup(newer,decoded).report.conflictCount,1);
  assert.throws(()=>makeBackup({...rows,positions:[{...record,position:{...record.position,edition:"obsolete"}}]},"memory"));
});
