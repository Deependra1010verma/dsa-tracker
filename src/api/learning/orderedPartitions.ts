export const splitWidths = [1, 2, 3] as const;
export type SplitWidth = typeof splitWidths[number];
export const splitTrees = {
  left: "Combine from the left",
  right: "Combine from the right",
  balanced: "Combine as a balanced tree",
} as const;
export type SplitTree = keyof typeof splitTrees;
export const splitPlans = splitWidths.flatMap((width) =>
  (Object.keys(splitTrees) as SplitTree[]).map((tree) => ({ width, tree })));

export function splitAndCombine<T, A>(
  values: readonly T[], width: SplitWidth, tree: SplitTree, fold: (rows: readonly T[]) => A, combine: (left: A, right: A) => A,
) {
  const chunks: T[][] = [];
  for (let start = 0; start < values.length; start += width) chunks.push(values.slice(start, start + width));
  const partials = chunks.map(fold);
  const merges: { left: A; right: A; result: A }[] = [];
  function merge(left: A, right: A) {
    const result = combine(left, right);
    merges.push({ left, right, result });
    return result;
  }
  function balanced(start: number, end: number): A {
    if (end - start === 1) return partials[start];
    const middle = start + Math.floor((end - start) / 2);
    return merge(balanced(start, middle), balanced(middle, end));
  }
  const result = !partials.length ? fold([])
    : tree === "left" ? partials.reduce(merge)
      : tree === "right" ? partials.reduceRight((right, left) => merge(left, right))
        : balanced(0, partials.length);
  return { chunks, partials, result, merges };
}

// This deterministic harness preserves partition order and has no thread scheduling assumptions.
export const javaSplitHarness = `    static <T, A> A planned(List<T> input, int width, String tree,
            Function<List<T>, A> fold, BinaryOperator<A> combine) {
        if (input.isEmpty()) return fold.apply(List.of());
        var partials = new ArrayList<A>();
        for (int start = 0; start < input.size(); start += width) {
            partials.add(fold.apply(input.subList(start, Math.min(start + width, input.size()))));
        }
        if (tree.equals("balanced")) return balanced(partials, 0, partials.size(), combine);
        if (tree.equals("right")) {
            A result = partials.getLast();
            for (int i = partials.size() - 2; i >= 0; i--) result = combine.apply(partials.get(i), result);
            return result;
        }
        A result = partials.getFirst();
        for (int i = 1; i < partials.size(); i++) result = combine.apply(result, partials.get(i));
        return result;
    }

    static <A> A balanced(List<A> parts, int start, int end, BinaryOperator<A> combine) {
        if (end - start == 1) return parts.get(start);
        int middle = start + (end - start) / 2;
        return combine.apply(balanced(parts, start, middle, combine), balanced(parts, middle, end, combine));
    }`;
