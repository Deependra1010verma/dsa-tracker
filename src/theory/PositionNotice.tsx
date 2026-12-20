import { useEffect } from "react";
import { continuation, interviewPosition } from "./continuation";
import { type Cursor, endPositionSync, syncState, usePositionChanges } from "./positionSync";

function describe(cursor:Cursor) {
  const [, , , mode, step, seed]=cursor.hash.split("/");
  const interview=interviewPosition(cursor.hash);
  const activity=interview ? "Question "+(interview.index+1) :
    mode==="lab" ? "Key lab · "+step :
    mode==="Practice" && step ? step.replaceAll("-"," ")+" · seed "+seed :
    mode==="transfer" ? step==="repair"?"Fresh case":step==="delayed" ? "Follow-up" : "Independent check" :
    mode?.startsWith("spring-") ? mode.endsWith("-write")?"Spring practice":"Spring diagnosis" :
    mode==="design" ? "Design · call "+((cursor.chapter??0)%8+1) :
    mode==="incident" ? "Incident · event "+((cursor.chapter??0)+1) :
    mode==="request" ? "Request trace" :
    mode?.startsWith("orm-") ? mode.endsWith("-write")?"Hibernate practice":"Hibernate diagnosis" :
    mode?.startsWith("sql-") ? mode.endsWith("-write")?"SQL practice":"SQL diagnosis" :
    mode==="trace" || mode==="watch" ? mode+" · chapter "+((cursor.chapter ?? 0)+1) : mode;
  return [cursor.title,activity].filter(Boolean).join(" · ");
}
const sideActivity=/^#(engineering|knowledge|notes|career\/interviews)(\/|$)/;
const optionalStep=/^#learn\/(topic|lesson)\/[^?#]+\/(reference|Notes)$/;
// Record the immediate detour in this history entry before the target loads.
// Back, reload and copied deep links keep their native navigation behavior.
export function followSideActivity(event:React.MouseEvent) {
  if (!optionalStep.test(location.hash) || event.defaultPrevented || event.button ||
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link=(event.target as Element).closest("a");
  const target=link?.getAttribute("href");
  if (!target || link?.target || !sideActivity.test(target)) return;
  event.preventDefault();
  const fromLesson=location.hash;
  location.hash=target;
  history.replaceState({fromLesson},"");
}

export function PositionNotice({hash,learning,home}:{hash:string;learning:boolean;home:boolean}) {
  usePositionChanges();
  const client=syncState();
  const library=hash==="#learn" || hash==="#theory/curriculum" || hash==="#theory";
  const detour=sideActivity.test(hash);
  useEffect(()=>{
    if (!client) return;
    if ((learning || detour) && !client.ready || library && !client.pending) void client.refresh();
    if (!learning && client.pending && client.ready) void client.flush();
    const reconnect=()=>{if (client.pending || learning || home) void client.refresh();};
    const activate=()=>{if (!document.hidden && (library || home)) reconnect();};
    const flush=()=>{if (document.hidden) void client.flush();};
    const moved=()=>client.leaveInitial();
    window.addEventListener("hashchange",moved);
    window.addEventListener("online",reconnect);
    window.addEventListener("pagehide",flush);
    window.addEventListener("learning-signout",endPositionSync);
    document.addEventListener("visibilitychange",activate);
    document.addEventListener("visibilitychange",flush);
    return ()=>{
      window.removeEventListener("hashchange",moved);
      window.removeEventListener("online",reconnect);
      window.removeEventListener("pagehide",flush);
      window.removeEventListener("learning-signout",endPositionSync);
      document.removeEventListener("visibilitychange",activate);
      document.removeEventListener("visibilitychange",flush);
    };
  },[client,learning,home,library,detour]);
  const hubReturn=history.state?.hubReturn;
  if (!learning && !home && !detour && !hubReturn) return null;
  const cursor=continuation();
  const interview=hash.startsWith("#learn/interview/");
  const reference=hash.startsWith("#learn/lesson/") && optionalStep.test(hash);
  const from=history.state?.fromLesson;
  let back:string|undefined;
  if (detour && optionalStep.test(from)) back=from;
  else if (detour || reference || interview && !interviewPosition(cursor?.hash ?? "")) back=cursor?.hash;
  else if (location.hash===cursor?.hash || interview) back=cursor?.returnHash;
  return <>
    {client?.issue && <div className="position-notice" role="status">
      {client.issue==="conflict" ? <>
        Your place changed elsewhere. Drafts stay on this device.
        <button onClick={()=>client.choose(false)}>Use saved place{client.remote.position && " · "+describe(client.remote.position)}</button>
        <button onClick={()=>client.choose(true)}>Keep this place{cursor && " · "+describe(cursor)}</button>
      </> : client.issue==="unavailable" ? <>
        This step or edition is unavailable. <a href="#learn">Choose another lesson</a>
        {client.pending && <button onClick={()=>client.choose(false)}>Use saved place</button>}
      </> : <>
        {client.issue==="local" ? "Device storage unavailable. Keep this page open." :
          client.pending ? "Position saved on this device. Sync paused." : "Could not check your saved position."}
        <button onClick={()=>void client.refresh()}>Retry sync</button>
      </>}
    </div>}
    {typeof hubReturn==="string" && /^#practice(?:\?|$)/.test(hubReturn) ?
      <div className="session-return"><a href={hubReturn}>← Back to Practice</a></div> :
      back && back!==hash && <div className="session-return"><a href={back}>← Return to lesson</a></div>}
  </>;
}
