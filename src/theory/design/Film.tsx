import WatchFilm, { type Chapter } from "../film/WatchFilm";
import { StoryDiagram, type Diagram } from "../film/StoryDiagram";
import type { DesignLab } from "./content";
import { paymentCode } from "./models";

type Frame = Chapter & { diagram: Diagram };
function frame(name: string, title: string, seconds: number, labels: string[], result: string, en: string, hinglish: string, code?: string): Frame {
  return { name, title, seconds, en, hinglish, code, diagram: {
    labels, links: labels.length === 4 ? [[0,1],[1,2],[2,3]] : [[0,1],[1,2]], active: labels.length - 1, result,
  } };
}

const films: Record<DesignLab, Frame[]> = {
  payments: [
    frame("conditional", "The switch grows", 12, ["Checkout", "Method switch", "Card or wallet"], "Adding vouchers changes dispatch",
      "Checkout receives a method and chooses an adapter. With a fixed switch, every new payment method requires a new branch.", "Checkout ko method milta hai aur adapter choose hota hai. Fixed switch mein har naye payment method ke liye branch add karni padegi.", paymentCode.switch),
    frame("strategy", "Pick a strategy at composition", 13, ["Checkout", "Registry lookup", "Gateway interface", "Voucher strategy"], "Only the selected strategy runs",
      "A registry selects an implementation by method. Checkout calls a small interface. Register a voucher and the checkout code stays the same.", "Registry method ke hisaab se implementation choose karti hai. Checkout chhota interface call karta hai. Voucher register karo, checkout code wahi rehta hai.", paymentCode.registry),
    frame("testing", "Substitute a fake gateway", 12, ["Test", "Checkout", "Fake adapter"], "Record the call and return a controlled result",
      "Inject a fake that returns a decline. Check the outcome and count calls. No external payment service is needed to test checkout policy.", "Ek fake inject karo jo decline return kare. Result aur calls count karo. Checkout policy test karne ke liye real payment service ki zaroorat nahi.", "new Checkout(Map.of(\"card\", fake));"),
  ],
  parking: [
    frame("compatibility", "A compact car arrives", 12, ["Compact car", "Allocation policy", "Compact or large bay"], "Compatibility is different from selection",
      "A compact car fits either bay. Choose the smallest compatible free bay to keep the larger one available for a van.", "Compact car dono bays mein fit hoti hai. Sabse chhota compatible free bay choose karo, taaki van ke liye bada bay bacha rahe."),
    frame("entry", "Claim a bay and issue a ticket", 13, ["Enter", "Check compatibility", "Allocate bay", "Publish ticket"], "Keep the transition under one lock",
      "Keep check, allocation and ticket creation under the same lock. Two arrivals cannot acquire the last free bay at the same time.", "Check, allocation aur ticket creation ek hi lock mein rakho. Do arrivals ek saath aakhri bay claim nahi kar sakti.", "synchronized String enter(String plate, String kind, boolean smallest)"),
    frame("exit", "An old exit arrives again", 12, ["Exit command", "Ticket already closed", "Later occupant stays"], "Validate ticket state before releasing",
      "A repeated exit checks the old ticket before touching the bay. The new occupant may already have a different active ticket.", "Repeat exit mein bay ko touch karne se pehle purana ticket check karo. Naye vehicle ka apna active ticket ho sakta hai."),
  ],
  traffic: [
    frame("balance", "Route to healthy instances", 11, ["Incoming traffic", "Load balancer", "Healthy fleet"], "Admission is limited by live capacity",
      "The load balancer spreads admitted work across healthy instances. In this model each instance can handle at most one hundred requests per second.", "Load balancer accepted requests healthy instances mein baant ta hai. Is model mein har instance ek second mein sau requests handle karta hai."),
    frame("cache", "Separate cache hits from misses", 11, ["Application", "Cache lookup", "Miss goes to database"], "Only misses consume database capacity",
      "A cache hit avoids one database operation. If the cache is bypassed, each admitted request reaches the database.", "Cache hit ek database operation bachata hai. Cache bypass ho toh har accepted request database tak pahunchti hai."),
    frame("limit", "Find the second bottleneck", 12, ["More app instances", "More cache misses", "Database limit"], "Scaling a tier can expose a downstream limit",
      "Adding application instances can increase the requests sent to the database without increasing completions. The model gives throughput estimates under fixed assumptions.", "App instances add karne se database tak zyada requests ja sakti hain, bina more completions ke. Yeh model fixed assumptions ke saath estimate deta hai."),
  ],
  cache: [
    frame("fill", "The cache starts empty", 11, ["Read", "Cache miss", "Database value", "Fill for TTL"], "A miss reads the owner and fills the cache",
      "On the first read, there is no cached value. Fetch the current database value and attach an expiration time.", "Pehli read par cached value nahi hai. Database se current value lo aur expiry time ke saath cache mein rakho."),
    frame("write", "The cached value outlives a write", 13, ["Write database", "New source value", "Old cached value"], "Database commit alone cannot refresh a cache",
      "The database update succeeds. If nothing invalidates the cached value, a read can still return the earlier version until expiry.", "Database update ho gaya. Cache invalidate nahi kiya toh expiry tak read purani value de sakti hai."),
    frame("burst", "A hot key expires", 12, ["Burst of reads", "All miss together", "One shared fill"], "Coalescing reduces simultaneous origin reads",
      "Several callers may check a hot key before anyone fills it. Coalescing those misses lets one caller fetch while the others wait for its result.", "Hot key ko kai callers ek saath miss karte hain. Coalescing mein ek caller fetch karta hai aur baaki result ka wait karte hain."),
  ],
  delivery: [
    frame("reserve", "Inventory succeeds, caller times out", 13, ["Order service", "Inventory service", "Stored reservation"], "Retry the same intent with the same key",
      "Inventory records the reservation before the response is lost. A retry with the same key obtains the recorded result.", "Inventory reservation record karti hai, phir response kho jaata hai. Wahi key use karne par retry ko stored result milta hai."),
    frame("receipt", "The worker loses an acknowledgement", 13, ["Queue", "Worker commit", "Ack lost", "Redelivery"], "One effect can still involve multiple deliveries",
      "The worker commits an effect, but the acknowledgement is lost. A second delivery checks the stored receipt before repeating any work.", "Worker effect commit karta hai, par acknowledgement kho jaata hai. Dobara delivery par kaam repeat karne se pehle receipt check hoti hai."),
    frame("recover", "Bound retries and recover deliberately", 12, ["Failed work", "Bounded retries", "Dead letter"], "Investigate the cause before replay",
      "Set a retry budget. Persistent failures move to a dead letter queue. Someone diagnoses the failure and decides whether and when to replay.", "Retry budget set karo. Persistent failure dead letter queue mein jaata hai. Cause samajh kar decide karo ki replay kab karna hai."),
  ],
  shortener: [
    frame("estimate", "Use different budgets for reads and writes", 12, ["Daily creates", "Storage estimate", "Peak resolve rate"], "Record the units and workload assumptions",
      "A shortener reads more than it writes in our example. Estimate peak requests per second and multiply records, bytes and retention for logical storage.", "Is example mein shortener writes se zyada reads karta hai. Peak requests per second estimate karo, aur records, bytes aur retention se storage nikaalo."),
    frame("claim", "Claim one unique short code", 11, ["Create request", "Base62 code", "Unique store"], "Random candidates can collide",
      "Base sixty-two shortens the representation of an integer. It does not guarantee unique random draws. Claim the resulting code in a unique store.", "Base sixty-two integer ki representation chhoti karta hai. Random draws unique nahi hote. Code ko unique store mein claim karo.", "links(code PRIMARY KEY, destination, owner_id, expires_at)"),
    frame("resolve", "Follow a redirect during failure", 13, ["Resolve request", "Public cache", "Authoritative store", "Redirect or 503"], "A fresh public hit can avoid the origin",
      "A usable public cache hit can serve a redirect. A miss needs the source of truth. During an origin outage that miss reports unavailability.", "Usable public cache hit redirect de sakti hai. Miss ko source of truth chahiye. Origin down ho toh miss unavailable report karti hai."),
  ],
};

export default function DesignFilm({ lab, title, onExplore }: { lab: DesignLab; title: string; onExplore: () => void }) {
  const frames = films[lab];
  return <WatchFilm title={title} subject="" hideHeading showCode chapters={frames}
    visual={(index, progress, still) => <StoryDiagram diagram={frames[index].diagram} progress={still ? 1 : progress} />}
    ending={<button className="primary-btn" onClick={onExplore}>Explore the design</button>} />;
}
