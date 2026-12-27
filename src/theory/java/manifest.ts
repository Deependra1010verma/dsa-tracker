// Shared objective IDs and prerequisites are also consumed by the generated manifest.
export const javaTracks = [
  [
    "java",
    "Core Java",
    34,
    `
types|Primitive and reference types|Distinguish stored primitives from reference values|micro|foundation||values
scope|Variables and scope|Decide where a variable name can be used|micro|foundation|types|values
method-calls|Methods and return values|Trace argument binding and return values across a call|trace|foundation|scope|values
reference-copy|Aliasing and pass by value|Predict shared mutation and parameter reassignment|trace|practical|method-calls|values
strings|String identity and equality|Choose value equality and explain interning boundaries|comparison|practical|reference-copy|strings
string-building|Building strings|Choose a technique for constructing text incrementally|code|practical|strings|strings
null|Null and boxing|Predict a null dereference and failed unboxing|comparison|practical|string-building|values
exceptions|Exception contracts|Explain propagation and checked versus unchecked exceptions|flow|practical|method-calls|exceptions
resources|Resource ownership|Use try-with-resources and interpret suppressed exceptions|code|practical|exceptions|exceptions
generics|Generics and wildcards|Choose a producer or consumer bound for a collection API|code|practical|null,oop:records,oop:interfaces,exceptions|generics
collections|Collection selection|Select a collection from ordering and lookup requirements|comparison|practical|generics|collections
equality|Java equality and hashing|Explain lookup failures from mutable hash keys|simulation|practical|collections,oop:object-contracts|equality
comparators|Ordering contracts|Construct a comparator that avoids overflow and handles ties|simulation|practical|collections|comparators
views|Collection views and copies|Predict whether source modifications appear in a view|simulation|practical|collections|views
iteration|Iteration and mutation|Choose a safe mutation strategy during traversal|simulation|practical|collections|iteration
lambdas|Lambdas and method references|Describe the target functional interface and capture|code|practical|method-calls|lambdas
optional|Optional at API boundaries|Model absence and reason about lazy fallback|comparison|practical|lambdas|lambdas
streams|Stream pipelines|Trace transformations and terminal consumption|trace|practical|lambdas,collections|streams
collectors|Aggregation and reduction|Combine records with grouping and duplicate-key handling|simulation|practical|streams|collectors
class-loading|Bytecode and class loading|Explain source compilation and the role of class loading|flow|advanced|method-calls|jvm
reachability|Object reachability|Trace a retained object from a live root|simulation|advanced|reference-copy,class-loading|heap
memory-model|Visibility and happens-before|Identify which synchronization actions publish writes|simulation|advanced|reference-copy,class-loading|visibility
atomicity|Atomic updates and locks|Reproduce a lost update with a controlled interleaving|simulation|advanced|memory-model|visibility
executors|Tasks and executor ownership|Choose submission and shutdown boundaries|trace|practical|resources,atomicity|executors
cancellation|Cancellation and virtual threads|Explain cooperative interruption and workload fit|simulation|advanced|executors|executors
stores|Array stores and API boundaries|Predict failure at compile time or at the actual store|trace|advanced|generics,reference-copy|generics
framing|Bounded log and CSV decoding|Recover at a record boundary even after invalid UTF-8|trace|advanced|resources,strings|exceptions
filecommit|Channels and safe file publication|Handle short writes and failed replacement|trace|advanced|framing|exceptions
jupiter|JUnit lifecycle and boundary tests|Expose inclusive limit and invalid input bugs with Jupiter|trace|advanced|exceptions,method-calls|exceptions
doubles|Test doubles and flaky failures|Separate deterministic unit tests from adapter integration tests|trace|advanced|jupiter,executors|interfaces
incident|Stack traces and blocked requests|Localize a failure with a minimal input and thread evidence|trace|advanced|executors,exceptions|executors
heaplab|Heap growth and retention paths|Separate allocation pressure from a growing retained set|trace|advanced|reachability,incident|jvm
capacity|Virtual threads and downstream limits|Measure and release scarce permits during cancellation|trace|advanced|cancellation,atomicity|executors
receiptbatch|Capstone · Receipt batch recovery|Validate a batch and reconcile bounded deliveries after failure|trace|advanced|filecommit,doubles,heaplab,capacity,equality,stores|executors
`,
  ],
  [
    "oop",
    "OOPs",
    15,
    `
classes|Classes and instances|Locate instance state and shared static members|comparison|foundation|java:types|records
constructors|Construction and invariants|Construct only valid objects and explain rejection boundaries|code|practical|classes|records
encapsulation|Access and encapsulation|Choose an access level and protect internal state|code|practical|classes|records
interfaces|Interface contracts|Describe a stable boundary independently of its implementation|code|practical|classes|interfaces
composition|Composition and delegation|Replace subclass coupling with a composed collaborator|comparison|practical|interfaces,records|interfaces
inheritance|Inheritance and substitutability|Evaluate whether a subclass satisfies its parent contract|comparison|practical|interfaces
dispatch|Overloading and overriding|Predict compile-time overload and runtime dispatch choices|trace|advanced|inheritance
abstract-types|Abstract classes versus interfaces|Choose a shared-state base or contract-only boundary|comparison|practical|interfaces,inheritance
enum-models|Enums and closed alternatives|Model an explicit finite set with state-specific behavior|code|practical|constructors|enums
sealed-models|Sealed hierarchies|Constrain extensions and design exhaustive cases|code|advanced|interfaces,records|enums
object-contracts|Equals and hashCode as object contracts|Separate logical identity from reference identity|comparison|practical|classes|equality
records|Records and defensive copying|Explain why a record containing a mutable list can change|trace|practical|constructors,object-contracts|records
dependency-direction|Dependency direction|Point policy code toward a stable dependency boundary|flow|advanced|composition
behavior-refactor|Behavioral refactoring|Move responsibilities without breaking public behavior|story|practical|encapsulation,composition
model-interview|Object model review|Explain invariant placement and extension trade-offs in an interview|interview|advanced|constructors,abstract-types
`,
  ],
] as const;
