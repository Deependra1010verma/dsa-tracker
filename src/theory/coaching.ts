import { choices } from "./teachingChoices";
import { journey } from "../api/learning/catalog";
import { stories } from "./studio/stories";
import { javaConcepts } from "./java/pathContent";
import { systemsConcepts } from "./systems/content";
import { databaseConcepts } from "./database/content";
import { designConcepts } from "./design/content";
import { springConcepts } from "./spring/content";
import { devopsConcepts } from "./devops/content";
import { frontendConcepts } from "./frontend/content";

// These objectives have no narrated studio sequence. Keep the contrast tied to the worked example.
const bridges: Record<string, string> = {
  "java:reference-copy":
    "List ko method mein bheja toh reference ki copy gayi. add se purani list badlegi, parameter ko nayi list dene se caller ka variable nahin badlega.",
  "java:memory-model":
    "Worker ne flag likha, par reader ko kab dikhega? Volatile flag ki write aur uski subsequent read ke beech ordering milti hai. Do writes ki jodi atomic nahin ho jaati.",
  "java:atomicity":
    "Dono requests ne 9 padha aur dono ne 10 likha. Ek update kho gaya. Counter ke liye atomic increment, kai fields ke invariant ke liye ek lock socho.",
  "java:stores":
    "Object array ke reference ke peeche String array ho sakta hai. Integer store karoge toh runtime par actual component type check hoga.",
  "java:framing":
    "CSV mein quoted text ke andar bhi newline aa sakti hai. Puri file memory mein rakhne se pehle record limit aur parser ki strategy tay karo.",
  "java:filecommit":
    "Report ko seedha final path par likha toh reader ko aadhi file mil sakti hai. Pehle temporary file likho, phir atomic move ka support check karo.",
  "java:jupiter":
    "Pehla test balance badle toh doosra us par depend na kare. Har test ko apna starting data do aur boundary ke dono taraf check karo.",
  "java:doubles":
    "Fake clock se expiry ka test repeat ho sakta hai. Mock ke saath pass hua test actual database rollback prove nahin karta.",
  "java:incident":
    "Request slow hai toh sirf top frame mat dekho. Do thread dumps mein wahi wait aur lock owner dhoondo, phir request ID se logs milao.",
  "java:heaplab":
    "GC ke baad bhi cache se purane orders reachable hain toh memory kyun chhootegi? Root tak ka path dhoondo aur retention limit test karo.",
  "java:capacity":
    "Virtual threads se waiting sasti hoti hai. Pool mein das connections hain toh ek saath sau queries nahin chalengi. Queue time naapna zaroori hai.",
  "java:receiptbatch":
    "Batch beech mein ruka toh dobara kaunsi receipts likhoge? Stable reference ke saath amount milao aur conflict ko duplicate se alag rakho.",
  "oop:records":
    "Record ka field final hai par list ke elements badal sakte hain. List.copyOf se structure bachao, mutable items ke liye alag policy chahiye.",
  "hibernate:pool":
    "Request ne connection le kar remote call ka wait kiya toh doosri request line mein rukegi. Lease duration dekho, phir transaction chhota karo.",
};
const lessons = [
  ...javaConcepts,
  ...systemsConcepts,
  ...databaseConcepts,
  ...designConcepts,
  ...springConcepts,
  ...devopsConcepts,
  ...frontendConcepts,
];
const alternatives: Record<string, string> = {
  "java:types":
    "Copy a reference when two handlers should share a live cart. Snapshot its line items to preserve the price a customer accepted.",
  "java:scope":
    "A local retry counter resets on each call. Persist it by operation ID if retries must survive a worker restart.",
  "java:reference-copy":
    "An unmodifiable view still reflects changes to its source. Take a snapshot when a queued job needs the original values.",
  "java:equality":
    "Use a map for lookup by stable ID. If you need ordered range queries, a tree can trade lookup speed for ordering. Neither repairs a mutated key.",
  "oop:classes":
    "Keep balance changes behind account methods when the account owns the rule. Use a value object to carry a read-only statement.",
  "oop:object-contracts":
    "Use value equality for an invoice identifier. Identity comparison only answers whether both references designate one object.",
  "db:relational":
    "A foreign key prevents dangling customer IDs. A receipt may still need a historical address snapshot when the customer moves.",
  "db:transactions":
    "One local transaction can cover stock and a reservation row. A remote email cannot be rolled back with those writes. Queue it after a durable commit using an outbox.",
  "hibernate:associations":
    "Model relationships for updates that need entity identity. A flat DTO can serve a read-only list with fewer loaded objects.",
  "hibernate:fetch":
    "Fetch a bounded relation with a join. Batch reads when many children would multiply rows in the join.",
  "hibernate:n-plus-one":
    "Use a projection for a receipt summary. For a paged collection, page parent IDs first and fetch related data in a bounded second query.",
  "spring:transactions":
    "A proxied service method fits one atomic business operation. Programmatic transactions help isolate a short database change between remote calls.",
  "spring:resilience":
    "Use bounded retries for transient failures only when repeating the operation is safe. Reconcile an unknown charge before retrying.",
  "net:timeouts":
    "A short deadline releases callers sooner but can abort legitimate work. Propagate the remaining request budget to downstream calls.",
  "os:processes":
    "Threads share memory cheaply. Separate processes give stronger fault isolation at the cost of explicit communication.",
  "lld:requirements":
    "Capture a real rule in the model when multiple entry points must enforce it. Keep formatting decisions near the UI.",
  "hld:queues":
    "A queue absorbs bursts at the cost of lag and duplicate handling. A synchronous call is simpler when the caller needs an immediate decision.",
  "devops:git":
    "Revert a bad shared change with a new commit. Rewrite history only for private work whose old revisions nobody else depends on.",
  "frontend:closures":
    "Capture a snapshot when a click must use the displayed price. Read a current value when the callback must reflect later edits.",
};
const probes: Record<string, string> = {
  "java:types":
    "If both lists contain the same mutable line item, what can still change after a shallow copy?",
  "java:equality":
    "A customer updates their email. Which field would you choose for the key, and how would you test lookup after the edit?",
  "hibernate:n-plus-one":
    "Count statements for one receipt and then for fifty. What changes if the customer IDs repeat?",
  "spring:transactions":
    "Draw the call from the controller through the proxy. Which writes survive an exception caught inside the service?",
  "hld:queues":
    "The worker commits and crashes before acknowledging. What identifies the replay, and where does that identity live?",
  "frontend:state":
    "Two increments are queued before repaint. Which values come from the render and which come from the update queue?",
};
const bridgesTradeoffs: Record<string, string> = {
  "java:reference-copy":
    "Share the reference when changes must be visible. Take a defensive copy at an ownership boundary and check nested mutable values.",
  "java:memory-model":
    "Publish a single flag with volatile. Use locking when several fields must change together.",
  "java:atomicity":
    "An atomic counter handles a single increment. Use a critical section for a multi-field invariant.",
  "java:stores":
    "Use a typed list to catch incompatible writes at compile time. Arrays retain runtime component checks.",
  "java:framing":
    "Stream large inputs with record limits. Buffering is simpler for small, strictly bounded payloads.",
  "java:filecommit":
    "Prefer atomic replacement where supported. If unavailable, publish versioned files with an explicit ready marker.",
  "java:jupiter":
    "Use parameterized cases for one boundary rule. Separate tests make unrelated failure modes easier to diagnose.",
  "java:doubles":
    "A fake clock controls time. A real database is needed to check the transaction contract.",
  "java:incident":
    "A single dump is cheap but transient. Sample repeatedly before inferring a persistent wait.",
  "java:heaplab":
    "A histogram shows growth cheaply. A heap dump exposes retaining paths but can pause the process and contain sensitive data.",
  "java:capacity":
    "Virtual threads reduce waiting costs. Limit concurrent downstream calls separately to protect the pool.",
  "java:receiptbatch":
    "Per-item commits simplify retries but allow partial success. Use one transaction for an all-or-nothing batch.",
  "oop:records":
    "A shallow immutable list works for immutable elements. Snapshot mutable elements when callers retain ownership.",
  "hibernate:pool":
    "Shorter leases release capacity. Moving a remote call outside the transaction requires an explicit recovery strategy.",
};
export function coaching(id: string) {
  const t = journey.topics.get(id),
    l = lessons.find((x) => x.id === id);
  if (!t || !l) return;
  const beats = stories[t.edition as keyof typeof stories];
  const diagram = "visual" in l ? l.visual : l.diagram;
  const english =
    "principle" in l ? l.principle : "lesson" in l ? l.lesson : "why" in l ? l.why : l.explanation;
  const mistake = "misconception" in l ? l.misconception : "pitfall" in l ? l.pitfall : l.mistake;
  const prompt = "prompt" in l ? l.prompt : l.interview;
  const tradeoff =
    alternatives[id] ?? bridgesTradeoffs[id] ?? ("tradeoff" in l ? l.tradeoff : choices[id]);
  const options = t.steps.filter(
    (x) =>
      (x.questionId && x.kind !== "assessment" && x.kind !== "revision") ||
      x.id === "apply" ||
      x.id === "trace",
  );
  return {
    followUp: probes[id],
    title: t.title,
    english,
    mistake,
    prompt,
    tradeoff,
    diagram,
    sources: l.sources,
    beats,
    hi: bridges[id] ?? beats?.map((b) => b.hinglish).join(" "),
    example: "example" in l ? l.example : (beats?.[0]?.en ?? diagram.result),
    options: options.slice(0, 4).map((x) => ({
      label: x.title,
      href: x.route.replace(t.route + "/", "#learn/topic/" + id + "/"),
    })),
  };
}
