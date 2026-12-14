export const initialCart = {
  caller: 0,
  parameter: 0,
  ids: ["A", "B"],
  copies: 0,
  lists: [["tea"], []],
};
export function cart(
  state: typeof initialCart,
  action: "call" | "rebind" | "replace" | "copy" | "append",
) {
  const { caller, parameter, lists } = state;
  switch (action) {
    case "call":
      return { ...state, parameter: caller };
    case "rebind":
      return { ...state, parameter: 1 - parameter };
    case "replace":
      return { ...state, caller: 1 - caller };
    case "copy":
      return {
        ...state,
        parameter: 1 - caller,
        copies: state.copies + 1,
        ids: state.ids.map((name, i) =>
          i === caller ? name : "copy " + (state.copies + 1),
        ),
        lists: lists.map((list, i) =>
          i === caller ? list : [...lists[caller]],
        ),
      };
    case "append":
      return {
        ...state,
        lists: lists.map((list, i) =>
          i === parameter ? [...list, "lime"] : list,
        ),
      };
  }
}
export const policies = [
  "Direct reference",
  "Unmodifiable view",
  "List.copyOf · mutable Item",
  "Immutable Line snapshot",
] as const;
export function receipt(
  policy: number,
  removed: boolean,
  changed: boolean,
  accessor: boolean,
) {
  const empty = removed || (accessor && policy === 0);
  return {
    basket: empty ? "empty" : changed ? "qty 2" : "qty 1",
    bill:
      empty && policy < 2 ? "empty" : changed && policy < 3 ? "qty 2" : "qty 1",
    blocked: accessor && policy !== 0,
  };
}
export const guards = [
  "Plain fields",
  "Different monitors",
  "Same monitor",
  "Volatile ready",
];
// Conditional on seeing the single true write. No scheduling or liveness claim.
export function observation(guard: number) {
  return guard >= 2 ? [42] : [0, 42];
}
export const operations = [
  "Volatile ++",
  "Atomic increment",
  "Synchronized ++",
  "Two atomic fields",
  "Shared monitor for pair",
];
export function schedule(mode: number, steps: number[]) {
  let value = 0,
    stock = 2,
    reserved = 0;
  const reads: (number | null)[] = [null, null],
    done = [false, false],
    log: string[] = [];
  for (const worker of steps) {
    if ((worker !== 0 && worker !== 1) || done[worker])
      throw Error("Illegal step");
    const who = worker ? "B" : "A";
    if (mode === 0 && reads[worker] === null) {
      reads[worker] = value;
      log.push(who + " reads " + value);
    } else if (mode === 3 && reads[worker] === null) {
      stock--;
      reads[worker] = stock;
      log.push(who + " decreases stock");
    } else {
      done[worker] = true;
      if (mode >= 3) {
        if (mode === 4) stock--;
        reserved++;
        log.push(
          who + (mode === 4 ? " moves one under lock" : " increases reserved"),
        );
      } else {
        value = (reads[worker] ?? value) + 1;
        log.push(who + " stores " + value);
      }
    }
  }
  return { value, stock, reserved, done, log, reads };
}
