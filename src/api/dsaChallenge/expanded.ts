// Original scenarios. Samples describe only the bounded integer domains in the prompts.
import type { Pack } from "./content.js";

type Options = [correct: string, other: string, alternative: string];
function options(labels: Options, salt: string) {
  const offset =
    [...salt].reduce(
      (hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0,
      0,
    ) % 3;
  const ids = ["amber", "blue", "copper"];
  const entries = labels.map((label, index) => ({
    id: ids[(index + offset) % 3],
    label,
  }));
  return {
    choices: [...entries.slice(offset), ...entries.slice(0, offset)],
    expected: entries[0].id,
  };
}
type Case = [input: string, output: number];
const fixture = ([input, output]: Case) => ({ input, output: String(output) });
type Lesson = {
  id: string;
  anchor: string;
  label: string;
  prompts: [string, string, string];
  approaches: Options;
  cue: string;
  recognition: string;
  task: string;
  rules: Options;
  hint: string;
  solution: string;
  samples: [Case, Case, Case];
  edges: Case[];
  cpp: string;
  complexity: string;
};
function pack(row: Lesson): Pack {
  const [a, b, c] = row.samples;
  return {
    ref: "dsa-" + row.id + "@1",
    anchor: row.anchor,
    label: row.label,
    blind: {
      prompts: row.prompts,
      ...options(row.approaches, row.id + "-approach"),
      hint: row.cue,
      explanation: row.recognition,
    },
    transfer: {
      prompt: row.task,
      ...options(row.rules, row.id + "-rule"),
      hint: row.hint,
      explanation: row.solution,
      samples: [fixture(a), fixture(b), fixture(c)],
      edgeCases: row.edges.map(fixture),
      complexity: row.complexity,
      source:
        "#include <algorithm>\n#include <iostream>\n#include <functional>\n#include <utility>\n#include <map>\n#include <numeric>\n#include <queue>\n#include <vector>\nusing namespace std;\nint main() {\n" +
        row.cpp +
        "\n}\n",
    },
  };
}
export const expandedPacks = [
  pack({
    id: "window",
    anchor: "arrays:longest-substring-without-repeating-characters",
    label: "Contiguous logs",
    prompts: [
      "Find the longest consecutive run of distinct badge IDs as badges arrive. You may read the input once.",
      "A telemetry stream repeats device IDs. Find the longest contiguous slice with no repeated ID in one pass.",
      "A playlist audit needs the longest uninterrupted stretch in which each track occurs once. The sequence must keep its order.",
    ],
    approaches: [
      "Maintain a moving window with occurrence counts",
      "Sort IDs before counting",
      "Take all globally unique IDs",
    ],
    cue: "What makes a contiguous suffix invalid when one new item arrives?",
    recognition:
      "After a repeat, removing a prefix restores uniqueness. The left boundary only moves forward.",
    task: "A log archive can pay for at most K distinct channels per consecutive block. Report the longest block it can retain. Input is N K followed by N integer channel IDs; N ≤ 1000 and K ≥ 0.",
    rules: [
      "Shrink until the distinct count fits, then measure",
      "Discard the entire block at the first overflow",
      "Keep only IDs that occur once globally",
    ],
    hint: "Several events can belong to the same channel.",
    solution:
      "Counts let the left pointer discard events individually. Remove a channel only when its last event leaves.",
    samples: [
      ["6 2\n1 2 1 3 3 3", 4],
      ["5 1\n4 4 7 7 7", 3],
      ["4 3\n1 2 3 1", 4],
    ],
    edges: [
      ["0 2", 0],
      ["2 0\n1 1", 0],
    ],
    cpp: `
  int n, k;
  cin >> n >> k;
  vector<int> a(n);
  map<int, int> count;
  int left = 0, best = 0;
  for (int right = 0; right < n; ++right) {
    cin >> a[right];
    ++count[a[right]];
    while (int(count.size()) > k)
      if (--count[a[left++]] == 0)
        count.erase(a[left - 1]);
    best = max(best, right - left + 1);
  }
  cout << best;`,
    complexity:
      "O(N log(N+1)) time with an ordered map; O(N) storage including the input buffer.",
  }),
  pack({
    id: "threshold",
    anchor: "binary-search:koko-eating-bananas",
    label: "Feasible thresholds",
    prompts: [
      "A packaging line has a fixed hourly rate. Each order takes a whole number of hours, rounded up. Find the smallest integer rate that meets a deadline without testing every rate.",
      "A sensor sends one file per timeslot group. At rate r, a file needs ceil(size/r) slots. Find the minimum feasible rate over a large integer range.",
      "Calibration takes fewer cycles as a positive integer speed increases. A given checker decides whether a speed meets budget. Find the lowest passing speed in logarithmically many checks.",
    ],
    approaches: [
      "Binary search a monotone feasibility predicate",
      "Binary search the unsorted orders by size",
      "Choose the arithmetic mean of passing rates",
    ],
    cue: "If a rate works, what can be said about a larger rate?",
    recognition:
      "Feasible rates form a suffix of the search domain. Keep the first feasible value as the upper boundary.",
    task: "Jobs must stay in arrival order. Each of D days can handle any consecutive group of jobs up to capacity C. Find the smallest feasible capacity. Input N D and N weights in [1,1000], 1 ≤ N,D ≤ 1000.",
    rules: [
      "Greedily fill days at fixed capacity and search the first capacity using at most D days",
      "Sort jobs by weight before assigning days",
      "Return the rounded-up daily mean in all cases",
    ],
    hint: "Splitting earlier than necessary cannot fit more work into a day.",
    solution:
      "At fixed capacity a maximal fitting prefix leaves the smallest suffix. Feasibility is monotone between the heaviest job and the total weight.",
    samples: [
      ["4 2\n4 1 2 3", 5],
      ["3 2\n3 4 3", 7],
      ["5 3\n2 2 2 2 2", 4],
    ],
    edges: [
      ["1 5\n9", 9],
      ["3 1\n3 2 4", 9],
    ],
    cpp: `
  int n, d;
  cin >> n >> d;
  vector<int> a(n);
  for (int &x : a)
    cin >> x;
  int lo = *max_element(a.begin(), a.end()),
      hi = accumulate(a.begin(), a.end(), 0);
  while (lo < hi) {
    int m = lo + (hi - lo) / 2, used = 1, load = 0;
    for (int x : a) {
      if (load + x > m) {
        ++used;
        load = 0;
      }
      load += x;
    }
    if (used <= d)
      hi = m;
    else
      lo = m + 1;
  }
  cout << lo;`,
    complexity: "O(N log(1 + total weight)) time, O(N) input storage.",
  }),
  pack({
    id: "tree",
    anchor: "trees:binary-tree-level-order-traversal",
    label: "Hierarchy layers",
    prompts: [
      "Emit a reporting tree one level at a time from its root, streaming each completed level before visiting deeper ones.",
      "Sensors form a rooted tree. Visit every sensor by increasing hop count from the root in linear time.",
      "A UI must load an organization tree in waves of equal depth. Which traversal can emit each wave directly?",
    ],
    approaches: [
      "Breadth-first traversal",
      "Inorder traversal",
      "Follow only the tallest child",
    ],
    cue: "Which nodes should be processed together?",
    recognition:
      "A queue starting with the root visits nodes in nondecreasing depth.",
    task: "Within a rooted tree, count the widest generation descending from a selected node, including the selected node itself. Input N S, then the parent index for each vertex 1 through N-1. Every parent has a smaller index. 1 ≤ N ≤ 1000.",
    rules: [
      "Start at S and count a frozen frontier before adding its children to the next generation",
      "Count all nodes at S's depth in the original tree",
      "Return the maximum number of direct children",
    ],
    hint: "Branches outside the selected subtree do not participate.",
    solution:
      "The queue contains exactly one generation at each outer-loop boundary. Count it before expanding it.",
    samples: [
      ["7 1\n0 0 1 1 2 3", 2],
      ["6 0\n0 0 1 1 2", 3],
      ["5 2\n0 1 2 3", 1],
    ],
    edges: [
      ["1 0", 1],
      ["4 3\n0 0 0", 1],
    ],
    cpp: `
  int n, s;
  cin >> n >> s;
  vector<vector<int>> children(n);
  for (int i = 1, p; i < n; ++i) {
    cin >> p;
    children[p].push_back(i);
  }
  queue<int> q;
  q.push(s);
  int best = 0;
  while (!q.empty()) {
    int width = q.size();
    best = max(best, width);
    while (width--) {
      int v = q.front();
      q.pop();
      for (int c : children[v])
        q.push(c);
    }
  }
  cout << best;`,
    complexity: "O(N) time and O(N) space including tree construction.",
  }),
  pack({
    id: "components",
    anchor: "graph:number-of-islands",
    label: "Network traversal",
    prompts: [
      "Given an undirected cable list, count groups of mutually reachable stations in linear time.",
      "A museum floor has undirected passages. Find how many separate accessible regions exist without enumerating paths.",
      "Find every connected group in a static undirected service graph, visiting each connection a bounded number of times.",
    ],
    approaches: [
      "Traverse unseen neighbors from each unvisited start",
      "Count edges whose endpoints have different IDs",
      "Count only vertices without neighbors",
    ],
    cue: "How much of the graph does one search discover?",
    recognition:
      "Each complete traversal marks exactly one connected component, including isolated vertices.",
    task: "An undirected network loses station X. Find the largest remaining connected group. Input N M X then M undirected pairs of zero-based vertex IDs. 1 ≤ N ≤ 1000; all IDs exist.",
    rules: [
      "Exclude X both as a start and as a neighbor, then measure each component",
      "Remove X from the final count only",
      "Use the number of remaining edges as component size",
    ],
    hint: "Removing a station can split a group.",
    solution:
      "Mark the failed vertex unavailable before starting traversal. Mark a vertex when enqueuing it to count it once.",
    samples: [
      ["5 4 1\n0 1\n1 2\n2 3\n3 4", 3],
      ["4 3 0\n0 1\n0 2\n0 3", 1],
      ["5 3 4\n0 1\n1 2\n2 0", 3],
    ],
    edges: [
      ["1 0 0", 0],
      ["3 0 1", 1],
    ],
    cpp: `
  int n, m, x;
  cin >> n >> m >> x;
  vector<vector<int>> g(n);
  while (m--) {
    int a, b;
    cin >> a >> b;
    g[a].push_back(b);
    g[b].push_back(a);
  }
  vector<bool> seen(n);
  seen[x] = true;
  int best = 0;
  for (int s = 0; s < n; ++s)
    if (!seen[s]) {
      queue<int> q;
      q.push(s);
      seen[s] = true;
      int count = 0;
      while (!q.empty()) {
        int v = q.front();
        q.pop();
        ++count;
        for (int w : g[v])
          if (!seen[w]) {
            seen[w] = true;
            q.push(w);
          }
      }
      best = max(best, count);
    }
  cout << best;`,
    complexity: "O(V + E) time and space.",
  }),
  pack({
    id: "unions",
    anchor: "graph:redundant-connection",
    label: "Incremental connections",
    prompts: [
      "Cables are installed one by one and never removed. After each cable, quickly tell whether its endpoints were already connected.",
      "A registry repeatedly merges teams. Which structure can answer whether two people now share a team without traversing all earlier merges?",
      "Gateways add bidirectional links online. Detect redundant links across many updates while avoiding a full traversal per update.",
    ],
    approaches: [
      "Disjoint-set union with find and merge",
      "Compare the endpoint labels directly",
      "Compute a topological ordering",
    ],
    cue: "Connectivity groups merge but never split.",
    recognition:
      "Represent each group by a root. An edge inside one group leaves the partition unchanged.",
    task: "Initially N devices are isolated. After each link activation, add the current number of components to a running total. Output the total after all M activations. Input N M then M zero-based endpoint pairs. N,M ≤ 1000. Self-links and duplicates are valid.",
    rules: [
      "Decrease the component count only when roots differ, then add the count",
      "Decrease the count on every event",
      "Add only the final component count",
    ],
    hint: "A duplicate link still produces a reporting sample.",
    solution:
      "Maintain one component count and one cumulative sum. Report every step, including links that leave the partition unchanged.",
    samples: [
      ["4 3\n0 1\n0 1\n2 3", 8],
      ["3 3\n0 0\n1 2\n0 1", 6],
      ["2 2\n0 1\n1 0", 2],
    ],
    edges: [
      ["1 0", 0],
      ["1 1\n0 0", 1],
    ],
    cpp: `
  int n, m;
  cin >> n >> m;
  vector<int> p(n), size(n, 1);
  iota(p.begin(), p.end(), 0);
  auto root = [&](int v) {
    while (p[v] != v) {
      p[v] = p[p[v]];
      v = p[v];
    }
    return v;
  };
  int groups = n, total = 0;
  while (m--) {
    int a, b;
    cin >> a >> b;
    a = root(a);
    b = root(b);
    if (a != b) {
      if (size[a] < size[b])
        swap(a, b);
      p[b] = a;
      size[a] += size[b];
      --groups;
    }
    total += groups;
  }
  cout << total;`,
    complexity:
      "O(N + M α(N)) amortized time with weighted union and path compression; O(N) space.",
  }),
  pack({
    id: "distances",
    anchor: "graph:network-delay-time",
    label: "Travel costs",
    prompts: [
      "Directed routes have variable positive transit times. Find earliest arrival from one dispatch point to every reachable stop in a sparse network.",
      "A build cache has directed paid links with nonnegative costs. Find minimum total cost from a given node using a minimum-distance frontier.",
      "A routing table has nonnegative link weights. Which method settles the unsettled vertex with smallest known cost?",
    ],
    approaches: [
      "Dijkstra relaxation",
      "Breadth-first hop counting",
      "Choose the cheapest single outgoing edge",
    ],
    cue: "Edge counts do not encode travel cost.",
    recognition:
      "With nonnegative weights the minimum unsettled tentative distance can be finalized.",
    task: "Two repair depots dispatch simultaneously. Count sites reachable from either depot within budget B, including depots. Input N M A C B then M directed triples (from,to,cost). IDs are zero-based, costs are 0..1000, N ≤ 1000, B ≤ 1000000.",
    rules: [
      "Initialize both depots to distance zero and relax outgoing edges",
      "Sum distances from the two depots at each site",
      "Replace every weight with one",
    ],
    hint: "Think of a free virtual starting point linked to both depots.",
    solution:
      "Distances from a virtual source give the minimum cost from either depot. Count finite distances within budget.",
    samples: [
      ["5 3 0 3 2\n0 1 4\n3 1 1\n1 2 1", 4],
      ["4 2 1 2 0\n2 3 0\n1 0 3", 3],
      ["3 1 0 0 1\n0 2 2", 1],
    ],
    edges: [
      ["1 0 0 0 0", 1],
      ["3 0 0 2 9", 2],
    ],
    cpp: `
  int n, m, a, c, b;
  cin >> n >> m >> a >> c >> b;
  vector<vector<pair<int, int>>> g(n);
  while (m--) {
    int u, v, w;
    cin >> u >> v >> w;
    g[u].push_back({v, w});
  }
  vector<int> d(n, 1000000000);
  priority_queue<pair<int, int>, vector<pair<int, int>>,
                 greater<pair<int, int>>>
      q;
  d[a] = d[c] = 0;
  q.push({0, a});
  if (a != c)
    q.push({0, c});
  while (!q.empty()) {
    auto [cost, u] = q.top();
    q.pop();
    if (cost != d[u])
      continue;
    for (auto [v, w] : g[u])
      if (cost + w < d[v]) {
        d[v] = cost + w;
        q.push({d[v], v});
      }
  }
  cout << count_if(d.begin(), d.end(), [&](int x) { return x <= b; });`,
    complexity:
      "O((V + E) log(V + E + 1)) time and O(V + E) space with a lazy heap.",
  }),
  pack({
    id: "prefix-state",
    anchor: "dynamic-programming:house-robber",
    label: "Dependent decisions",
    prompts: [
      "Choose nonadjacent paid shifts in a fixed sequence to maximize total pay. What state captures the best value for each prefix?",
      "Adjacent sampling slots interfere. Each slot has a different benefit. Find the maximum benefit of selected nonadjacent slots in linear time.",
      "A row of potential booths has individual profits. Adjacent booths cannot open together. Choose a maximum-profit subset.",
    ],
    approaches: [
      "Compare skipping the last item with taking it plus an earlier compatible prefix",
      "Always take the highest remaining individual profit",
      "Take every other item starting at the larger endpoint",
    ],
    cue: "Condition on whether the last slot is used.",
    recognition:
      "Taking the last slot excludes its neighbor. Skipping it leaves the optimal value for the previous prefix.",
    task: "After recording a sample, a rover must skip the next TWO slots. Each available slot has a nonnegative value. Find the maximum total. Input N followed by N values between 0 and 1000, N ≤ 1000.",
    rules: [
      "For prefix length i, compare best[i-1] with value[i-1] + best[max(0,i-3)]",
      "Combine the current value with best[i-2]",
      "Always choose the largest remaining value first",
    ],
    hint: "Count how many preceding slots conflict with a chosen slot.",
    solution:
      "With two blocked neighbors, the last compatible prefix ends three positions earlier. The empty prefix contributes zero.",
    samples: [
      ["5\n5 6 1 5 8", 14],
      ["4\n4 8 7 5", 9],
      ["3\n2 9 8", 9],
    ],
    edges: [
      ["0", 0],
      ["1\n0", 0],
    ],
    cpp: `
  int n;
  cin >> n;
  vector<int> best(n + 1);
  for (int i = 1, x; i <= n; ++i) {
    cin >> x;
    best[i] = max(best[i - 1], x + best[max(0, i - 3)]);
  }
  cout << best[n];`,
    complexity:
      "O(N) time and O(N) space. A fixed-size rolling buffer also suffices.",
  }),
  pack({
    id: "greedy",
    anchor: "greedy:non-overlapping-intervals",
    label: "Resource scheduling",
    prompts: [
      "One room must host the maximum number of fixed, equally valuable reservations. End times may touch start times.",
      "A receiver may accept a maximum count of non-overlapping transmissions with known start and finish times. All transmissions have equal value.",
      "Select as many fixed rehearsal slots as possible on one stage. Each slot must be taken in full and has the same reward.",
    ],
    approaches: [
      "Choose a compatible reservation finishing earliest",
      "Choose the shortest remaining reservation",
      "Choose the earliest start first",
    ],
    cue: "Which choice leaves at least as much time for every subsequent booking?",
    recognition:
      "Exchange the first chosen booking with an earliest finisher. This keeps every later compatible booking available.",
    task: "A scanner needs G time units to reset after each accepted job. Bookings have fixed start and end times and equal value. Return the maximum count. Input N G followed by N pairs with 0 ≤ start < end ≤ 10000, N,G ≤ 1000.",
    rules: [
      "Take the earliest finishing feasible job and require next start ≥ finish + G",
      "Choose jobs by shortest reset-adjusted duration",
      "Ignore reset whenever bookings touch",
    ],
    hint: "The same reset applies to every accepted job.",
    solution:
      "Adding a uniform reset keeps the ordering of finish times. An earliest feasible finish leaves the earliest possible next availability.",
    samples: [
      ["4 2\n0 2\n2 3\n4 5\n7 8", 3],
      ["3 1\n0 5\n1 2\n3 4", 2],
      ["3 0\n3 5\n0 2\n2 3", 3],
    ],
    edges: [
      ["0 5", 0],
      ["2 4\n0 1\n4 5", 1],
    ],
    cpp: `
  int n, g;
  cin >> n >> g;
  vector<pair<int, int>> jobs;
  for (int i = 0, s, e; i < n; ++i) {
    cin >> s >> e;
    jobs.push_back({e, s});
  }
  sort(jobs.begin(), jobs.end());
  int next = 0, count = 0;
  for (auto [e, s] : jobs)
    if (s >= next) {
      ++count;
      next = e + g;
    }
  cout << count;`,
    complexity: "O(N log(N+1)) time and O(N) storage.",
  }),
];
