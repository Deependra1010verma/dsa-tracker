# A working engineer's 2027 preparation route

**Start with a 35-minute Java diagnostic.** In `java:types` predict the result of copying a counter and an array reference. Hide the example. Write one method that changes the original array and one that leaves it alone. Test empty input and two references to the same array. Explain the difference aloud in English. If the syntax stops you, work through a class, method, loop and expected output first. If you can defend both methods, move to `oop:classes` and `oop:constructors`.

This is a study recommendation for a working Capgemini engineer with basic Java familiarity. It assumes roughly five to seven hours on a normal week. Adjust after two weeks of actual session lengths. Product engineering in 2027 is the planning goal. Compensation in 2030 depends on many factors outside the course.

## Choose the next activity by evidence

| When | Learn in this order | Move on when you can do this without the example |
|---|---|---|
| P0 · first 2–4 weeks | Java program structure, primitive ranges, conditionals, loops, arrays, methods, exceptions, basic tests, Git and a Maven build. Interleave `oop:classes`, constructors, encapsulation, interfaces and object contracts before advanced collections. | Build and test a small receipt parser. Explain one failed test, reference aliasing and why an equality key must remain stable. Show a readable diff. |
| P1 · next 4–6 weeks | Collections and their costs, generics, lambdas, streams, resource ownership and debugging. Learn SQL selection, keys, constraints, joins, grouping, transactions, indexes and plans. | Use a tenant key in memory and in SQL. Predict duplicate behavior, preserve customers with zero orders, justify a plan and respond to a conflicting amount. |
| P1 · next 5–7 weeks | JDBC lifetime, `hibernate:context`, flush, fetching, locking, pool. Cover URL, DNS, TLS, HTTP and timeout basics before Spring MVC. Learn DI, validation, errors, authentication, ownership and integration tests. | From a blank design, trace an authorized request to committed data. Reproduce a stale update and an N+1 query, repair each and explain what the tests establish. |
| P1 · next 4–6 weeks | Threads, JMM, atomicity, executors, OS waits and memory, network retries, cache invalidation, queues, logs and safe rollback. Add LLD invariants and HLD capacity, consistency and bottlenecks. | Defend a seat reservation under concurrency. Change from one process to two. Budget requests per second and database connections. Explain a lost reply, mitigation and rollback to a customer. |
| P1 · ongoing interview loop | Use Interview Lab, existing machine rounds, the 13-step receipt project and an unfamiliar problem. Save the independent support brief until ready. Alternate coding, database and system design interviews. | Complete a fresh task without hints, debug a failed test, accept a new constraint, explain a trade-off aloud and repeat a different version at least a week later. Ask a reviewer to challenge assumptions. |
| P2 · after the backend project works | HTML, CSS, JS, TS, React, keyboard interaction, browser retries, delivery automation, bounded cloud costs, customer discovery and data quality. | Show an accessible form, recover a lost response, connect UI state to a durable record, present a short demo and explain operational limits. |

The ranges are planning windows. Start mock interviews earlier when the exit tasks are straightforward. If delayed recall fails, schedule a repair and protect the next DSA session. Avoid completing all of advanced Java before touching SQL.

## A sustainable week

- **Monday and Thursday, 40 minutes each** — solve one existing DSA problem or retry an earlier miss. Predict edge cases, derive the invariant and cost, then check the implementation. Use existing external links. Start with arrays, hashing, two pointers, sliding windows and binary search. Progress to linked lists, stacks, queues, recursion, trees, heaps, graphs, greedy and DP. Save advanced range structures for later.
- **Tuesday and Wednesday, 45 minutes each** — learn one backend rule, predict a result, run a relevant exercise and repair the first failure. Audio or Hinglish is fine for understanding. Finish with an English explanation.
- **Saturday, 2 hours** — add one thin project feature. Include a test, a failure path, a short README update and one changed requirement. Use synthetic data and approved isolated tasks.
- **Sunday, 45 minutes** — redo a problem from last week, then record a 90-second explanation. Reserve a second session only if work permits. In a busy week keep one DSA attempt, one backend task and a short delayed review.

**Example defense.** “The client timed out after sending the request. The server may already have committed. I would reuse the original operation ID, compare the payload and read the stored result before retrying. A different payload under that ID should produce a conflict.” Follow up with two concurrent clients or a failed notification. Separate the database effect from external delivery.

## Secondary skills and honest boundaries

**Python and automation, P2.** Learn dictionaries, sets, functions, parsing, files, error handling, deterministic tests and small command-line tools. Start from the [import trace](../src/components/career/FieldLessons.tsx#L51). Preserve tenant boundaries and meaningful leading zeroes, quarantine bad rows and reconcile a rerun. Current tracing supplies reasoning practice only.

**Applied AI, P2.** Learn model inputs and context limits, non-determinism, schema validation, embeddings and retrieval, grounded generation, evaluation, privacy, cost and human escalation. Compare a simple search baseline with retrieval on the same synthetic requests. Record unsupported claims and unsafe approvals separately. Never present canned model responses as production evaluation. Training models and tuning vector infrastructure are P3.

**Portfolio evidence.** Keep one diagram, one API contract, a reproducible failure, passing tests, a latency or query-count measurement with conditions, a rollback note and a customer-facing explanation. Use the existing project history. Separate assisted work from independent work. Review with a human before claiming interview readiness. Avoid employer code and customer data.

[Why this route differs from the catalog](educational-audit.md) · [Prioritized fixes](curriculum-gap-backlog.md)
