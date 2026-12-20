export const systemsCases = [
  {"id":"systems-os-processes@1","topic":"os:processes","title":"Budget two JVM workers","seed":"processes","type":"prediction"},
  {"id":"systems-os-threads@1","topic":"os:threads","title":"Bound native stacks","seed":"threads","type":"prediction"},
  {"id":"systems-os-syscalls@1","topic":"os:syscalls","title":"Trace a blocking read","seed":"syscalls","type":"application"},
  {"id":"systems-os-scheduling@1","topic":"os:scheduling","title":"Calculate a preemptive schedule","seed":"scheduling","type":"prediction"},
  {"id":"systems-os-context@1","topic":"os:context","title":"Measure dispatch cost","seed":"context","type":"prediction"},
  {"id":"systems-os-files@1","topic":"os:files","title":"Track descriptor lifetime","seed":"files","type":"coding"},
  {"id":"systems-os-filesystem@1","topic":"os:filesystem","title":"Authorize a log reader","seed":"filesystem","type":"application"},
  {"id":"systems-os-io@1","topic":"os:io","title":"Budget durable writes","seed":"io","type":"coding"},
  {"id":"systems-os-ipc@1","topic":"os:ipc","title":"Frame a stream","seed":"ipc","type":"coding"},
  {"id":"systems-os-signals@1","topic":"os:signals","title":"Drain a Linux worker","seed":"signals","type":"coding"},
  {"id":"systems-os-vm@1","topic":"os:vm","title":"Distinguish fragmentation","seed":"vm","type":"prediction"},
  {"id":"systems-os-paging@1","topic":"os:paging","title":"Translate a virtual address","seed":"paging","type":"prediction"},
  {"id":"systems-os-faults@1","topic":"os:faults","title":"Count page replacements","seed":"faults","type":"prediction"},
  {"id":"systems-os-memory-mapping@1","topic":"os:memory-mapping","title":"Measure a mapped scan","seed":"memory-mapping","type":"prediction"},
  {"id":"systems-os-sync@1","topic":"os:sync","title":"Protect a receipt counter","seed":"sync","type":"coding"},
  {"id":"systems-os-conditions@1","topic":"os:conditions","title":"Build a bounded handoff","seed":"conditions","type":"coding"},
  {"id":"systems-os-deadlock@1","topic":"os:deadlock","title":"Separate progress failures","seed":"deadlock","type":"application"},
  {"id":"systems-os-containers@1","topic":"os:containers","title":"Compute a CPU quota","seed":"containers","type":"prediction"},
  {"id":"systems-os-observability@1","topic":"os:observability","title":"Find a hot loop","seed":"observability","type":"prediction"},
  {"id":"systems-os-os-interview@1","topic":"os:os-interview","title":"Diagnose a stalled executor","seed":"os-interview","type":"application"},
  {"id":"systems-net-layers@1","topic":"net:layers","title":"Account for packet overhead","seed":"layers","type":"prediction"},
  {"id":"systems-net-url@1","topic":"net:url","title":"Predict a browser origin","seed":"url","type":"application"},
  {"id":"systems-net-dns@1","topic":"net:dns","title":"Resolve a cold service name","seed":"dns","type":"prediction"},
  {"id":"systems-net-dns-cache@1","topic":"net:dns-cache","title":"Calculate negative cache expiry","seed":"dns-cache","type":"prediction"},
  {"id":"systems-net-ip@1","topic":"net:ip","title":"Select the next hop","seed":"ip","type":"application"},
  {"id":"systems-net-cidr@1","topic":"net:cidr","title":"Split a service subnet","seed":"cidr","type":"prediction"},
  {"id":"systems-net-lan@1","topic":"net:lan","title":"Separate frame and packet addresses","seed":"lan","type":"application"},
  {"id":"systems-net-nat@1","topic":"net:nat","title":"Trace a translated flow","seed":"nat","type":"application"},
  {"id":"systems-net-transport@1","topic":"net:transport","title":"Choose a transport for telemetry","seed":"transport","type":"application"},
  {"id":"systems-net-tcp@1","topic":"net:tcp","title":"Account for sequence space","seed":"tcp","type":"prediction"},
  {"id":"systems-net-tcp-loss@1","topic":"net:tcp-loss","title":"Calculate the flight limit","seed":"tcp-loss","type":"prediction"},
  {"id":"systems-net-tls@1","topic":"net:tls","title":"Explain a secure connection","seed":"tls","type":"application"},
  {"id":"systems-net-http@1","topic":"net:http","title":"Design a session boundary","seed":"http","type":"coding"},
  {"id":"systems-net-http-cache@1","topic":"net:http-cache","title":"Revalidate a private receipt","seed":"http-cache","type":"prediction"},
  {"id":"systems-net-http-versions@1","topic":"net:http-versions","title":"Compare multiplexed streams","seed":"http-versions","type":"application"},
  {"id":"systems-net-proxies@1","topic":"net:proxies","title":"Locate an invalid upstream response","seed":"proxies","type":"application"},
  {"id":"systems-net-load-balancing@1","topic":"net:load-balancing","title":"Drain a backend safely","seed":"load-balancing","type":"prediction"},
  {"id":"systems-net-websocket@1","topic":"net:websocket","title":"Budget live updates","seed":"websocket","type":"prediction"},
  {"id":"systems-net-timeouts@1","topic":"net:timeouts","title":"Budget an upstream deadline","seed":"timeouts","type":"prediction"},
  {"id":"systems-net-net-interview@1","topic":"net:net-interview","title":"Trace a receipt end to end","seed":"net-interview","type":"prediction"}
] as const;

export const reportHeadings=["Observed evidence","Hypothesis and competing cause","Diagnosis","Correction and trade-off","Regression check"];
export const reportForm=reportHeadings.map(title=>"## "+title+"\n").join("\n");
export function completeReport(answer:string){
  const sections=answer.split(/^## /m);
  return reportHeadings.every(title=>sections.some(section=>section.startsWith(title+"\n") && section.slice(title.length).trim()));
}
