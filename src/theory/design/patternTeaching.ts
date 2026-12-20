export const patternTeaching:Record<string,{problem:string;evolution:string;tradeoff:string;hi:string}>={
  "pattern-singleton@1": {
    "problem": "One process-wide monotonic number source",
    "evolution": "Repeated construction restarts numbering. An enum owns one instance per class loader.",
    "tradeoff": "A shared owner works for local metrics. Inject a scoped counter for tests or multiple tenants. Never assume cluster uniqueness.",
    "hi": "Ek JVM ke andar bhi alag class loaders apna instance rakh sakte hain."
  },
  "pattern-factory-method@1": {
    "problem": "Vary parsing inside a stable import workflow",
    "evolution": "A switch inside import changes for each format. Let a subclass supply the parser used by the inherited operation.",
    "tradeoff": "Use when subclass hooks already exist. Constructor injection avoids an inheritance hierarchy for a single choice.",
    "hi": "Workflow same rakho, parser banane ka faisla subclass ko do."
  },
  "pattern-abstract-factory@1": {
    "problem": "Build matching text and numeric output renderers",
    "evolution": "Separate switches can mix product families. A family supplies both renderers to an export client.",
    "tradeoff": "Use for coordinated products. A single constructor or function is simpler for one product. New product types require every family to change.",
    "hi": "Ek family se dono parts lo taki format mix na ho."
  },
  "pattern-builder@1": {
    "problem": "Assemble a valid range in stages",
    "evolution": "Positional arguments hide intent. A builder collects named settings and returns a validated immutable value.",
    "tradeoff": "Good for many optional fields or staged construction. Prefer a validating constructor for two simple fields as here.",
    "hi": "Adhoora object builder mein rahe, invalid range bahar na nikle."
  },
  "pattern-prototype@1": {
    "problem": "Customize a preconfigured quote without sharing mutable lines",
    "evolution": "A shallow copy shares the list. Give the template an explicit copying operation with a clear ownership policy.",
    "tradeoff": "Useful for expensive defaults. Prefer constructing simple values directly. Mutable nested children need deeper copies.",
    "hi": "Sirf outer object copy karne par andar ki list shared reh sakti hai."
  },
  "pattern-adapter@1": {
    "problem": "Use a cents-based vendor behind a whole-unit billing port",
    "evolution": "Scattered multiplication creates unit drift. An adapter implements the target interface and delegates in vendor units.",
    "tradeoff": "Useful for incompatible contracts. Change the original interface when both sides are owned and migration is cheap.",
    "hi": "Units ka conversion ek boundary par rakho."
  },
  "pattern-bridge@1": {
    "problem": "Vary alert urgency independently of delivery channel",
    "evolution": "UrgentMail and UrgentSms multiply subclasses. The alert abstraction holds a channel implementor.",
    "tradeoff": "Choose two independently varying dimensions. Use one strategy if only delivery varies.",
    "hi": "Urgency aur channel ko alag badalne do."
  },
  "pattern-composite@1": {
    "problem": "Price a tree of bundles and individual products",
    "evolution": "Type checks leak nesting into callers. Leaves and groups expose the same price contract.",
    "tradeoff": "Use for a genuine part-whole hierarchy. A flat list is easier for one level. For shared graphs define repeated references explicitly.",
    "hi": "Leaf apna price deta hai, bundle children ka total jodta hai."
  },
  "pattern-decorator@1": {
    "problem": "Layer formatting without altering the core renderer",
    "evolution": "Subclass combinations proliferate. Wrap a renderer with another implementation of the same interface.",
    "tradeoff": "Use for composable additions. A normal call is clearer for one fixed transformation. Wrapper order changes output.",
    "hi": "Ek wrapper ke andar doosra lagao, order ka effect test karo."
  },
  "pattern-facade@1": {
    "problem": "Expose one repeatable checkout entry point",
    "evolution": "Clients duplicate payment then notification calls. A facade coordinates the existing components.",
    "tradeoff": "Good at a subsystem edge. Keep pricing rules with the domain. A small function may already suffice.",
    "hi": "Client ko ek call do, andar ka sequence facade sambhale."
  },
  "pattern-flyweight@1": {
    "problem": "Share immutable styling across thousands of cells",
    "evolution": "Every cell allocates the same style. A pool shares intrinsic style while row belongs to the caller.",
    "tradeoff": "Use only after measuring duplication. Ordinary values avoid pool retention and synchronization. Bound the key space.",
    "hi": "Style share karo, har cell ki position alag rakho."
  },
  "pattern-proxy@1": {
    "problem": "Protect access to an expensive document reader",
    "evolution": "Each client checks permission differently. A proxy implements the reader interface and controls delegation.",
    "tradeoff": "Use for access, remote or lazy boundaries. Direct calls are simpler for trusted local work. Prevent access to the raw delegate.",
    "hi": "Real reader ko tabhi call karo jab access allowed ho."
  },
  "pattern-strategy@1": {
    "problem": "Change a fee rule at runtime",
    "evolution": "A growing switch mixes selection with computation. A context delegates to a replaceable function.",
    "tradeoff": "Use for interchangeable algorithms with one contract. A fixed formula needs no hierarchy.",
    "hi": "Rule ko function bana kar context ko do."
  },
  "pattern-observer@1": {
    "problem": "Send a local event to independent subscribers",
    "evolution": "Direct calls couple producers to every recipient. The subject maintains subscriptions and notifies a snapshot.",
    "tradeoff": "Suitable for local events. A direct call is clearer for one mandatory step. Use durable messaging across failures.",
    "hi": "Listener ki list badal bhi jaaye toh current event ka order clear rahe."
  },
  "pattern-state@1": {
    "problem": "Change available behavior after sealing a package",
    "evolution": "Boolean combinations admit invalid actions. Current state owns legal transitions.",
    "tradeoff": "Use objects if each phase owns substantial behavior. An enum with guards suffices for a small transition table.",
    "hi": "State khud bataye ki agla action allowed hai ya nahi."
  },
  "pattern-command@1": {
    "problem": "Queue an operation for later execution",
    "evolution": "Capturing mutable form state can execute different input later. Store a snapshot and a receiver.",
    "tradeoff": "Good for deferred or logged actions. Call directly for a synchronous operation. A command object alone does not prevent duplicate execution.",
    "hi": "Queue mein daalte waqt input freeze karo."
  },
  "pattern-template-method@1": {
    "problem": "Keep import validation mandatory while varying conversion",
    "evolution": "Each subclass rewrites the pipeline and one skips validation. Fix the algorithm and expose a narrow hook.",
    "tradeoff": "Good for a stable algorithm shared by related classes. Composed functions make runtime variation simpler.",
    "hi": "Steps ka order fix rakho, sirf conversion badlo."
  },
  "pattern-chain-of-responsibility@1": {
    "problem": "Report the first rejection in a configurable validation order",
    "evolution": "Deep branches couple ordering and policy. Walk an ordered chain and stop on failure.",
    "tradeoff": "Use for changeable independent checks. Two fixed guards are simpler as ordinary conditions. Make the terminal result explicit.",
    "hi": "Pehli failure par rukna hai ya sab errors chahiye, pehle decide karo."
  },
  "pattern-iterator@1": {
    "problem": "Traverse a private snapshot without exposing storage",
    "evolution": "Returning a mutable list lets clients edit live records. Provide an iterator over a snapshot.",
    "tradeoff": "Use for controlled traversal. A stream is convenient for one pass. Snapshot memory grows with collection size.",
    "hi": "Traversal do, asli collection edit karne ka access nahi."
  },
  "pattern-mediator@1": {
    "problem": "Coordinate form validation and submit state",
    "evolution": "Fields reference every other widget. One mediator routes changes to the relevant controls.",
    "tradeoff": "Use for many interacting peers. A direct callback is enough for a pair. Avoid concentrating unrelated domain policy here.",
    "hi": "Widgets ek doosre ko na jaanein, coordinator ko change bataayein."
  },
  "pattern-memento@1": {
    "problem": "Undo edits without sharing mutable editor internals",
    "evolution": "Saving a reference to a live buffer changes every undo point. The originator captures immutable state.",
    "tradeoff": "Use for bounded undo. Store deltas for large documents. Never treat a local snapshot as rollback of external effects.",
    "hi": "Undo ke liye us waqt ki copy chahiye, live reference nahi."
  },
  "pattern-visitor@1": {
    "problem": "Add operations across stable document node types",
    "evolution": "Repeated type checks leak concrete classes. Each element calls its specific visitor overload.",
    "tradeoff": "Useful when operations grow more often than node types. Sealed switches suit small local hierarchies. New node classes affect every visitor.",
    "hi": "Node type stable ho toh naya operation visitor mein jodo."
  },
  "pattern-interpreter@1": {
    "problem": "Evaluate a tiny trusted expression language",
    "evolution": "String splitting loses grouping. Model literals and operations as an expression tree.",
    "tradeoff": "Use only for small stable grammars. For a full language use a parser and bound input depth. Here the tree is prebuilt.",
    "hi": "Pehle expression ka tree banao, phir har node ka result nikalo."
  }
};
