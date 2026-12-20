// Existing Interview Lab keys are durable. A topic can own one external/v1 round.
export const machineIndex = [
  {"key":"lld:responsibilities","title":"Library desk","minutes":45},
  {"key":"lld:decorator","title":"Audit logger","minutes":45},
  {"key":"lld:value-objects","title":"Shopping cart","minutes":45},
  {"key":"lld:state","title":"Task board","minutes":45},
  {"key":"lld:uml","title":"Accessible parking","minutes":60},
  {"key":"lld:errors","title":"Vending machine","minutes":60},
  {"key":"lld:commands","title":"ATM cash drawer","minutes":60},
  {"key":"lld:strategy","title":"Expense sharing","minutes":60},
  {"key":"lld:observer","title":"Notification dispatch","minutes":90},
  {"key":"lld:repository","title":"In-memory file system","minutes":90},
  {"key":"lld:testing","title":"Two-level LRU cache","minutes":90},
  {"key":"lld:scheduler","title":"Elevator dispatch","minutes":90},
  {"key":"lld:concurrency","title":"Group ticket booking","minutes":120},
  {"key":"lld:boundaries","title":"Ride allocation","minutes":120},
  {"key":"lld:refactoring","title":"Kitchen order workflow","minutes":120},
  {"key":"lld:lld-interview","title":"Per-client rate limiter","minutes":120},
  {key:"lld:requirements",title:"Field kit reservations",minutes:120},
  {key:"lld:reservation",title:"Equipment holds",minutes:90}
];
export const machineFor=(key:string)=>machineIndex.find(m=>m.key===key);
