// Second hints are served only through the existing assistance gate.
export const coaching: Record<string, string> = {
  forms:
    "Pehle 0 aur 1.5 try karo. Input edit hote hi purani confirmation hatao, warna galat amount valid dikhega.",
  responsive:
    "Phone ki width se minimum column bada hua toh horizontal scroll aayega. Long SKU ko bhi wrap karke dekho.",
  focus: "Menu se dialog kholo. Escape ke baad Tab dabao aur dekho focus kahan se aage badhta hai.",
  closures:
    "List khulte hi koi item active nahi hai. Pehli Down key par index 0 chahiye, phir last se first par wrap karo.",
  promises:
    "Pehle a, phir ab bhejo. Agar a ka reply baad mein aaye toh latest result ko overwrite mat karo, error bhi purana ho sakta hai.",
  unions:
    "Pending fail ho toh Paid ka result mat hatao. Har panel ke liye loading, data aur error alag rakho.",
  architecture:
    "9 aur 20 ko string ki tarah sort karke dekho. Number compare karo aur equal values ka original order bachao.",
  keys: "Reply band karne par Proposal khula rehna chahiye. Har node ka open state alag rakho.",
  state:
    "Tea zero par Remove do baar dabao. Quantity ko zero par roko, phir usi quantity se total nikalo.",
  effects:
    "A do baar aaye toh ek baar count karo. Reconnect ke baad bhi ek hi listener active hona chahiye.",
  races:
    "Save se pehle wala flag yaad rakho. Request fail ho toh wahi value dikhao aur retry ka button kholo.",
  storage:
    "Back aur refresh dono try karo. Confirm hone par memory aur session ki dono copies hatao.",
  "http-cache":
    "Page do fail hua toh pehle page ko rakho. Retry ke baad common ID ki ek hi row dikhni chahiye.",
  performance:
    "Note badalne par count same hai. Add entry par count badla hai, isliye dono updates ko alag check karo.",
  guard: "API ka 0 valid ho sakta hai, lekin string '0' nahi. Truthiness se pehle type check karo.",
  escape:
    "Customer ka <b> bhi note ka hissa hai. Text node mein likho taaki brackets gayab na hon.",
  receiver:
    "Method ko alag pass karne par this badal sakta hai. Callback ke andar object se method bulao.",
  queue:
    "Dono clicks ko ek hi purana count mila. Callback chale tab latest count se increment karo.",
  identity:
    "Order badlo aur dekho draft kis receipt ke saath gaya. Row number ki jagah receipt ID se jodo.",
  mutate: "Andar ka field badla par object wahi hai. Badli hui branch ki nayi copy banao.",
  subscribe:
    "Reconnect se pehle purane listener ko hatao. Warna ek event par dono callbacks chalenge.",
  pager:
    "Response aane par effect dobara chala? Dependencies mein sirf woh values rakho jo request badalti hain.",
  toast:
    "Pehla toast dismiss karke turant doosra kholo. Purana timer doosre ko band nahi karna chahiye.",
  route: "pushState ke baad view khud badlo. Browser Back ke liye popstate par URL dobara padho.",
  todo: "Same naam ke do tasks banao. Remove karte waqt sirf chuni hui ID hatao.",
  tabs: "Arrow se selection aur keyboard focus saath badlo. Tab se list ke bahar nikal paana chahiye.",
  clock:
    "Start do baar dabane par seconds double speed se kam hue? Naya interval banane se pehle active timer check karo.",
  theme: "Reload par saved theme pehle padho. Default theme likhne se purani choice mit sakti hai.",
  stock:
    "Teen parts hone par Add aur zero par Use try karo. Har update ko dono limits ke andar rakho.",
  ledger:
    "401 milte hi purani receipts hatao. Naya session shuru ho toh pehle page se data dobara lao.",
  receipts:
    "409 par latest revision padhkar retry karo. Wahi request dobara bhejte waqt key mat badlo.",
  reserve: "422 ka matlab buffer toot raha hai. Quantity badlo. 409 par pehle latest stock padho.",
  return:
    "Return mein stock badhta hai. Limit check karne se pehle latest stock padho aur replay par dobara add mat karo.",
};
export const followup: Record<string, string> = {
  todo: "How would offline edits sync if two operators remove the same task?",
  tabs: "How would you load slow panels on demand without moving keyboard focus?",
  clock: "How would you keep elapsed time accurate after a background tab resumes?",
  theme: "How would you support the OS preference until a user overrides it?",
  tree: "How would you lazily fetch deep folders while preserving expansion and keyboard focus?",
  stock: "How would you prevent two clerks from using the last part?",
  ledger: "What should support tell a customer if their session expires during a save?",
  receipts: "Which checks must the service enforce if five units must always remain available?",
  reserve: "How would you handle a lost response after a reservation has committed?",
  return: "How would you explain a rejected return and reconcile a late retry with support?",
};
