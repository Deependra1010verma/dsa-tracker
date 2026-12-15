// Server-only prompts. A different problem after seven days, never a replay of the film.
import type { StudioRef } from "./javaPilot.js";
type Trio = [string, string, string];
function check(
  question: string,
  outcomes: Trio,
  mechanisms: Trio,
  p: number,
  m: number,
  detail: string,
  hints: Trio,
) {
  return {
    prompt: { question, outcomes, mechanisms },
    key: [p, m],
    detail,
    hints,
  };
}
export const flowChecks = {
  "flow.optional@1": {
    initial: check(
      'A configured region is present. readEnv() always throws. What happens in Optional.of("EU").orElse(readEnv())?',
      ["Returns EU", "Throws", "Returns empty"],
      [
        "Arguments are evaluated before the call",
        "Presence skips the entire expression",
        "Optional catches failures",
      ],
      1,
      0,
      "The fallback fails before orElse can inspect the region. A supplier would defer its body.",
      [
        "Draw the call boundary.",
        "Separate argument evaluation from selection.",
        "Find a catch block, if any.",
      ],
    ),
    delayed: check(
      'Supplier<String> make() increments built, then returns a lambda that increments ran on invocation. Both start at zero. After Optional.of("hit").orElseGet(make()), what are built and ran?',
      ["0, 0", "1, 1", "1, 0"],
      [
        "The factory is itself deferred",
        "The supplier is always called",
        "The expression creating the supplier runs first",
      ],
      2,
      2,
      "make() runs to supply an argument. The present value avoids calling get() on its result.",
      [
        "Which expression returns the supplier?",
        "Trace the hit path into orElseGet.",
        "Mark creation separately from invocation.",
      ],
    ),
  },
  "flow.streams@1": {
    initial: check(
      "An ordered sequential stream contains 5, 2, 4. What does limit(1).filter(n -> n%2==0).findFirst() return?",
      ["Empty", "2", "4"],
      [
        "A rejected element refills an upstream limit",
        "Only the first element reaches the predicate",
        "findFirst chooses the smallest number",
      ],
      0,
      1,
      "The prefix is just 5. It fails the predicate. Filtering before limiting would find 2.",
      [
        "Write the limited sequence.",
        "Check the predicate on that prefix.",
        "Compare encounter order with sorted order.",
      ],
    ),
    delayed: check(
      "A sequential pipeline over 3, 7, 9 only defines map(x -> 12 / (x - 7)). No terminal operation is called. What happens at construction?",
      ["Division fails", "Only 3 is mapped", "No division occurs"],
      [
        "The mapper runs to infer types",
        "A stream processes its first element immediately",
        "Map describes work for traversal",
      ],
      2,
      2,
      "No traversal was requested. A later toList would require the second mapped value and hit division by zero.",
      [
        "Separate checking types from applying a function.",
        "Locate the operation asking for a value.",
        "Name a terminal operation that needs the second result.",
      ],
    ),
  },
  "flow.creation@1": {
    initial: check(
      "A valid Quota(6) is assigned to q. In a try block q = new Quota(-1) throws from validation. After catching the exception what does q hold? No other writes occur.",
      ["The invalid instance", "The original quota", "null"],
      [
        "The store follows successful evaluation",
        "Allocation overwrites the old binding",
        "Failure clears local variables",
      ],
      1,
      0,
      "The new expression completes abruptly. The assignment to q never happens, so the old quota remains.",
      [
        "Draw a separate slot for q.",
        "Find the store after construction.",
        "Look for an explicit null assignment.",
      ],
    ),
    delayed: check(
      "A superclass constructor calls overridable label(). A subclass overrides it to return its int field level, declared as int level = 9. What value is returned during super construction?",
      ["9", "No dispatch occurs", "0"],
      [
        "Subclass initializers run first",
        "The override runs before its field initializer",
        "Constructors suppress overriding",
      ],
      2,
      1,
      "Dynamic dispatch reaches the subclass on a partially initialized object. Its level field still has the default value.",
      [
        "Order superclass construction and field initialization.",
        "Trace which receiver executes label.",
        "Distinguish method dispatch from constructor chaining.",
      ],
    ),
  },
  "flow.balance@1": {
    initial: check(
      "A quota object requires used ≤ limit. It exposes setters rejecting negative numbers only. Starting at used=3 and limit=5, the client calls setLimit(2). What happens?",
      ["Invariant broken", "Automatically rejected", "Used falls to two"],
      [
        "Private fields guarantee valid relations",
        "A setter recomputes related fields",
        "The guard checks one value only",
      ],
      0,
      2,
      "Two passes the local guard but is less than three. A changeLimit operation must validate the resulting pair.",
      [
        "Trace the public setter.",
        "Point to the write that changes used.",
        "Evaluate both sides of the invariant.",
      ],
    ),
    delayed: check(
      "A ticket has private status and a public approve() that accepts only PENDING. approve() is called on an already approved ticket. Which contract preserves the state and lets callers distinguish an invalid transition?",
      [
        "Always return success",
        "Reject without mutation",
        "Reset then approve",
      ],
      [
        "The method owns and checks the transition",
        "Field privacy prevents all calls",
        "Approval always implies a new event",
      ],
      1,
      0,
      "Checking the current state before effects allows explicit rejection. Unconditional success hides a forbidden repeat.",
      [
        "List the allowed starting states.",
        "Separate method access from field access.",
        "Count how many valid approvals occurred.",
      ],
    ),
  },
  "flow.nulls@1": {
    initial: check(
      "PostgreSQL has one row each for tags A, B and NULL. How many survive WHERE tag NOT IN ('A', NULL)?",
      ["2", "1", "0"],
      [
        "NULL is a wildcard",
        "No candidate can satisfy both inequalities as true",
        "NOT converts unknown to true",
      ],
      2,
      1,
      "A fails the first inequality. B compared to NULL yields unknown. The missing tag also fails to produce true.",
      [
        "Expand NOT IN using AND.",
        "Test the nonmatching B explicitly.",
        "Write the truth value of NOT UNKNOWN.",
      ],
    ),
    delayed: check(
      "A PostgreSQL alert table contains false, true and NULL once each. Which predicate keeps exactly false and NULL?",
      ["flag IS NOT TRUE", "NOT flag", "flag = NULL"],
      [
        "Negation resolves missing flags",
        "Equality can identify NULL",
        "IS NOT TRUE includes unknown",
      ],
      0,
      2,
      "The truth test returns true for false and unknown. NOT flag keeps unknown as unknown.",
      [
        "Evaluate NOT on three inputs.",
        "Compare equality with IS NULL.",
        "Test the missing flag separately.",
      ],
    ),
  },
  "flow.groups@1": {
    initial: check(
      "A LEFT JOIN gives one shop with no orders a single null-extended row. For that shop what do count(*) and count(o.id) return? Order IDs are non-null in orders.",
      ["0 and 0", "1 and 0", "1 and 1"],
      [
        "An outer join drops unmatched shops",
        "The two counts use different inputs",
        "A primary key stays non-null on a missing match",
      ],
      1,
      1,
      "One joined row survives, but the order ID in that row is null. Counting the child key excludes it.",
      [
        "Sketch the preserved side.",
        "Distinguish counting rows and values.",
        "Inspect the joined row rather than the source table.",
      ],
    ),
    delayed: check(
      "PostgreSQL groups paid amounts by store. A has 4 and 6. B has 12. WHERE amount >= 5 runs before HAVING sum(amount) >= 10. Which stores remain?",
      ["Both", "A only", "B only"],
      [
        "The row filter removes 4 before grouping",
        "HAVING sees the original totals",
        "WHERE compares each group total",
      ],
      2,
      0,
      "Only 6 and 12 reach grouping. A now has total 6 and fails HAVING.",
      [
        "List rows surviving WHERE.",
        "Recompute the totals on the smaller input.",
        "Identify the row predicate.",
      ],
    ),
  },
  "flow.context@1": {
    initial: check(
      "In one ordinary Hibernate session a managed Account is found twice by the same ID without clearing. The first reference is renamed locally. What does the second reference see?",
      ["The new name", "The old name", "A duplicate-key error"],
      [
        "Each find constructs another account",
        "Both references reach one managed identity",
        "Changing a field inserts a new account",
      ],
      0,
      1,
      "Both names designate the same managed instance. Sharing the object does not establish a database commit.",
      [
        "Count persistence contexts.",
        "Separate Java identity from durable state.",
        "Distinguish mutation from insertion.",
      ],
    ),
    delayed: check(
      "In a fresh context, merge(d) copies a detached invoice into managed instance m. After merge, only d.note changes again. No further merge occurs. What reaches the database on successful commit?",
      ["The later note", "Both versions as new rows", "The note copied into m"],
      [
        "Merge reattaches the argument",
        "A detached edit queues a second insert",
        "Only the managed copy is tracked",
      ],
      2,
      2,
      "The returned managed instance holds the state at merge. The later detached edit is outside dirty checking.",
      [
        "Follow the return value from merge.",
        "Count entity identities and new persist calls.",
        "Mark the object receiving the second edit.",
      ],
    ),
  },
  "flow.flush@1": {
    initial: check(
      "In a joined transaction a managed product changes price from 8 to 11. Hibernate flushes successfully. The transaction then rolls back. What does a fresh context read with no other writers?",
      ["11", "8", "No row"],
      [
        "Rollback cancels the transactional update",
        "Flush commits all pending changes",
        "Rollback deletes the loaded product",
      ],
      1,
      0,
      "The UPDATE was issued inside the transaction. Rollback restores the durable view. Discard the old context.",
      [
        "Separate SQL execution and commit.",
        "Locate the transaction outcome.",
        "Distinguish an existing row from a new insert.",
      ],
    ),
    delayed: check(
      "An existing account is changed in a writable Hibernate transaction. After flush(), a plain JDBC SELECT on the very same connection reads the row before commit. No triggers or other writers. Which value does it see?",
      ["The updated value", "Only the committed value", "It waits for itself"],
      [
        "Every SELECT starts a different transaction",
        "A transaction sees its own executed writes",
        "The connection conflicts with its own row lock",
      ],
      0,
      1,
      "The SQL update is visible within the same transaction. A separate read-committed reader would still see the earlier committed value.",
      [
        "Count physical transactions.",
        "Mark the connection running SELECT.",
        "Identify who owns the row lock.",
      ],
    ),
  },
} satisfies Record<
  StudioRef,
  { initial: ReturnType<typeof check>; delayed: ReturnType<typeof check> }
>;
