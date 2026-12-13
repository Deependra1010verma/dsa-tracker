// Server-only authored questions. Active views are explicit projections of this module.
import { expandedPacks } from "./expanded.js";
export const variantSeeds = [0, 1, 2] as const;
export type VariantSeed = typeof variantSeeds[number];
type Fixture = { input: string; output: string };
const orderSource = `#include <iostream>
#include <queue>
#include <vector>

int main() {
    int jobs, edges;
    if (!(std::cin >> jobs >> edges)) return 0;
    std::vector<std::vector<int>> outgoing(jobs);
    std::vector<int> remaining(jobs);
    for (int i = 0; i < edges; ++i) {
        int before, after;
        std::cin >> before >> after;
        outgoing[before].push_back(after);
        ++remaining[after];
    }
    std::queue<int> ready;
    for (int i = 0; i < jobs; ++i)
        if (remaining[i] == 0) ready.push(i);

    int rounds = 0, processed = 0;
    while (!ready.empty()) {
        auto batch = ready.size();
        ++rounds;
        for (std::size_t i = 0; i < batch; ++i) {
            const int job = ready.front();
            ready.pop();
            ++processed;
            for (int next : outgoing[job])
                if (--remaining[next] == 0) ready.push(next);
        }
    }
    std::cout << (processed == jobs ? rounds : -1) << '\\n';
}`;
const budgetSource = `#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    int modules, budget;
    if (!(std::cin >> modules >> budget)) return 0;
    std::vector<long long> best(budget + 1);
    for (int i = 0; i < modules; ++i) {
        int cost, value;
        std::cin >> cost >> value;
        for (int b = budget; b >= cost; --b)
            best[b] = std::max(best[b], best[b - cost] + value);
    }
    std::cout << best[budget] << '\\n';
}`;

type Choice = { id: string; label: string };
type Check = { choices: readonly Choice[]; expected: string; explanation: string; hint: string };
export type Pack = {
  ref: string; anchor: string; label: string;
  blind: Check & { prompts: readonly [string, string, string] };
  transfer: Check & { prompt: string; samples: readonly [Fixture, Fixture, Fixture]; edgeCases: readonly Fixture[]; source: string; complexity: string };
};

export const challengePacks = [
  {
    ref: "dsa-ordering@1", anchor: "graph:course-schedule", label: "Prerequisite planning",
    blind: {
      prompts: [
        "A museum team needs to install exhibits. Every instruction says that one installation must finish before another can begin. The team wants any valid execution order, or a report that the instructions cannot all be followed.",
        "A repair shop can prepare devices independently except where a supplier requires a completed part from another job. The coordinator needs one valid job order and must detect circular requirements.",
        "A documentation release has an editable list of statements saying one section must be approved before another. Return a valid sequence for all sections or explain why none exists.",
      ],
      choices: [
        { id: "order", label: "Topological ordering" }, { id: "paths", label: "Single-source shortest paths" },
        { id: "sets", label: "Disjoint-set union" }, { id: "sort", label: "Sort once by initial prerequisite count" },
      ],
      expected: "order",
      hint: "Try identifying what makes a job eligible to run and how finishing it changes eligibility.",
      explanation: "Directed prerequisites constrain a sequence. Completing an eligible vertex removes its outgoing constraints. If vertices remain after eligibility is exhausted, there is a cycle. A static sort of initial counts cannot account for those changes.",
    },
    transfer: {
      prompt: "A marine research station upgrades sensors in rounds. Each upgrade takes one full round and the team can perform any number of ready upgrades in parallel. An upgrade unlocked in a round must wait until the next one. Find the minimum number of rounds, or return -1 if some upgrades cannot finish. The first line gives the number of upgrades and requirements. Each following pair gives the required upgrade before the dependent upgrade. IDs start at zero.",
      choices: [
        { id: "batch", label: "Freeze the ready set at each round's start and count completed upgrades." },
        { id: "immediate", label: "Run any newly unlocked upgrade in the same round." },
        { id: "component", label: "Count undirected connected components." },
      ],
      expected: "batch",
      hint: "Separate the upgrades available when a round begins from ones it unlocks.",
      explanation: "A ready batch can run together without delaying any successor. Each dependency takes one additional round. If fewer than all upgrades are processed, a cycle remains.",
      samples: [
        { input: "5 4\n0 2\n1 2\n2 3\n2 4", output: "3" },
        { input: "5 4\n0 1\n1 2\n2 1\n3 4", output: "-1" },
        { input: "6 4\n0 2\n2 3\n3 5\n1 5", output: "4" },
      ],
      edgeCases: [{ input: "0 0", output: "0" }, { input: "3 0", output: "1" }, { input: "1 1\n0 0", output: "-1" }],
      source: orderSource,
      complexity: "O(V + E) time and O(V + E) space. Freezing a batch adds the minimum-round constraint to prerequisite ordering.",
    },
  },
  {
    ref: "dsa-knapsack@1", anchor: "dynamic-programming:partition-equal-subset-sum", label: "Single-use choices",
    blind: {
      prompts: [
        "A workshop needs to allocate sealed battery packs to a station. Every listed pack can be used once. Determine whether a selection meets a requested capacity exactly.",
        "A community archive has individual sealed paper bundles. Each bundle may be selected once. Determine whether a request for exactly a given number of sheets can be filled without splitting a bundle.",
        "A field team can borrow standalone water containers, each listed once with a fixed volume. Determine whether a selection can hold exactly the requested volume.",
      ],
      choices: [
        { id: "once", label: "0/1 knapsack reachability" }, { id: "repeat", label: "Unbounded knapsack reachability" },
        { id: "greedy", label: "Greedy choice by largest remaining size" }, { id: "window", label: "Sliding window over listed items" },
      ],
      expected: "once",
      hint: "Represent what can already be reached before considering the next indivisible item.",
      explanation: "Reachability must track both the amount and which items have been considered. Greedy fails when an early choice blocks a valid combination. A window would require contiguity, which the selection allows you to skip.",
    },
    transfer: {
      prompt: "A storm-response crew can take distinct repair modules into the field. Each module has a positive battery cost and a non-negative estimated benefit. At most one of each listed module fits in the kit, and the total cost must stay within the battery budget. Maximize the combined benefit. The first line contains the number of modules and budget. Each next pair gives one module's cost and benefit.",
      choices: [
        { id: "down", label: "Update the capacity table from high capacity to low for each module." },
        { id: "up", label: "Update capacities from low to high, using fresh states in the same pass." },
        { id: "density", label: "Take the next module with highest benefit per cost until none fits." },
      ],
      expected: "down",
      hint: "A capacity update needs the best value from the previous module.",
      explanation: "A descending pass reads only states for previous modules, so a module cannot contribute twice. Unused budget is allowed and equal-cost modules remain separate entries.",
      samples: [
        { input: "4 6\n4 9\n3 7\n3 7\n1 1", output: "14" },
        { input: "3 8\n5 12\n4 10\n4 10", output: "20" },
        { input: "3 7\n4 8\n3 5\n8 30", output: "13" },
      ],
      edgeCases: [{ input: "2 0\n1 4\n2 3", output: "0" }, { input: "1 8\n3 9", output: "9" }, { input: "0 12", output: "0" }],
      source: budgetSource,
      complexity: "O(nB) time and O(B) space for budget B. The transfer maximizes benefit within a budget instead of checking for an exact total.",
    },
  },
  ...expandedPacks,
] satisfies Pack[];

export const packForAnchor = (anchor: string) => challengePacks.find((pack) => pack.anchor === anchor);
export const packByRef = (ref: string) => challengePacks.find((pack) => pack.ref === ref);
