import { networkRef } from "../../api/theory/contract";


type BilingualCue = readonly [english: string, hinglish: string];
export const narrationRef = networkRef + "/narration@1";

export const journeyCues = {
  opening: [
    [
      "You press Enter. A moment later, a release status page appears.",
      "Aap Enter dabaate ho. Kuch hi pal mein release status page saamne aa jaata hai.",
    ],
    [
      "But this tab starts with a name. How does it know where to send the first message?",
      "Par tab ke paas shuru mein sirf ek naam hai. Pehla message kahaan bhejna hai, yeh browser ko kaise pata chalta hai?",
    ],
  ],
  url: [
    [
      "Read the address bar in three parts. The scheme tells the browser to use HTTPS. The host names the service. The path identifies the page it wants.",
      "Address bar ko teen hisson mein dekho. Scheme browser ko HTTPS use karne ko kehti hai. Host service ka naam hai. Path batata hai ki kaunsa page chahiye.",
    ],
  ],
  lookup: [
    [
      "Start with the device. This browser has no usable cached address, so it asks the operating system. Pause here and make a prediction.",
      "Pehle apne device ko dekho. Browser ke cache mein usable address nahi hai, isliye woh OS se poochhta hai. Yahin ruk kar ek prediction karo.",
    ],
  ],
  cached: [
    [
      "The operating system already knows the address. The answer is still valid, so it comes straight back to the browser.",
      "OS ke paas address pehle se hai. Answer abhi valid hai, isliye seedha browser ko mil jaata hai.",
    ],
    [
      "Watch what stays on the timeline. The browser still needs a connection and still has to fetch the page.",
      "Timeline mein aage ke steps dekho. Browser ko connection bhi banana hai aur page bhi fetch karna hai.",
    ],
  ],
  recurse: [
    [
      "The operating system sends the question to a recursive resolver. Think of it as someone who follows the referrals for you and brings back the result.",
      "OS sawaal recursive resolver ko bhejta hai. Socho, jaise koi aapki taraf se referrals follow kare aur jawaab le aaye.",
    ],
  ],
  root: [
    [
      "Watch the message from the recursive resolver. This cold lookup reaches a root server, which points it toward the servers for dot com.",
      "Recursive resolver se nikalta message dekho. Is cold lookup mein root server batata hai ki dot com ke servers kahaan milenge.",
    ],
  ],
  tld: [
    [
      "The dot com servers know which servers speak for example dot com. They send a referral to that authority.",
      "Dot com ke servers ko pata hai ki example dot com ke authoritative servers kaun se hain. Woh resolver ko unki taraf bhejte hain.",
    ],
  ],
  authority: [
    [
      "Here is the answer this example was looking for: an IPv4 address. The authority supplies the record for the requested hostname.",
      "Ab is example ka jawaab milta hai, ek IPv4 address. Authoritative server requested hostname ka record deta hai.",
    ],
  ],
  absent: [
    [
      "This time the authority returns N X DOMAIN. It is reporting that the name doesn’t exist. That’s a different result from waiting for a reply that never arrives.",
      "Is baar authority N X DOMAIN bhejti hai. Uska jawaab hai ki naam maujood nahi hai. Yeh timeout se alag hai, jahaan jawaab hi nahi milta.",
    ],
  ],
  deliver: [
    [
      "Follow the answer back through the operating system. The browser now has an address it can connect to.",
      "Answer ko OS ke through wapas aata dekho. Ab browser ke paas connection ke liye ek address hai.",
    ],
  ],
  failed: [
    [
      "The negative answer reaches the browser. In this run there is no fallback address or open connection. The request ends here.",
      "Negative answer browser tak aa gaya. Is run mein fallback address ya open connection nahi hai. Request yahin rukti hai.",
    ],
  ],
  tcp: [
    [
      "Watch three messages establish a connection. SYN, SYN ACK, then ACK. Before continuing, decide which layer handles reliability and which protects the traffic.",
      "Teen messages se connection banta dekho. SYN, SYN ACK, phir ACK. Aage badhne se pehle socho, reliability kis layer ki zimmedari hai aur protection kiski?",
    ],
  ],
  tls: [
    [
      "Before sending the page request, the browser checks who is at the other end. It verifies the certificate and the site’s identity, and negotiates keys with the server.",
      "Page request bhejne se pehle browser check karta hai ki doosri taraf kaun hai. Woh certificate aur site identity verify karta hai, aur server ke saath keys negotiate karta hai.",
    ],
  ],
  http: [
    [
      "Now the browser can ask for the releases page. Inside the protected channel, HTTP gives the messages their meaning: a request for a resource, then a status and a response body.",
      "Ab browser releases page maang sakta hai. Protected channel ke andar HTTP messages ka matlab tay karta hai: pehle resource ki request, phir status aur response body.",
    ],
  ],
  render: [
    [
      "The server sent HTML. The browser turns it into a document, calculates the layout, then paints it.",
      "Server ne HTML bheja. Browser usse document banaata hai, layout nikaalta hai aur page paint karta hai.",
    ],
    [
      "Remember the journey as four jobs: find the address, open and protect a connection, fetch the resource, and render it. A repeat visit may reuse some of that work.",
      "Journey ko chaar kaamon se yaad rakho: address dhoondho, connection banao aur protect karo, resource fetch karo, phir render karo. Agli visit mein kuch kaam reuse ho sakta hai.",
    ],
  ],
} as const satisfies Record<string, readonly BilingualCue[]>;

export type CueId = keyof typeof journeyCues;
export const predictionBoundaries = ["lookup", "tcp"] as const;
export {spokenText} from "./speech";
