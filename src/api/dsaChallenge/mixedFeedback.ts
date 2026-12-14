import { guides, rotationCases } from "./rotationFeedback.js";
import type { Entry, Feedback } from "./mixed.js";

export const families = [
  {
    family: "Minimum spanning trees",
    lesson:
      "Think of connecting islands. Each link paid for once can join two groups. A cheapest crossing of a cut that respects connections already chosen is safe by exchange. Enumerating every subset of links is exponential.",
    interview:
      "Draw a cut and exchange one edge in an optimal tree. Explain ties, disconnected input and why minimum travel time from a depot can cost more to build.",
  },
  {
    family: "Subsequences",
    lesson:
      "You can skip positions but must preserve order. Trying every subset is exponential. Describe the history future choices need before compressing it. A length alone can discard the last value or the best score.",
    interview:
      "Define the state and legal predecessors. Explain equality, how to recover one witness with parents and what information a length-only optimization discards.",
  },
  {
    family: "Prefix sums",
    lesson:
      "Two cumulative states delimit one block. Their difference cancels everything before the start. Enumerating all starts for every end costs quadratic time. Index exactly the earlier state information the query needs.",
    interview:
      "Derive the lookup from the target equation. Explain the empty prefix, whether to keep a count or an index, and how negative changes affect a moving window.",
  },
];
export type Question = {
  prompt: string;
  choices: [string, string, string];
  valid: number[];
  expected: string;
  worked: string;
  repair: string;
  complexity: string;
};
export const cases: Question[] = [
  {
    prompt:
      "A cooperative pays a nonnegative price once for each two-way cable. Every shed must be able to reach every other, possibly indirectly. Up to 100,000 sheds and 300,000 quotes. Return the least total bill or −1 if impossible. For four sheds the quotes are AB 4, AC 5, BC 2, BD 7, CD 3. What is the bill?",
    choices: [
      "Build the minimum travel-time routes from A",
      "Buy the cheapest link between different current groups until connected",
      "Grow from any shed using the cheapest edge out of the connected group",
    ],
    valid: [1, 2],
    expected: "9",
    worked:
      "BC joins two sheds for 2, CD adds D for 3, and AB adds A for 4. Three joins connect four sheds. Shortest routes from A can pay for the more expensive AC instead.",
    repair:
      "Compare the price paid for a shared link once with the sum of route lengths. Count successful joins to detect a disconnected offer list.",
    complexity:
      "Sorting and union by size with compression take O(E log E + V) time and O(V + E) storage including quotes. A crossing-edge heap is another valid implementation.",
  },
  {
    prompt:
      "Readings arrive in this order: 4, 1, 3, 3, 2, 5. A sensor can archive selected readings in arrival order only when each is strictly greater than the last kept reading. What is the largest possible archive size? Design for 200,000 readings.",
    choices: [
      "Replace the first ending value at least as large as the new reading for each attainable length",
      "Sort all readings and count distinct values",
      "Replace only an ending value strictly larger than the new reading",
    ],
    valid: [0],
    expected: "3",
    worked:
      "One archive is 1, 2, 5. The smallest endings after the duplicate 3 are still 1 and 3. The later 2 improves the second ending before 5 extends the chain.",
    repair:
      "Trace two equal readings. Equality must replace a tail. Sorting loses arrival order. For a witness record the predecessor position at each update.",
    complexity:
      "Trying every earlier endpoint costs O(n²). Binary search on minimum tails takes O(n log n) time and O(n) space.",
  },
  {
    prompt:
      "A ledger holds up to 200,000 signed adjustments. Count nonempty consecutive blocks whose net adjustment is 3. For 3, −3, 3, 0, what count should the auditor return?",
    choices: [
      "Move the left boundary forward whenever the sum reaches 3",
      "Store just the first position for each running total",
      "Count earlier running totals exactly 3 below the current total before inserting it",
    ],
    valid: [2],
    expected: "5",
    worked:
      "Including the starting zero, the totals are 0, 3, 0, 3, 3. The three ends at total 3 see one, two and two earlier zeroes. Each start counts separately.",
    repair:
      "Try a zero adjustment and a reversal. Shrinking the window discards starts that may become valid again. Preserve multiplicity and use a wide count.",
    complexity:
      "A hash frequency table takes expected O(n) time and O(n) space. An ordered map gives O(n log n) worst-case time.",
  },
  {
    prompt:
      "Every village needs a water supply. All costs are positive. It can drill a well or share any connected village’s well via two-way pipes. Wells cost 6, 2, 9 at A, B, C. Pipes AB, BC, AC cost 3, 4, 8. What is the least construction bill? Up to 50,000 villages and 150,000 pipes.",
    choices: [
      "Add a supply vertex with one edge priced at each well, then join cheapest distinct groups",
      "Always drill exactly one cheapest well and then connect the villages",
      "Grow the cheapest crossing network starting at an extra supply vertex with well edges",
    ],
    valid: [0, 2],
    expected: "9",
    worked:
      "Drill at B for 2 and buy AB and BC for 7. Each well is a possible link to the virtual supply. Connecting all villages to it permits several wells when pipes are expensive.",
    repair:
      "Try two villages with wells costing 1 each and a pipe costing 100. Exactly one well is an unjustified restriction.",
    complexity:
      "With V well offers and E pipes, sorting takes O((E + V) log(E + V)) time and storage is O(E + V).",
  },
  {
    prompt:
      "Each exhibit lists (height, value). A curator may skip exhibits, preserving their order, and must choose strictly rising heights to maximize total value. For (1,4), (3,11), (2,2), (3,3), (4,5), what is the best value? At most 2,000 positive-valued exhibits.",
    choices: [
      "Keep only the lowest ending height for each length and sum its witness",
      "For each endpoint extend the best score at an earlier strictly lower height",
      "Query a maximum score over strictly smaller compressed heights and update the current height",
    ],
    valid: [1, 2],
    expected: "20",
    worked:
      "Heights 1, 3, 4 using the first 3 earn 4 + 11 + 5. The longer run through 2 and the later 3 earns only 14. The state must preserve reward, even for a shorter chain.",
    repair:
      "Keep the best total ending at each index. Exclude ties in height even when their scores differ.",
    complexity:
      "Pairwise DP costs O(n²) time and O(n) space. A compressed prefix-maximum tree gives O(n log n) time and O(n) space.",
  },
  {
    prompt:
      "A playback log contains up to 200,000 clicks marked L or R. Find the length of the longest uninterrupted span with equally many L and R clicks. What length do you report for L L R L R R L L?",
    choices: [
      "Keep only the latest position for each running difference",
      "Use the earliest position of each running difference, including the start",
      "Take twice the smaller count in the whole log",
    ],
    valid: [1],
    expected: "6",
    worked:
      "Give L weight 1 and R weight −1. Balance zero reappears after six events and no equal-balance pair lies farther apart. Earlier matching positions produce longer spans.",
    repair:
      "For L R L R, replacing the starting zero with its later position loses the full span. Counts alone cannot locate endpoints.",
    complexity:
      "A balance array offset by n takes O(n) time and O(n) space. Scanning all starts costs O(n²).",
  },
  {
    prompt:
      "An engineer must buy two-way links joining every station. Prices are nonnegative. A rebate applies to any one purchased link, making that link free. Quotes are AB 8, BC 5, AC 6, CD 9, BD 12. What is the minimum payable total? Up to 100,000 stations and 300,000 quotes. Return −1 if disconnected.",
    choices: [
      "Always use the rebate on the largest quoted edge",
      "Find a cheapest spanning network, then waive its most expensive edge",
      "Pay for the cheapest acyclic joins until two groups remain, then use any crossing edge for free after checking connectivity",
    ],
    valid: [1, 2],
    expected: "11",
    worked:
      "BC and AC cost 11 and any crossing edge to D is free. With nonnegative costs an optimum has a tree. Removing its free edge leaves a two-component forest. The first V−2 successful Kruskal joins minimize that forest cost, and a final crossing exists exactly when the graph connects.",
    repair:
      "A very expensive quote might stay inside one cheap cluster. Try a cheap triangle with an extra costly internal link and a separate expensive bridge. Save the rebate for a required crossing.",
    complexity:
      "Sort edges and verify V−1 successful joins. O(E log E + V) time and O(E + V) space. A single station costs zero.",
  },
  {
    prompt:
      "Two editors retain events in their original order. The first stream is A B A C, the second B A A C. They may drop events anywhere. How many events can remain in the longest identical stream? Both lengths are at most 1,000.",
    choices: [
      "Track the best shared length for every pair of consumed prefixes, allowing a skip on either side",
      "Take the minimum frequency of each symbol across streams and add",
      "Reset a matching run to zero at each mismatch",
    ],
    valid: [0],
    expected: "3",
    worked:
      "B A C and A A C both work. Equal final events extend the diagonal by one. On a mismatch take the better result after dropping one final event. Empty prefixes contribute zero.",
    repair:
      "Compare A B and B A. Counts ignore order and resetting loses earlier matches. Preserve predecessor decisions if a witness is requested.",
    complexity:
      "O(mn) time, O(mn) table space or O(min(m,n)) for length alone with rolling rows.",
  },
  {
    prompt:
      "Up to 200,000 bookings each add staff to every day of an inclusive range. After all bookings report the peak staff on days 1 to 6. The bookings are days 1–3 add 4, days 3–5 add 2, days 5–6 add 3. What is the peak? The calendar has at most 200,000 days.",
    choices: [
      "Add at each start and subtract on each inclusive last day",
      "Write each addition to every day of its booking",
      "Record changes at the start and one day past the end, then accumulate once",
    ],
    valid: [2],
    expected: "6",
    worked:
      "The daily totals are 4, 4, 6, 2, 5, 3. The running sum includes exactly the active bookings. A sentinel after the last day makes the final removal safe.",
    repair:
      "Use a single-day booking to test endpoint handling. Direct daily updates give the right small result but can require forty billion writes.",
    complexity:
      "O(bookings + days) time and O(days) space with a difference array. Use a wide accumulator.",
  },
];
export const allCases = [...cases, ...rotationCases];
export const allGuides = [
  ...families.map((f, i) => ({
    ...f,
    ...[
      {
        example:
          "Three cities offer links AB 2, BC 2, AC 3. Does the shortest-route tree from A minimize the construction bill?",
        answer:
          "No. AB and BC connect all three for four. Shortest routes from A use AB and AC and cost five.",
      },
      {
        example:
          "In 3,1,2,2 can the second 2 extend a strictly increasing chain ending in 2?",
        answer:
          "No. Replace the same tail on equality. The best strict length is two. Allowing ties changes the bound.",
      },
      {
        example:
          "After changes 2,−1,3 the cumulative totals are 0,2,1,4. What is the sum of changes two and three?",
        answer:
          "Four minus two gives two. The prefix before the range must be removed exactly once.",
      },
    ][i],
  })),
  ...guides,
];
export function feedback(id: number, e: Entry): Feedback {
  const item = allCases[id];
  const guide = allGuides[id < 9 ? id % 3 : 3 + Math.floor((id - 9) / 3)];
  return {
    family: guide.family,
    lesson: guide.lesson,
    approach: item.valid.includes(e.choice!),
    result: e.output === item.expected,
    worked: item.worked,
    repair: item.repair,
    complexity: item.complexity,
    expected: item.expected,
    interview: guide.interview,
    choice: item.choices[e.choice!],
    valid: item.valid.map((i) => item.choices[i]),
  };
}
