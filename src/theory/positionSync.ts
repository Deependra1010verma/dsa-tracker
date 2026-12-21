import { useSyncExternalStore } from "react";
import type { Place } from "../api/learning/position";
import { api, ApiError } from "../utils/storageUtils";
import { draftSlot, localKey, readLocal, writeLocal } from "../utils/drafts";

export type Cursor = Place & { title:string };
export type Snapshot = { version:string|null; position:Cursor|null };
type Pending = { expected:string|null; cursor:Cursor; needsChoice?:boolean };
type Issue = "offline" | "conflict" | "unavailable" | "local";
const path = "/api/continuation";
const listeners = new Set<()=>void>();
const subscribe = (fn:()=>void) => { listeners.add(fn); return ()=>{listeners.delete(fn);}; };
let serial=0;
function notify() {
  serial++;
  for (const fn of listeners) fn();
}
export function usePositionChanges() {
  useSyncExternalStore(subscribe,()=>serial);
}
const legacyKey = () => localKey("learning-position-v1");
function place({hash,chapter,returnHash,returnChapter,attempt}:Cursor):Place {
  return {hash,chapter,returnHash,returnChapter,attempt};
}
function same(a?:Cursor|null,b?:Cursor|null) {
  return !!a && !!b && JSON.stringify(place(a))===JSON.stringify(place(b));
}

// Each page has a separate outbox. A failed request remains recoverable across restarts.
// The expected version travels with the queued change, never with the last network read.
class PositionSync {
  readonly slot=draftSlot("course-position");
  pending=readLocal<Pending>(this.slot);
  cursor=this.pending?.cursor ?? readLocal<Cursor>(legacyKey());
  remote:Snapshot={version:null,position:null};
  issue?:Issue;
  ready=false;
  private initial=location.hash;
  private hasRemote=false;
  private timer?:ReturnType<typeof setTimeout>;
  private sending=false;
  private reading=false;
  generation=0;
  private readonly controller=new AbortController();
  private readonly options:RequestInit;
  constructor(readonly scope:string) {
    this.options={signal:this.controller.signal,headers:{"x-careeros-draft-scope":scope}};
  }
  close() {
    clearTimeout(this.timer);
    this.controller.abort();
  }
  leaveInitial() {this.initial="";}
  private persist() {
    const durable=writeLocal(this.slot,this.pending);
    if (!writeLocal(legacyKey(),this.cursor) || !durable) this.issue="local";
    notify();
  }
  receive(data:Snapshot) {
    if (this.controller.signal.aborted || this.sending) return;
    this.ready=true;
    this.remote=data;
    this.hasRemote=true;
    this.issue=undefined;
    if (this.pending && same(this.pending.cursor,data.position)) this.pending=undefined;
    if (this.pending) {
      if (this.pending.needsChoice || data.version!==this.pending.expected) this.issue="conflict";
      else this.schedule();
    } else if (data.position) {
      this.cursor=data.position;
    } else if (data.version) {
      this.cursor=undefined;
      this.issue="unavailable";
    }
    this.persist();
  }
  async refresh() {
    if (this.sending || this.reading || this.controller.signal.aborted) return;
    this.reading=true;
    const generation=this.generation;
    try {
      const data=await api<Snapshot>(path,this.options);
      if (generation===this.generation) this.receive(data);
    } catch {
      if (!this.controller.signal.aborted) {
        this.ready=true;
        this.issue="offline";
        notify();
      }
    } finally {this.reading=false;}
  }
  adoptLegacy(cursor:Cursor) {
    if (this.hasRemote && !this.remote.version && !this.pending) this.change(cursor);
  }
  change(cursor:Cursor) {
    if (same(cursor,this.cursor) && (this.pending || same(cursor,this.remote.position))) return;
    if (this.initial===cursor.hash && this.remote.position && this.remote.position.hash!==cursor.hash && !this.pending)
      this.issue="conflict";
    this.initial="";
    this.cursor=cursor;
    this.pending={expected:this.pending ? this.pending.expected : this.remote.version,cursor,needsChoice:this.issue==="conflict"};
    if (this.issue==="unavailable") this.issue=undefined;
    this.persist();
    this.schedule();
  }
  private schedule() {
    clearTimeout(this.timer);
    if (this.issue==="conflict" || this.sending || !this.ready) return;
    this.timer=setTimeout(()=>void this.flush(),350);
  }
  private inFlight?:Promise<void>;
  flush() {
    if(this.inFlight)return this.inFlight;
    this.inFlight=this.send().finally(()=>{this.inFlight=undefined});
    return this.inFlight;
  }
  private async send() {
    const work=this.pending;
    if (!work || !this.ready || this.sending || this.reading || this.issue==="conflict" || this.controller.signal.aborted) return;
    this.sending=true;
    this.generation++;
    let stale=false;
    try {
      const result=await api<Snapshot>(path,{...this.options,method:"PUT",keepalive:true,
        body:JSON.stringify({expected:work.expected,place:place(work.cursor)})});
      if (this.controller.signal.aborted) return;
      this.remote=result;
      this.hasRemote=true;
      this.issue=undefined;
      this.pending=this.pending===work ? undefined : {expected:result.version,cursor:this.cursor!};
      this.persist();
    } catch (e) {
      if (this.controller.signal.aborted) return;
      stale=e instanceof ApiError && e.status===409;
      if (!stale) {
        this.issue=e instanceof ApiError && e.status===400 ? "unavailable" : "offline";
        notify();
      }
    } finally {this.sending=false;}
    if (stale) await this.refresh();
    else if (!this.issue && this.pending) this.schedule();
  }
  choose(local:boolean) {
    this.issue=undefined;
    if (local && this.cursor) {
      this.pending={expected:this.remote.version,cursor:this.cursor};
      this.schedule();
    } else {
      this.pending=undefined;
      this.cursor=this.remote.position ?? undefined;
      if (this.cursor && location.hash!==this.cursor.hash) location.replace(this.cursor.hash);
    }
    this.persist();
  }
}
let client:PositionSync|undefined;
export function beginPositionSync(scope:string) {
  if (client?.scope===scope) return;
  endPositionSync();
  if (scope) client=new PositionSync(scope);
}
export function endPositionSync() {
  client?.close();
  client=undefined;
}
export const syncState=()=>client;
export const devicePosition=()=>client ? client.cursor : readLocal<Cursor>(legacyKey());
export function setPosition(cursor:Cursor) {
  if (client) client.change(cursor);
  else writeLocal(legacyKey(),cursor);
}
export const usePositionReady=()=>useSyncExternalStore(subscribe,()=>client?.ready ?? true);
