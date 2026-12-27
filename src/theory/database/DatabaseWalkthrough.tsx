type Step = { title: string; input: string; predict: string; result: string; why: string };

const steps: Record<string, Step> = {
  "db:relational": {
    title: "Start with one table",
    input: "supplies\nsku | aisle | qty\nA   | east  | 2\nB   | east  | NULL\nC   | west  | 2",
    predict: "SELECT sku, aisle FROM supplies ORDER BY sku\n\nWhich columns appear? Do both east rows survive?",
    result: "A | east\nB | east\nC | west",
    why: "FROM finds the table. SELECT chooses columns. Ordinary projection keeps duplicate values across rows. SKU gives one item its identity. Each schema names a set of objects such as tables. A database gives concurrent clients a shared, durable source of records and enforces their rules. Prefer relational tables when stable relationships and cross-record constraints matter. A document database can suit records read and changed as one nested unit.",
  },
  "db:filtering": {
    title: "Predict which rows pass the filter",
    input: "sku | qty\nA   | 2\nB   | NULL\nC   | 8\nD   | 2",
    predict: "SELECT DISTINCT qty FROM supplies\nWHERE qty < 3 OR qty IS NULL\nORDER BY qty NULLS LAST LIMIT 2\n\nTrace the predicate for each row before removing duplicates.",
    result: "A → TRUE    B → TRUE\nC → FALSE   D → TRUE\nAfter DISTINCT and ordering: 2, NULL",
    why: "A comparison with a missing quantity yields UNKNOWN. For B, UNKNOWN OR TRUE gives TRUE. WHERE keeps TRUE and discards FALSE and UNKNOWN. DISTINCT removes duplicate output rows, ORDER BY sorts the result and LIMIT takes its prefix. Add a unique tiebreaker when paging ordinary rows.",
  },
  "db:constraints": {
    title: "Change exactly one row",
    input: "stock\nsku | qty\nA   | 2\nB   | 2",
    predict: "INSERT INTO stock (sku, qty) VALUES ('C', 4);\nUPDATE stock SET qty = 6 WHERE sku = 'A';\nDELETE FROM stock WHERE sku = 'C';\n\nWhich rows remain?",
    result: "A | 6\nB | 2",
    why: "The SKU predicate selects one item. SELECT with the same WHERE previews the target. Each SKU is a text key, and qty an integer. CHECK (qty >= 0) rejects negative values. Add NOT NULL when missing quantities are invalid. A foreign key checks that a referenced row exists. Add UNIQUE on the referencing columns if a relationship must be one-to-one.",
  },
  "db:joins": {
    title: "Trace a branch with two shipments and a branch with none",
    input: "branches(id): 1, 2\nshipments(id, branch): (10, 1), (11, 1), (12, NULL)",
    predict: "SELECT b.id, s.id FROM branches b\nLEFT JOIN shipments s ON s.branch = b.id\nORDER BY b.id, s.id\n\nWhat changes with INNER JOIN or a final WHERE s.id IS NOT NULL?",
    result: "LEFT: (1, 10), (1, 11), (2, NULL)\nINNER or the final filter: (1, 10), (1, 11)",
    why: "Each matching pair contributes a row. Two rows with the same join key on each side yield four pairs. RIGHT preserves the right side and FULL preserves both, including the unassigned shipment here. A self-join uses different aliases for two roles from the same table, such as employee and supervisor.",
  },
  "db:aggregation": {
    title: "Compare a grouped count and a window count",
    input: "orders(id, buyer, cents): (1, 7, 20), (2, 7, 30), (3, 8, NULL)",
    predict: "Compare GROUP BY buyer HAVING COUNT(cents) >= 2\nwith COUNT(cents) OVER (PARTITION BY buyer).\nHow many rows does each return?",
    result: "Grouped: buyer 7 → 2\nWindow: order 1 → 2, order 2 → 2, order 3 → 0",
    why: "Conceptually, FROM and joins produce rows, WHERE filters rows, GROUP BY and aggregates form groups, and HAVING filters groups. Window functions then work on the surviving rows before output distinctness, ordering and limiting. The planner may use a different physical order. COUNT(cents) ignores missing amounts.",
  },
  "db:subqueries": {
    title: "Compare membership with existence",
    input: "customers(id): 1, 2, 3\norders(buyer): 1, 1, NULL",
    predict: "Find customers without orders. Compare NOT IN (SELECT buyer FROM orders) with correlated NOT EXISTS. Then predict INTERSECT and EXCEPT on the two ID sets.",
    result: "NOT IN: no rows. NOT EXISTS: 2, 3.\nINTERSECT: 1. EXCEPT from customers: 2, 3.",
    why: "NOT IN must prove inequality against every value, and NULL makes that test unknown for 2 and 3. NOT EXISTS asks whether the correlated equality returns any row. IN and EXISTS can both express membership when NULL handling agrees. Set operations eliminate duplicates by default. UNION ALL keeps each occurrence, which matters when combining signed credits and refunds.",
  },
  "db:windows": {
    title: "Rank salaries and keep the original rows",
    input: "team | id | pay\nA    | 1  | 90\nA    | 2  | 70\nA    | 3  | 70\nA    | 4  | 60",
    predict: "Rank by pay descending inside team A. Compare ROW_NUMBER with ID as tie-break, RANK by pay alone, and DENSE_RANK by pay alone.",
    result: "ROW_NUMBER: 1, 2, 3, 4\nRANK: 1, 2, 2, 4\nDENSE_RANK: 1, 2, 2, 3",
    why: "Use a subquery or CTE to filter after the window. Choose exact slots, peer positions or distinct salary bands according to the request. LEAD and LAG read another ordered row in the partition. A running total can use ROWS UNBOUNDED PRECEDING with a stable row order. RANGE uses ordering values and peers, useful for calendar intervals. An island can be found by marking gaps with LAG and taking a cumulative sum of the markers.",
  },
  "db:normalization": {
    title: "Normalize a booking fact without losing its meaning",
    input: "assignment(student, course, tutor, tutor_office)\n(student, course) → tutor\ntutor → course, tutor_office",
    predict: "Candidate keys are (student, course) and (student, tutor). Which tutor facts repeat? Which determinant is not a superkey?",
    result: "Split Tutors(tutor, course, tutor_office) from Assignments(student, tutor).\nVerify the original rules after decomposing.",
    why: "1NF gives a value from each declared attribute domain. 2NF removes partial dependency of nonprime attributes on a candidate key. 3NF also rules out a nonprime attribute dependent on a non-superkey determinant. BCNF requires a superkey on the left of every nontrivial functional dependency. Here tutor determines its office and course, but it cannot identify a student's assignment. The split is lossless over tutor. Enforcing at most one tutor per student and course requires validation across the split. That illustrates why BCNF can trade local dependency checks for a simpler fact model.",
  },
  "db:query-plan": {
    title: "Predict access paths before measuring",
    input: "10,000 catalog rows. A partial B-tree contains active rows ordered by region.",
    predict: "Compare WHERE active AND region=2 with WHERE active. Which query has a narrower candidate range? Can either still use a scan?",
    result: "The region predicate can narrow the range. The planner may still choose a scan for either query.",
    why: "EXPLAIN shows estimates. EXPLAIN ANALYZE executes the query, so treat writes with care. Compare estimated and actual rows, loops and buffer activity. Do not infer hardware latency from the logical count of B-tree steps. The existing plan experiment can measure this on its synthetic seed.",
  },
  "db:wal": {
    title: "Predict what survives a crash",
    input: "Update A is committed with its WAL flushed. Its changed table page has not reached disk. Update B belongs to an uncommitted transaction.",
    predict: "After recovery, which update can a new transaction see?",
    result: "A is visible. B has no committed effect.",
    why: "Recovery replays needed WAL records from its restart point and uses transaction status to determine visibility. A retained base backup and archived WAL are needed for point-in-time recovery. The SQL outbox exercise checks atomic handoff. Crash recovery uses the separate controlled recovery fixture.",
  },
};

export default function DatabaseWalkthrough({ topic }: { topic: string }) {
  const step = steps[topic];
  if (!step) return null;
  return (
    <section className="db-walkthrough" aria-label={step.title}>
      <h2>{step.title}</h2>
      <pre tabIndex={0} aria-label="Input rows or setup">{step.input}</pre>
      <pre tabIndex={0} aria-label="Predict the result">{step.predict}</pre>
      <details>
        <summary>Check your prediction</summary>
        <pre tabIndex={0} aria-label="Result">{step.result}</pre>
        <p>{step.why}</p>
      </details>
    </section>
  );
}
