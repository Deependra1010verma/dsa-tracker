export const isolationRecall = {
  titles: {
    diagram: "Rebuild the visibility trace",
    interview: "Explain snapshot timing",
    transfer: "A checkout starts before its payment",
    delayed: "",
  },
  questions: [
    "First reader SELECT. Enter the quantity.",
    "Writer updated but has not committed. Enter the reader's quantity.",
    "Writer committed. Enter the next Read Committed quantity.",
    "Fresh transaction after commit. Enter the quantity.",
  ],
  rubric: [
    "I identified both transactions and their execution order.",
    "I explained why uncommitted changes stay invisible to the other reader.",
    "I explained the per-statement snapshot at Read Committed.",
    "I placed snapshot acquisition at the first relevant statement for Repeatable Read.",
    "I distinguished rollback from commit.",
    "I distinguished an ordinary SELECT from a locking read.",
    "I stated an observable fresh-read outcome in plain English.",
  ],
};
