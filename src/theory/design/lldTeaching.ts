export const lldTeaching:Record<string,{en:string;hi:string}>={
  "lld:requirements": {
    "en": "Ask who acts, what may fail and whether retries count twice. A functional rule defines outcomes. A non-functional constraint like a 20 ms p99 needs a workload and measurement boundary.",
    "hi": "Pehle successful aur refused request ka result likho. Speed ke liye load aur percentile bhi poochho."
  },
  "lld:responsibilities": {
    "en": "Single responsibility means one coherent reason to change. Split a renewal policy from PDF rendering. Keep rules that change together in one owner to improve cohesion. Pass the renderer an immutable receipt value so it does not depend on the mutable renewal workflow. This lowers coupling between decisions that change for different reasons.",
    "hi": "Loan ki limit badle toh PDF renderer kyun badle? Dono ke change alag hain."
  },
  "lld:value-objects": {
    "en": "Validate amounts in the constructor and include currency in equality. A record with a mutable list needs a defensive copy. Collection copies are shallow.",
    "hi": "Record final hone se andar ki list freeze nahi hoti. Mutable element ko bhi protect karo."
  },
  "lld:boundaries": {
    "en": "Dependency inversion moves the port toward the use case. Replace new MailVendor inside checkout with a constructor-injected Sender. Interface segregation splits a broad payment interface when readers cannot refund.",
    "hi": "Checkout ko vendor banana nahi chahiye. Jitna kaam chahiye utna hi chhota interface do."
  },
  "lld:uml": {
    "en": "Class diagrams answer ownership and multiplicity. A sequence view orders calls for one scenario. A state machine limits which calls can succeed. A dependency arrow alone proves no lifetime guarantee.",
    "hi": "Kaun kisko own karta hai aur pehle kaunsi call hoti hai, dono alag views hain."
  },
  "lld:strategy": {
    "en": "Open/closed design keeps the charge use case stable while adding a verified payment adapter. Inject a strategy to compose the workflow with its fee rule. Use inheritance only where every subtype preserves the base behavior and the shared workflow is genuinely stable. Keep a small switch if the set is closed and unlikely to change.",
    "hi": "Har nayi payment method ke liye checkout edit karna padta hai toh rule ko alag karo."
  },
  "lld:factory": {
    "en": "Separate construction from lifetime. A factory can return fresh instances or shared ones. Clarify thread safety, reset and cleanup before choosing one instance for the process.",
    "hi": "Object kaise banega aur kitni der chalega, dono decisions alag hain."
  },
  "lld:adapter": {
    "en": "Translate units and error meanings at one edge. A timeout may mean unknown rather than declined. A facade can simplify several ports without claiming atomicity.",
    "hi": "Vendor ka timeout decline samajh kar dobara charge karna risky hai."
  },
  "lld:decorator": {
    "en": "A wrapper must preserve the wrapped contract. A retry decorator changes the number of calls. Place per-attempt metrics inside retry and logical-request metrics outside.",
    "hi": "Wrapper ka order badalne se count badal sakta hai."
  },
  "lld:observer": {
    "en": "Decide whether a listener failure aborts later notifications and whether events must survive restart. A local callback list cannot recover a lost process.",
    "hi": "Listener fail ho toh baaki ko bhejna hai ya nahi, pehle contract mein likho."
  },
  "lld:state": {
    "en": "Keep transitions behind commands. Validate the source state and actor before mutation. Return an explicit refusal with the original state intact.",
    "hi": "State ko setter se badalne doge toh illegal jump ho jayega."
  },
  "lld:commands": {
    "en": "Distinguish command identity from object identity. Bind the retry key to input and preserve the original outcome even when later commands change the object.",
    "hi": "Wahi key par payload badla hai toh use nayi request mat samjho."
  },
  "lld:repository": {
    "en": "Expose a use-case operation such as reserveIfFree. A generic load and save pair leaves atomicity to every caller. For a read list, scope owner and state before a stable cursor and limit. Use a dedicated read projection when the write model is a poor fit. Compare real and in-memory adapters with one behavioral contract.",
    "hi": "Read aur write alag calls mein karoge toh beech mein doosra caller aa sakta hai."
  },
  "lld:errors": {
    "en": "Liskov substitution requires accepted inputs and promised outcomes to remain compatible. A subtype cannot reject valid zero-fee orders merely because it assumes positive fees.",
    "hi": "Parent zero allow karta hai toh child bina contract badle zero reject nahi kar sakta."
  },
  "lld:concurrency": {
    "en": "Name the linearization point. A thread-safe collection does not protect a multi-step check and mutation. Order locks consistently and avoid slow callbacks under a lock.",
    "hi": "Thread-safe map ki do calls milkar ek atomic operation nahi ban jaati."
  },
  "lld:testing": {
    "en": "Inject Clock, a repository and a recording sender at construction. Assert outcomes and call counts at exact boundaries. Prefer a deterministic fake over sleeping or mocking every internal method.",
    "hi": "Time ko inject karo taaki expiry ka exact second bina sleep test ho."
  },
  "lld:reservation": {
    "en": "A bay is a resource. A ticket identifies one occupation interval. Reject a stale exit against the current ticket even when the vehicle has returned.",
    "hi": "Gaadi same ho sakti hai par har entry ka ticket alag hai."
  },
  "lld:scheduler": {
    "en": "Separate admission from execution. Order equal priorities by submission sequence, state the capacity rule and define cancellation after dispatch.",
    "hi": "Queue full hone par reject, wait ya drop ka rule caller ko pata hona chahiye."
  },
  "lld:refactoring": {
    "en": "DRY applies to one shared rule. Similar code with unrelated owners can evolve separately. KISS favors a direct guard. YAGNI defers a plug-in framework until variation is real. Characterize failures before extraction.",
    "hi": "Do lines same dikhne ka matlab business rule bhi same ho, zaroori nahi. Pehle old behavior test karo."
  },
  "lld:lld-interview": {
    "en": "Defend one invariant through the class diagram, happy path, failed path and test. Close by naming a rejected abstraction and the change that would justify it.",
    "hi": "Ek example ko design se test tak le jao. Phir batao kaunsi requirement design badlegi."
  }
};
