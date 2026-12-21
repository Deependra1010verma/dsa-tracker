export const uiFeedback: Record<
  string,
  Record<"task" | "test" | "change" | "repair" | "signature", string>
> = {
  "ui-forms@1": {
    task: "Build a form for whole cents from 1 to 5000. Reject decimals and blank input. Show a labeled field and announce accepted totals.",
    test: "Enter 0, 1.5 and 5001 before submitting 250 by keyboard.",
    change:
      "The cap now changes per merchant. How do you avoid accepting 250 after switching to a cap of 100?",
    repair:
      "Store raw input separately, derive validity against the current policy and revalidate server-side. Test a cap change while the form is dirty.",
    signature: "() => React.JSX.Element",
  },
  "ui-responsive@1": {
    task: "Render three inventory panels. Use one column on phones and distribute available space on wide screens. Preserve reading order.",
    test: "At 320px and 1100px a long unbroken product identifier must remain visible without page overflow.",
    change:
      "The parent becomes a 280px sidebar on desktop. Would a viewport breakpoint still work?",
    repair:
      "Use intrinsic grid tracks or a container query. Test the actual sidebar width and minimum content size.",
    signature: "() => React.JSX.Element",
  },
  "ui-focus@1": {
    task: "Open a modal navigation menu, name it, provide an explicit close button and restore keyboard focus.",
    test: "Open with Enter. Verify Escape and the close button both return to the trigger.",
    change: "The trigger disappears on successful navigation. Where should focus land?",
    repair:
      "Move focus to the destination heading with tabIndex -1 after the route commits. Use the trigger only when it remains mounted.",
    signature: "() => React.JSX.Element",
  },
  "ui-closures@1": {
    task: "Filter a fixed list of locations by prefix. Use a labeled combobox, arrow navigation, Enter, Escape and pointer selection.",
    test: "Type b, move to Berlin, accept it. Handle a miss and clear the active option when the query changes.",
    change:
      "An asynchronous refresh removes the active suggestion. Why might Enter choose the wrong city?",
    repair:
      "Track the active ID, clear it if missing and derive aria-activedescendant only from the visible results. Invalidate earlier requests.",
    signature: "() => React.JSX.Element",
  },
  "ui-promises@1": {
    task: "Wait 200 ms after the last edit. Abort earlier work and ignore a stale completion even when the transport ignores cancellation.",
    test: "Blank input must not fetch. Resolve B before A and reject a third request. Keep the new result and show the failure.",
    change: "The user clears input while JSON parsing is underway. Is abort alone sufficient?",
    repair:
      "Invalidate the operation on every edit and check ownership after parsing. Test a deferred parser and an unmount.",
    signature: "({find}:{find:(q:string,s:AbortSignal)=>Promise<string>}) => React.JSX.Element",
  },
  "ui-unions@1": {
    task: "Load two independent counters from an injected API. Validate the count at runtime. Keep the working panel visible if its sibling fails.",
    test: "Return zero for Paid and a string for Pending. Retry only Pending and recover with 3.",
    change:
      "Both widgets now share one endpoint. How do you avoid two requests while retaining partial errors?",
    repair:
      "Fetch once per resource key, parse each field independently and expose separate states. Deduplicate concurrent refreshes and invalidate by owner.",
    signature: "({load}:{load:(name:string)=>Promise<unknown>}) => React.JSX.Element",
  },
  "ui-architecture@1": {
    task: "Filter rows by reference and toggle numeric amount ordering. Keep stable ties and avoid changing the input order.",
    test: "Amounts 9, 20 and 9 must sort numerically. Query a missing reference then clear it.",
    change:
      "The data is paged remotely. Why does sorting three visible rows give a misleading result?",
    repair:
      "Include sort, filter and tie breaker in the server contract. Reset the cursor on change. Local sorting covers only one page.",
    signature: "() => React.JSX.Element",
  },
  "ui-keys@1": {
    task: "Render a finite nested discussion with independent expansion buttons. Use stable comment IDs and retain disclosure on parent rerenders.",
    test: "Collapse the root. Verify the child is absent, then reopen and expand the reply with Enter.",
    change: "Persist a deep selection after a branch is reordered. Which key survives?",
    repair:
      "Store expansion by immutable IDs above the subtree. Validate acyclicity on incoming data and virtualize long flat visible paths.",
    signature: "() => React.JSX.Element",
  },
  "ui-state@1": {
    task: "Increment and decrement two product quantities. Compute total cents from immutable quantities. Never go below zero.",
    test: "Add two teas at 125 and one bun at 80. Remove three teas and verify 80 remains.",
    change:
      "An older stock refresh reduces availability during edits. Should it overwrite the cart?",
    repair:
      "Reconcile by SKU and inventory revision. Preserve requested quantities, explain shortages and ask before changing the order.",
    signature: "() => React.JSX.Element",
  },
  "ui-effects@1": {
    task: "Subscribe to an injected stream. Show each event ID once, derive unread count and allow clearing unread state.",
    test: "Replay the same ID twice. Remount under Strict Mode and ensure one subscription remains. Mark read and send another ID.",
    change: "The user switches tenants, which may reuse IDs. How do you isolate messages?",
    repair:
      "Scope state to owner, unsubscribe on identity changes, invalidate queued callbacks and drop old events before rendering the new tenant.",
    signature:
      "({subscribe}:{subscribe:(receive:(id:string)=>void)=>()=>void}) => React.JSX.Element",
  },
  "ui-races@1": {
    task: "Flip a review flag immediately, serialize saves, and restore the prior flag on explicit rejection. Offer another attempt.",
    test: "Hold the first promise, check the pending state and prevent a second submission. Reject then retry successfully.",
    change:
      "A timeout leaves the remote result unknown. Can you safely show a definitive rollback?",
    repair:
      "Distinguish explicit refusal from timeout. Read current server state and retry with the same operation identity when supported. Preserve the pending intent.",
    signature: "({save}:{save:(next:boolean)=>Promise<void>}) => React.JSX.Element",
  },
  "ui-storage@1": {
    task: "Capture a contact name, review it and return for corrections. Restore a nonsensitive local draft after reload and clear it on confirmation.",
    test: "Blank names cannot continue. Back must preserve edits. Confirm and reload to prove the draft was removed.",
    change: "Two tabs save different names. How can you avoid silent last-writer wins?",
    repair:
      "Use separate draft IDs and version checks. Present both copies on conflict. Clear only the confirmed version and scope by owner.",
    signature: "() => React.JSX.Element",
  },
  "ui-http-cache@1": {
    task: "Load two rows at a time with a cursor and append on intersection. Provide a keyboard Load more fallback, deduplicate by ID and stop at the end.",
    test: "Supply overlapping pages A B and B C. Trigger concurrent requests and verify exactly A B C with a terminal state.",
    change: "The feed can reorder between pages. What contract prevents permanent gaps?",
    repair:
      "Require a stable snapshot or compound cursor and reconcile newer items separately. A client Set removes duplicates but cannot recover missed rows.",
    signature:
      "({load}:{load:(cursor:string)=>Promise<{ids:string[];next:string|null}>}) => React.JSX.Element",
  },
  "ui-performance@1": {
    task: "Keep a draft editor responsive without rerendering a stable summary row. Make actual count changes visible.",
    test: "Compare row commits before and after typing a note. Increment count and require one new summary commit.",
    change: "A locale context update rerenders a memoized row. Is memo broken?",
    repair:
      "Context consumers can rerender independently of prop equality. Read locale in a narrow adapter and profile before optimizing.",
    signature: "() => React.JSX.Element",
  },
};
