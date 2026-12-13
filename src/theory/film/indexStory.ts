import type { Position } from "../../api/theory/contract";
export const chapters = [
  {
    name: "The request",
    title: "Where is order 73?",
    position: { scene: "table", scenario: "hit", frame: "intro" },
    seconds: 8,
    en: "A merchant needs one order out of a million. Shrink the archive to ten orders. Which pages would you open?",
    hinglish:
      "Merchant ko order number seventy-three chahiye. Lakhon orders ki jagah abhi sirf das dekho. Kaun se pages khologe?",
  },
  {
    name: "The scan",
    title: "Read every page",
    position: { scene: "table", scenario: "hit", frame: "T0" },
    seconds: 10,
    en: "Order 73 is on the first page. This full scan still checks every row. Here the order numbers are scattered across pages.",
    hinglish:
      "Order seventy-three pehle page par mil gaya. Phir bhi yeh full scan har row check karega. Dekho, numbers alag-alag pages par bikhre hain.",
  },
  {
    name: "The shortcut",
    title: "Let a separator choose",
    position: { scene: "index", scenario: "hit", frame: "root" },
    seconds: 10,
    en: "Keep the same query. The root splits the keys into three windows. In this index, 73 belongs to the window on the right.",
    hinglish:
      "Query wahi hai. Root ne keys ko teen ranges mein baanta hai. Is index mein seventy-three right waali range mein aata hai.",
  },
  {
    name: "The match",
    title: "Verify at the leaf",
    position: { scene: "index", scenario: "hit", frame: "first" },
    seconds: 8,
    en: "Did we find the order at the root? Only its direction. Here is 73 in the leaf. The query asks for the ID, and the leaf already has it.",
    hinglish:
      "Root par order mila tha? Sirf raasta mila. Ab leaf mein seventy-three dekho. Query ko sirf ID chahiye, aur woh yahin hai.",
  },
  {
    name: "The range",
    title: "Follow the leaf links",
    position: { scene: "index", scenario: "range", frame: "next" },
    seconds: 12,
    en: "Now return IDs from 33 up to, but excluding, 84. Follow the leaves in order. Keep 73 and stop when 84 appears.",
    hinglish:
      "Ab thirty-three se shuru karo. Eighty-four ko include mat karo. Leaf links follow karo, seventy-three rakho aur eighty-four par ruk jao.",
  },
  {
    name: "The trade-off",
    title: "Count the work",
    position: { scene: "index", scenario: "hit", frame: "result" },
    seconds: 10,
    en: "For order 73, the scan visited four pages and the index visited two. These are logical visits. A cached page may need no disk read.",
    hinglish:
      "Order seventy-three ke liye scan ne chaar pages dekhe, index ne do. Yeh logical visits hain. Page cache mein ho toh disk se padhna zaroori nahin.",
  },
] as const;
export function chapterFor(position?: Position | null) {
  if (!position) return 0;
  const exact = chapters.findIndex((c) =>
    Object.entries(c.position).every(
      ([key, v]) => position[key as keyof Position] === v,
    ),
  );
  if (exact >= 0) return exact;
  if (position.scene === "table") return position.frame === "intro" ? 0 : 1;
  if (position.scenario === "range") return 4;
  return position.frame === "result" ? 5 : position.frame === "first" ? 3 : 2;
}
