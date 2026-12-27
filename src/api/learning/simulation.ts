import {deliveryModes,deliveryInputs} from "./deliveryModes.js";
// Append modes only. Cursor stores a bounded numeric input, scenario and frame, never learner prose.
export const simulations:Record<string,string[]> = {
  ...deliveryModes,
  "os:scheduling":["FCFS","SJF","Round Robin","SRTF","Priority"],
  "os:faults":["FIFO","LRU","Optimal"],
  "os:paging":["TLB hit","Resident miss","Demand fault","Invalid page"],
  "os:sync":["Overlapping reads","Critical section"],
  "os:deadlock":["Inverted order","Ordered locks","Safe allocation","Unsafe allocation"],
  "net:dns":["Cold","Warm","Expired","Negative hit"],
  "net:tcp":["Delivered","Lost first range"],
  "net:net-interview":["Healthy","DNS failure","Refusal","Connect timeout","Drain B","No ready targets","Invalid response","Upstream timeout","CPU queue","Pool exhausted","Slow disk","Lost response","TLS identity mismatch","Stale HTTP variant","Backend commit after gateway timeout"]
};
for(const [to,from] of Object.entries({
  "os:context":"os:scheduling","os:threads":"os:sync","net:dns-cache":"net:dns",
  "net:tcp-loss":"net:tcp","net:load-balancing":"net:net-interview","net:http":"net:net-interview",
  "net:timeouts":"net:net-interview","os:os-interview":"net:net-interview"
})) simulations[to]=simulations[from];
export function modelFor(id:string){
  return Object.keys(simulations).find(k=>simulations[k]===simulations[id]);
}
// Preserve earlier no-prediction chapters. The largest payload is below 2^45.
const predictionStride=2**45;
export function encodeSimulation(input:string,scenario:number,index:number,prediction=0){
  return prediction*predictionStride+(Number("1"+input)*16+scenario)*64+index;
}
export function decodeSimulation(id:string,value:number){
  const prediction=Math.floor(value/predictionStride);
  if(prediction<0 || prediction>10)return;
  value%=predictionStride;
  const scenario=Math.floor(value/64)%16,index=value%64;
  const raw=String(Math.floor(value/1024)),input=raw.slice(1);
  if(id.startsWith("frontend:")){
    const max=/^frontend:(forms|api-recovery)$/.test(id)?7:3;
    if(Number.isSafeInteger(value) && raw==="1" && scenario<=max && index<=3 && prediction<=4)
      return {input,scenario,index,prediction};
    return;
  }
  const model=modelFor(id);
  if(!model || !Number.isSafeInteger(value) || !raw.startsWith("1") || !simulations[id][scenario])return;
  if(deliveryModes[model]){
    const [last,choices]=({
     "devops:ci":[9,4],"devops:image-security":[4,4],"devops:containers":[3,3],
     "devops:orchestration":[3,3],"devops:probes":[scenario<2?3:4,3],"devops:compute":[3,3],
     "devops:release":[3,5],"devops:networking":[4,5],"devops:cost":[3,2]
    } as Record<string,number[]>)[model];
    if(index>last || prediction>choices || (deliveryInputs[model]?!/^[1-9]?$/.test(input):input!==""))return;
    return {input,scenario,index,prediction};
  }
  if(model==="os:scheduling"?!/^(\d[1-9]){3}[1-9]$/.test(input):
    model==="os:faults"?!/^[0-9]{1,10}$/.test(input):input!=="")return;
  const bounds:Record<string,[number,number]>={
    "os:scheduling":[31,3],"os:faults":[input.length,input.length],
    "os:paging":[scenario===0?2:3,3],"os:sync":[4,3],"os:deadlock":[[4,7,3,2][scenario],2],
    "net:dns":[scenario===0||scenario===2?4:1,4],"net:tcp":[scenario?8:7,4],
    "net:net-interview":[[10,2,3,3,10,4,5,5,10,7,10,11,3,6,10][scenario],5]
  };
  const [last,choices]=bounds[model];
  if(index>last || prediction>choices)return;
  return {input,scenario,index,prediction};
}
