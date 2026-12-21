import { probe, type Lab } from "./scenario.js";
export const availability = ["resilience", "client", "breaker", "recovery"];
// This trusted fixture is launched only inside the restricted sidecar.
export const downstream = `import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.nio.file.*;
class Dependency {
 public static void main(String[] args)throws Exception{
  var server=HttpServer.create(new InetSocketAddress("127.0.0.1",8100),4);
  var calls=new java.util.concurrent.atomic.AtomicInteger();
  server.createContext("/price",request->{
   try(request){
    int n=calls.incrementAndGet();
    if(n>8){request.sendResponseHeaders(429,-1);return;}
    Files.writeString(Path.of("seen"),"x",StandardOpenOption.CREATE,StandardOpenOption.APPEND);
    if(args[0].equals("slow"))try{Thread.sleep(550);}catch(InterruptedException ignored){}
    int after=args[0].equals("retry")?1:2;
    request.sendResponseHeaders(n<=after?503:200,-1);
   }
  });
  server.start();Files.createFile(Path.of("ready"));
 }
}`;
const adapter = `
class Pricing {
 boolean live()throws Exception{
  var c=(java.net.HttpURLConnection)java.net.URI.create("http://127.0.0.1:8100/price").toURL().openConnection();
  c.setConnectTimeout(150);c.setReadTimeout(150);
  try{return c.getResponseCode()==200;}finally{c.disconnect();}
 }
}
`;
export const outages: Lab[] = availability.map((seed) => {
  const retry = seed === "resilience",
    slow = seed === "client",
    recover = seed === "recovery";
  const action = retry
    ? `if(pricing.live())return live;
   Thread.sleep(30);return pricing.live()?live:backup;`
    : slow
      ? `try{return pricing.live()?live:backup;}catch(java.net.SocketTimeoutException late){return backup;}`
      : `if(failures>=2&&!probe)return backup;
   if(pricing.live()){failures=0;return live;}
   failures++;return backup;`;
  const solution =
    adapter +
    `@RestController class Api {
 final Pricing pricing=new Pricing();
 int failures;
 @GetMapping("/api/quote/{id}")
 public synchronized Object price(@PathVariable String id,@RequestParam(defaultValue="false") boolean probe)throws Exception{
   var live=Map.of("id",id,"source","live");
   var backup=Map.of("id",id,"source","backup");
   ${action}
 }
}`;
  return {
    seed,
    solution,
    starter: adapter + "// Implement the quote controller.",
    broken: retry
      ? solution.replace("Thread.sleep(30);return pricing.live()?live:backup;", "return backup;")
      : slow
        ? solution.replace("return backup;", "return live;")
        : solution.replace("failures>=2", "failures>=3"),
    rule:
      "GET /api/quote/{id} returns {id,source:live|backup}. " +
      (retry
        ? "The fixed upstream rejects the first request (503). Back off 30 ms and retry once. Success needs no retry."
        : slow
          ? "The upstream stalls 550 ms. Fall back on read timeout without retry."
          : "Two 503 responses open the circuit. Serve backup without another call. " +
            (recover ? "A ?probe=true request may re-open live traffic on 200." : "")) +
      " Use Pricing. The peer records one x per call.",
    steps: (h) => {
      const id = h ? "B" : "A";
      const call = (n: number, ok: boolean, test = false) =>
        probe(
          "GET",
          "/quote/" + id + (test ? "?probe=true" : ""),
          null,
          200,
          { id, source: ok ? "live" : "backup" },
          { broker: "x".repeat(n) },
        );
      return retry
        ? [call(2, true), call(3, true)]
        : slow
          ? [call(1, false)]
          : [
              call(1, false),
              call(2, false),
              call(2, false),
              ...(recover ? [call(3, true, true), call(4, true)] : []),
            ];
    },
    flow: "Local HTTP dependency → counted calls → fixed outage → fallback or recovery. The probe flag replaces a wall-clock reset interval.",
    hint: "Failure par har request retry kare toh load aur badhta hai. Budget pehle decide karo.",
    defense:
      "Which requests can safely retry after a timeout? How would you bound jitter, concurrency and total latency?",
    change:
      "Require one half-open probe after consecutive failures. Keep ordinary traffic on fallback until the probe succeeds.",
  };
});
