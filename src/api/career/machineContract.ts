// Server-only 49K fixture contract. The harness is author-owned, never supplied by the learner.
export const codingContracts:Record<string,{choices:string[];contract:string[]}>={
  "lld:responsibilities": {
    "choices": [
      "Scan loans under one desk lock",
      "Maintain per-member counts with a copy index",
      "Check the member count outside the claim lock"
    ],
    "contract": [
      "int borrow(int copy,int member,int day); boolean giveBack(int copy,int member)",
      "int extend(int copy,int member,int day)"
    ]
  },
  "lld:decorator": {
    "choices": [
      "Filter and format inside one logger",
      "Compose a filtering and numbering pipeline",
      "Allocate sequence numbers before checking level"
    ],
    "contract": [
      "boolean log(int level,String message,Consumer<String> sink)",
      "Same interface, mask and handle failure"
    ]
  },
  "lld:value-objects": {
    "choices": [
      "Calculate totals from line snapshots",
      "Maintain a validated running subtotal",
      "Overwrite the unit price on every addition"
    ],
    "contract": [
      "boolean add(int sku,int price,int qty); long total()",
      "long total(LongUnaryOperator discount)"
    ]
  },
  "lld:state": {
    "choices": [
      "Guard each command with an enum transition",
      "Represent each state as an object",
      "Let callers set the next phase directly"
    ],
    "contract": [
      "boolean start(int id); boolean finish(int id)",
      "boolean reopen(int id); int revision()"
    ]
  },
  "lld:uml": {
    "choices": [
      "Scan free bays and issue one ticket",
      "Keep separate availability sets",
      "Pick any free bay regardless of permit"
    ],
    "contract": [
      "String enter(int id,boolean permit); boolean exit(int id)",
      "void closeA(boolean closed)"
    ]
  },
  "lld:errors": {
    "choices": [
      "Validate credit and stock together",
      "Use immutable snapshots and explicit outcomes",
      "Clear credit before checking stock"
    ],
    "contract": [
      "boolean insert(int cents); int refund(); int buy()",
      "int buy(boolean jam)"
    ]
  },
  "lld:commands": {
    "choices": [
      "Search feasible note bundles",
      "Precompute feasible amounts for current stock",
      "Always dispense the largest note first"
    ],
    "contract": [
      "boolean cash(int amount)",
      "Add boolean cash(int id,int amount) and retain boolean cash(int amount) for legacy callers"
    ]
  },
  "lld:strategy": {
    "choices": [
      "Split with quotient and remainder",
      "Use per-member weights and a residual pass",
      "Round each share independently"
    ],
    "contract": [
      "int[] equal(int cents,int n)",
      "int[] split(int cents,int... weights)"
    ]
  },
  "lld:observer": {
    "choices": [
      "Traverse a registry with per-channel receipts",
      "Maintain a delivery queue per channel",
      "Record completion before attempting delivery"
    ],
    "contract": [
      "boolean add(String name,IntConsumer handler); List<String> send(int id)",
      "Register a new channel at runtime"
    ]
  },
  "lld:repository": {
    "choices": [
      "Use a sorted path index",
      "Build a tree with directory-owned children",
      "Accept an existing file as a parent"
    ],
    "contract": [
      "boolean create(String path,boolean directory); List<String> list(String path)",
      "boolean delete(String path)"
    ]
  },
  "lld:testing": {
    "choices": [
      "Use an access-ordered map",
      "Coordinate a hash index with a linked list",
      "Evict by insertion time on every miss"
    ],
    "contract": [
      "void put(int key,String value); String get(int key)",
      "boolean hot(int key); void remove(int key)"
    ]
  },
  "lld:scheduler": {
    "choices": [
      "Scan a bounded floor bitmap",
      "Use a sorted set with directional lookup",
      "Always serve the globally nearest request"
    ],
    "contract": [
      "boolean request(int floor); int step()",
      "boolean cancel(int floor)"
    ]
  },
  "lld:concurrency": {
    "choices": [
      "Serialize group claims with one monitor",
      "Lock individual seats in stable order",
      "Reserve each seat without compensating on failure"
    ],
    "contract": [
      "boolean book(int id,List<Integer> seats)",
      "boolean cancel(int id)"
    ]
  },
  "lld:boundaries": {
    "choices": [
      "Scan idle drivers inside one dispatcher",
      "Use a distance index and conditional claims",
      "Choose a driver before locking and publish unconditionally"
    ],
    "contract": [
      "int ride(int id,int position)",
      "boolean finish(int id,int position)"
    ]
  },
  "lld:refactoring": {
    "choices": [
      "Keep transitions in one guarded order",
      "Delegate each phase to a state object",
      "Let the client mark an order paid"
    ],
    "contract": [
      "boolean pay(int cents,IntPredicate payment); boolean cook(); boolean ship()",
      "boolean cancel(IntPredicate refund)"
    ]
  },
  "lld:lld-interview": {
    "choices": [
      "Use a per-client deque and a monitor",
      "Partition clients across serialized workers",
      "Reset all counters on a fixed second boundary"
    ],
    "contract": [
      "boolean admit(int id,long now)",
      "void limit(int id,int cap)"
    ]
  }
};
export const machineRuntime={
  language:"Java 21",learnerFiles:["Solution.java","Checks.java"],entry:"Checks",
  defaultPackage:true,assertions:true,network:false,timeoutMs:8000,heapMiB:48,
  independentSuite:"Separate author-owned harness in a fresh process. Never trust learner Checks as a verdict.",
  status:"author verification only"
} as const;
