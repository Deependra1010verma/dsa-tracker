import { useEffect, useMemo, useState } from "react";
import { readLocal } from "../utils/drafts";

// Never put a competing response into the active form automatically. Each tab owns its slot.
export function DraftAlternatives({slot,current,field}:{slot:string;current:string;field:"answer"|"explanation"|"text"|"note"|"mistake"}) {
  const prefix=slot.slice(0,slot.lastIndexOf(":")+1);
  const [revision,refresh]=useState(0);
  useEffect(()=>{
    function changed(event:StorageEvent) {
      if (event.key?.startsWith(prefix)) refresh(n=>n+1);
    }
    window.addEventListener("storage",changed);
    return ()=>window.removeEventListener("storage",changed);
  },[prefix]);
  const others=useMemo(()=>{
    const values=new Set<string>();
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(prefix) || key===slot) continue;
        const value=readLocal<Record<string,string>>(key)?.[field];
        if (typeof value==="string" && value.trim()) values.add(value);
      }
    } catch {return [];}
    return [...values];
  },[slot,prefix,field,revision]).filter(value=>value!==current);
  return others.length ? <details className="java-details">
    <summary>Other drafts on this device ({others.length})</summary>
    <p>These responses are separate. Copy any text you want to keep before editing your answer.</p>
    {others.map((value,i)=><textarea key={i} readOnly aria-label={"Other draft "+(i+1)} rows={3}
      value={value} onFocus={e=>e.currentTarget.select()}/>)}
  </details> : null;
}
