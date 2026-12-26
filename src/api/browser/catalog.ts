import { uiTasks } from "../learning/uiTasks.js";
const repairs = [
  ["guard", "narrowing", "Validate an unknown response"],
  ["delegation", "rendering", "Delegated inventory controls"],
  ["escape", "security", "Render customer text safely"],
  ["receiver", "debugging", "Preserve a method receiver"],
  ["queue", "event-loop", "Queued state changes"],
  ["identity", "keys", "Reordered receipt drafts"],
  ["mutate", "state", "Immutable assignments"],
  ["subscribe", "effects", "Disconnect a live feed"],
  ["pager", "effects", "Fetch once per page"],
  ["toast", "effects", "Dismissible confirmation"],
  ["route", "next-routing", "Browser history and client routing"],
] as const;
const more = [
  ...repairs,
  ["form-checks", "testing", "Test a quantity form"],
  ["feed-checks", "testing", "Test a reconnecting feed"],
  ["profile", "performance", "Profile the product list"],
  ["product", "next-rendering", "Static product routes and client loading"],
  ["revalidate", "next-cache", "Refresh a stale price"],
  ["radio", "focus", "Change · keyboard shipping choice"],
  ["menu", "focus", "Delayed · action menu"],
  ["undo", "event-loop", "Change · cancellable batch"],
  ["flush", "event-loop", "Delayed · coalesce notifications"],
  ["envelope", "narrowing", "Change · discriminate a response"],
  ["totals", "narrowing", "Delayed · aggregate safe values"],
  ["uncertain", "api-recovery", "Change · lost acknowledgement"],
  ["abort", "api-recovery", "Delayed · reconcile a cancelled save"],
  ["todo", "state", "Task queue"],
  ["tabs", "focus", "Keyboard tabs"],
  ["tree", "keys", "Folder explorer"],
  ["clock", "effects", "Countdown and progress"],
  ["theme", "storage", "Remember a theme"],
  ["limit", "forms", "Change · merchant limit"],
  ["tickets", "forms", "Delayed · ticket capacity"],
  ["basket", "state", "Change · order discount"],
  ["stock", "state", "Delayed · parts counter"],
  ["overlap", "races", "Slow receipt page and partial failure"],
  ["ledger", "api-recovery", "Session and paged receipts"],
  ["receipts", "api-recovery", "Receipt inventory · connected API"],
  ["reserve", "api-recovery", "Change · safety buffer"],
  ["return", "api-recovery", "Delayed · return stock"],
] as const;
export const browserChains = [
  ["ui-forms", "ui-limit", "ui-tickets"],
  ["ui-state", "ui-basket", "ui-stock"],
  ["ui-receipts", "ui-reserve", "ui-return"],
  ["ui-focus", "ui-radio", "ui-menu"],
  ["ui-queue", "ui-undo", "ui-flush"],
  ["ui-guard", "ui-envelope", "ui-totals"],
  ["ui-ledger", "ui-uncertain", "ui-abort"],
] as const;
export const browserPilots = [
  ...uiTasks.map(
    (t) => [("ui-" + t.seed) as `ui-${typeof t.seed}`, t.topic, t.id + "/write", t.title] as const,
  ),
  ...more.map(
    ([s, t, name]) =>
      [
        ("ui-" + s) as `ui-${typeof s}`,
        "frontend:" + t,
        uiTasks.some((q) => q.topic === "frontend:" + t)
          ? uiTasks.find((q) => q.topic === "frontend:" + t)!.id + "/write"
          : "frontend:" + t,
        name,
      ] as const,
  ),
];
export const isGuidedBrowser = (id: string) =>
  uiTasks.some((t) => "ui-" + t.seed === id) || repairs.some(([s]) => "ui-" + s === id);
export const isBrowser = (id: string) => id.startsWith("ui-");
export const connected = (id: string) =>
  id === "ui-intake" || id === "ui-routing" || id === "ui-overlap" ||
  browserChains[6].some((x) => x === id) ||
  browserChains[2].some((x) => x === id);
export const deliveryPaths=["Api.java","Entry.java","Entries.java","Migration.java","Runbook.md"];
export const webPath = (path: string) =>
  deliveryPaths.includes(path) || path === "Checks.json" || /^[A-Za-z][A-Za-z0-9_-]{0,45}\.(tsx?|jsx?|css|html)$/.test(path);
