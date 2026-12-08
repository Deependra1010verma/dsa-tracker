export const indexRecall = {
  titles: {
    diagram: "Reconstruct the lookup",
    interview: "Explain the index trade-off",
    transfer: "Investigate a dispatch export",
    delayed: "",
  },
  questions: [
    "Which internal page starts the search?",
    "Which page type verifies an exact match?",
    "Which link continues a rising range?",
    "The key is missing in its candidate leaf. Return a row? Yes or no.",
  ],
  rubric: [
    "I separated table rows, pages and index entries.",
    "I explained separator-based child selection.",
    "I verified a hit or miss in the leaf.",
    "I followed leaf links for a range.",
    "I separated logical visits from storage reads.",
    "I described extra storage and write maintenance.",
    "I explained why the planner might choose a table scan.",
  ],
};
