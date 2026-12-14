import type { PilotRef } from "../../../api/theory/javaPilot";
import type { Chapter } from "../../film/WatchFilm";

export type Scene = Chapter & { lines: string[]; active: number };
function scene(
  name: string,
  title: string,
  en: string,
  hinglish: string,
  code: string,
  active: number,
): Scene {
  const lines = code.split("|");
  const words = Math.max(en.split(" ").length, hinglish.split(" ").length);
  return {
    name,
    title,
    en,
    hinglish,
    lines,
    active,
    seconds: Math.max(7, Math.ceil(words / 2) + 1),
    code: lines.join("\n"),
  };
}
const patch =
  'var cart = new ArrayList<>(|    List.of("tea"));|edit(cart);||void edit(List<String> p) {|  p.add("lime");|  p = new ArrayList<>();|  p.add("ice");|}';
const receipt =
  "record Bill(List<Item> items) {|  Bill {|    // was: a live view|    items = List.copyOf(items);|  }|}";
const plain =
  "// Writer|data = 42;|ready = true;||// Reader|if (ready) use(data);";
const lock = (key: string) =>
  "synchronized (gate) {|  data = 42;|  ready = true;|}||synchronized (" +
  key +
  ") {|  if (ready) use(data);|}";
const race =
  "volatile int count = 0;||// A and B each run count++|int local = count;|local = local + 1;|count = local;";
const pair =
  "synchronized (gate) {|  stock--;|  reserved++;|}|// Observer|synchronized (gate) {|  audit(stock, reserved);|}";
export const stories: Record<
  PilotRef,
  {
    opening: string;
    scenes: Scene[];
    recall: string;
    link: PilotRef;
    bridge: string;
  }
> = {
  "java.alias@1": {
    opening: "The café adds lime and ice. Why does only lime reach your cart?",
    scenes: [
      scene(
        "One cart",
        "A name holds a reference",
        "Cart leads to one list. Follow the line to find its contents.",
        "Cart se line follow karo. Tea us list mein hai jahan line pahunchti hai.",
        patch,
        0,
      ),
      scene(
        "Call",
        "Two names reach A",
        "Java passes values. The parameter receives a copy of the reference, so both paths reach the same list.",
        "Java value pass karta hai. Reference ki copy mili, isliye dono raaste usi list tak jaate hain.",
        patch,
        2,
      ),
      scene(
        "Append",
        "One edit, two observers",
        "Predict what cart sees. Adding lime changes the one object both names reach.",
        "Socho cart mein kya dikhega. Lime usi object mein judta hai jo dono ko dikh raha hai.",
        patch,
        5,
      ),
      scene(
        "Rebind",
        "Only p moves",
        "A new empty list gives the parameter a new destination. Watch the caller’s line stay still.",
        "Nayi list banne par sirf parameter ka raasta badla. Caller ki line wahin rahi.",
        patch,
        6,
      ),
      scene(
        "Second append",
        "Ice lands in B",
        "Now follow the parameter again. Ice goes into the second list, beyond the caller’s path.",
        "Ab parameter ki line dekho. Ice doosri list mein gaya, jahan cart se nahi pahunch sakte.",
        patch,
        7,
      ),
      scene(
        "Return",
        "The parameter leaves scope",
        "The parameter disappears on return. The caller can still reach tea and lime in the original list.",
        "Return ke baad parameter hat gaya. Cart se ab bhi tea aur lime milte hain.",
        patch,
        8,
      ),
      scene(
        "Copy contents",
        "A second structure",
        "This shallow copy creates separate slots. A deep copy would also duplicate the mutable objects you need to isolate.",
        "Shallow copy se slots alag hue. Deep copy mein zaroori mutable objects ki bhi alag copies banti hain.",
        "var next = new ArrayList<>(|    cart);|// Same String elements",
        0,
      ),
    ],
    recall:
      "If a method clears a map and then assigns a new map to its parameter, which operation reaches its caller?",
    link: "java.snapshot@1",
    bridge: "Who can still change a saved receipt?",
  },
  "java.snapshot@1": {
    opening:
      "A customer paid for one ticket. Can a later basket edit rewrite the receipt?",
    scenes: [
      scene(
        "At checkout",
        "The boundary is open",
        "A record fixes its field binding. The caller still has a path to the very same basket.",
        "Record ka field final hai. Lekin caller ke paas ab bhi usi basket ka raasta hai.",
        "record Bill(List<Item> items) {}|var bill = new Bill(basket);|basket.clear();",
        1,
      ),
      scene(
        "Delete",
        "The receipt loses its row",
        "Clearing the basket removes the receipt entry too. A final field cannot stop edits through an alias.",
        "Basket khaali kiya toh receipt ki entry bhi gayi. Final field se doosre raaste ki edit nahi rukti.",
        "record Bill(List<Item> items) {}|var bill = new Bill(basket);|basket.clear();",
        2,
      ),
      scene(
        "Try a view",
        "Replay checkout · live view",
        "Try again with an unmodifiable view. It blocks edits through the view but follows every backing list change.",
        "Ab unmodifiable view lagao. View se edit rukti hai, lekin asli list ka har badlav phir bhi dikhta hai.",
        "// In the compact constructor|items = Collections|    .unmodifiableList(items);|// basket.clear() still visible",
        2,
      ),
      scene(
        "Snapshot",
        "Copy the slots at entry",
        "Replace the view with a snapshot before checkout completes. The receipt now owns a stable list structure.",
        "Checkout ke waqt view ki jagah snapshot lo. Ab receipt ki list ke slots alag hain.",
        receipt,
        3,
      ),
      scene(
        "Edit quantity",
        "Both paths still reach one Item",
        "The supplier changes the item quantity. A shallow copy kept the same element reference, so the receipt changes too.",
        "Supplier ne quantity badli. Shallow copy mein wahi Item hai, isliye receipt par bhi nayi quantity dikhi.",
        "var bill = new Bill(basket);|basket.get(0).qty = 2;|// bill.items().get(0).qty",
        1,
      ),
      scene(
        "Freeze values",
        "Replay · snapshot each quantity",
        "Capture immutable values at checkout instead. A list of immutable strings already has this useful property.",
        "Checkout par immutable values rakh lo. Strings ki list mein yeh faayda pehle se milta hai.",
        "record Line(int qty) {}|record Bill(List<Line> lines) {}|var bill = new Bill(basket.stream()|  .map(i -> new Line(i.qty))|  .toList());",
        3,
      ),
      scene(
        "Accessor",
        "Check every way out",
        "This bill exposes an unmodifiable list of immutable lines. Mutable internal items would need protection on the way out too.",
        "Yahan list unmodifiable hai aur lines immutable hain. Mutable items hote toh accessor par bhi protection chahiye hoti.",
        "basket.get(0).qty = 2;|var paid = bill.lines();|// paid.get(0).qty() stays 1",
        1,
      ),
    ],
    recall:
      "A customer keeps a reference to a mutable Date. What should a booking constructor and its getter each protect?",
    link: "java.alias@1",
    bridge: "Trace the caller’s path to the item",
  },
  "java.publish@1": {
    opening: "The dashboard says ready. Is it safe to read the new price?",
    scenes: [
      scene(
        "Two workers",
        "One message, two shared fields",
        "Start at zero with a false flag. Only one writer will ever update these fields.",
        "Shuru mein data zero hai aur flag false. Sirf ek writer inko ek baar badlega.",
        plain,
        0,
      ),
      scene(
        "Prepare",
        "The writer sets the payload",
        "The writer prepares the price before setting the flag. That order holds within this thread.",
        "Writer pehle price rakhta hai, phir flag set karega. Yeh order isi thread ke andar hai.",
        plain,
        1,
      ),
      scene(
        "Signal",
        "A plain flag is insufficient",
        "Suppose the reader sees true. Plain conflicting accesses without happens-before form a data race.",
        "Maan lo reader ko true dikha. Bina happens-before ke ye plain reads aur writes data race banate hain.",
        plain,
        2,
      ),
      scene(
        "Possible reads",
        "Neither value is promised",
        "Seeing the flag alone permits either price. Even seeing the flag at all is never promised here.",
        "Flag dikhne par dono prices possible hain. Yahan flag dikhega, iski bhi guarantee nahi hai.",
        plain,
        5,
      ),
      scene(
        "Two locks",
        "Different monitors leave a gap",
        "Locking different objects leaves no bridge. A later wall clock time alone cannot supply the missing edge.",
        "Alag objects par lock lene se bridge nahi banta. Sirf baad mein chalna kaafi nahi hai.",
        lock("other"),
        5,
      ),
      scene(
        "One lock",
        "Release → acquire on the same gate",
        "Now acquire the same monitor after release. The earlier data write happens-before the protected read.",
        "Release ke baad wahi monitor lo. Ab pehle wali data write, protected read se happens-before judi hai.",
        lock("gate"),
        5,
      ),
      scene(
        "Publish",
        "Volatile write → matching read",
        "Alternatively publish through a volatile flag. Reading that true carries the earlier price write across too.",
        "Doosra tareeka hai volatile flag. Jab reader ko wahi true dikhega, pehle wali price write bhi dikhegi.",
        "volatile boolean ready;|" + plain,
        6,
      ),
      scene(
        "Limit",
        "Visibility ≠ atomic update",
        "The signal can safely publish earlier state. It cannot turn two workers’ increments into indivisible operations.",
        "Signal se pehle ka state publish ho gaya. Lekin do workers ka increment apne aap atomic nahi banega.",
        "volatile boolean ready;|" + plain,
        6,
      ),
    ],
    recall:
      "A different worker acquires the lock first. Can it assume the producer has already written the message?",
    link: "java.reserve@1",
    bridge: "Why can a visible counter still lose updates?",
  },
  "java.reserve@1": {
    opening:
      "Two tickets sold. How could a perfectly visible counter show one?",
    scenes: [
      scene(
        "Read A",
        "One possible schedule",
        "Worker A reads zero. Pause it before the write and let the other worker run.",
        "Worker A ne zero padha. Write se pehle ise roko aur doosre worker ko chalao.",
        race,
        3,
      ),
      scene(
        "Read B",
        "B also reads zero",
        "Worker B sees the latest value too. Neither worker has stored a change yet.",
        "B ko bhi latest value mili. Abhi tak kisi ne nayi value store hi nahi ki.",
        race,
        3,
      ),
      scene(
        "Add",
        "Two private calculations",
        "Each worker adds one to its own observation. They independently arrive at the same number.",
        "Dono apni padhi hui value mein ek jodte hain. Dono ka result ek hi aata hai.",
        race,
        4,
      ),
      scene(
        "Write A",
        "A publishes one",
        "The first write is visible. But the second worker has already calculated its answer.",
        "Pehli write dikh rahi hai. Lekin doosra worker apna result pehle hi nikaal chuka hai.",
        race,
        5,
      ),
      scene(
        "Write B",
        "One increment disappears",
        "The second write replaces one with one. Volatile orders individual accesses but leaves this gap open.",
        "Doosri write ne ek ki jagah phir ek likha. Volatile ke saath bhi yeh gap rehta hai.",
        race,
        5,
      ),
      scene(
        "One operation",
        "Replay · two atomic increments",
        "Use one atomic increment per sale. Whichever goes second now builds on the first result.",
        "Har sale par ek atomic increment karo. Ab jo doosra chalega woh pehle result se aage badhega.",
        "var count = new AtomicInteger();|// Each worker runs|count.incrementAndGet();",
        2,
      ),
      scene(
        "Two counters",
        "Stock + reserved must stay two",
        "Move a ticket from stock to reserved. Between separate atomic calls an auditor can see a ticket missing.",
        "Stock se ticket reserved mein bhejo. Do atomic calls ke beech auditor ko ek ticket kam dikh sakta hai.",
        "// Writer|stock.decrementAndGet();|reserved.incrementAndGet();|// Auditor reads both in gap",
        1,
      ),
      scene(
        "One boundary",
        "Protect the move and the audit",
        "Use one monitor for the whole move and every paired read. The auditor must wait for both changes.",
        "Poore transfer aur audit par wahi lock lo. Ab auditor ko dono changes poore hone tak rukna padega.",
        pair,
        2,
      ),
      scene(
        "Audit",
        "Both tickets accounted for",
        "The reader enters after release and sees a consistent pair. Every participant must use that monitor.",
        "Release ke baad reader ko sahi pair mila. Har reader aur writer ko wahi monitor lena hoga.",
        pair,
        6,
      ),
    ],
    recall:
      "A metric is updated with get followed by set on an atomic variable. Where can another writer intervene?",
    link: "java.publish@1",
    bridge: "Which writes can a reader rely on?",
  },
};
