export const indexTitle = "Finding One in a Million";
export const cueVersion = "dbms.finding-one-in-a-million@1/narration@2";
export const cues = {
  intro: [
    "A merchant calls about one order in a table with a million rows. Follow the query through ten sample orders to see what the index changes.",
    "Merchant ko lakhon orders mein se ek order chahiye. Das sample orders par query chala kar dekho index raasta kaise badalta hai.",
  ],
  table: [
    "A table page holds several rows. The sequential plan checks each table page for qualifying rows. One page visit can lead to several key inspections.",
    "Ek table page mein kai rows hain. Is scan mein har table page khulta hai aur har row ki key check hoti hai.",
  ],
  root: [
    "The root stores separators and child pointers. Compare the starting key to the separators to choose one child. These entries guide the search.",
    "Root mein separators aur child pointers hain. Starting key ko separators se compare karo aur ek child chuno.",
  ],
  predict: [
    "Pause before opening the next page. Use the separator rule or the current upper bound to make a prediction.",
    "Agla page kholne se pehle ruk jao. Separator rule ya upper bound dekh kar prediction karo.",
  ],
  first: [
    "A leaf stores sorted keys and row locators. Read this leaf to find a match or prove that the point key is absent from its window.",
    "Leaf mein sorted keys aur row locators hain. Is window mein key milegi ya pata chalega ki woh maujood nahin hai.",
  ],
  range: [
    "This model checks keys from the start of each leaf. Keep the keys inside the range. Follow the right link only if more keys could qualify.",
    "Is model mein har leaf ki pehli key se jaanch shuru hoti hai. Range ke andar waali keys rakho. Leaf khatam ho jaaye aur aage match mil sakta ho, toh right link follow karo.",
  ],
  result: [
    "The same rows can come from very different paths. A page already in memory can still count as a logical visit. A broad query can make a sequential scan the better plan.",
    "Same rows alag raaston se mil sakti hain. Memory mein maujood page bhi logical visit count hota hai. Bahut rows waali query ke liye sequential scan behtar ho sakta hai.",
  ],
} as const;
