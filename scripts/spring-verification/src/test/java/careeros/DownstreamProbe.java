package careeros;

import static org.junit.jupiter.api.Assertions.*;
import java.net.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import com.sun.net.httpserver.HttpServer;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.*;
import io.micrometer.tracing.Tracer;

class DownstreamProbe {
    private final Semaphore slots=new Semaphore(1);
    private final List<Long> pauses=new ArrayList<>();
    private long blockedUntil;
    private int calls;
    // Only the idempotent status read is retried. One half-open probe at a time.
    int status(RestClient client) throws InterruptedException {
        if(!slots.tryAcquire())return 429;
        try {
            if(System.nanoTime()<blockedUntil)return 503;
            for(int attempt=0;attempt<3;attempt++){
                int result;
                calls++;
                try {
                    result=client.get().uri("/status").retrieve().toBodilessEntity().getStatusCode().value();
                }catch(RestClientResponseException e){result=e.getStatusCode().value();}
                catch(ResourceAccessException e){result=504;}
                if(result<500)return result;
                if(attempt<2){
                    long pause=20L<<attempt;
                    pauses.add(pause);Thread.sleep(pause);
                }
            }
            blockedUntil=System.nanoTime()+TimeUnit.MILLISECONDS.toNanos(500);
            return 503;
        } finally {slots.release();}
    }
    void exercise(RestClient.Builder builder,Tracer tracer) throws Exception {
        var responses=new ConcurrentLinkedQueue<>(List.of(503,503,200,400,503,503,503,200));
        var headers=new ConcurrentLinkedQueue<String>();
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),4);
        var slow=new CountDownLatch(1);var release=new CountDownLatch(1);
        server.createContext("/status",exchange->{
            try(exchange){
                headers.add(String.valueOf(exchange.getRequestHeaders().getFirst("traceparent")));
                var next=responses.poll();
                if(next==null){
                    slow.countDown();
                    try{release.await(2,TimeUnit.SECONDS);}catch(InterruptedException e){Thread.currentThread().interrupt();}
                }
                exchange.sendResponseHeaders(next==null?200:next,-1);
            }
        });
        server.start();
        try(var worker=Executors.newSingleThreadExecutor()){
            var transport=new SimpleClientHttpRequestFactory();
            transport.setProxy(Proxy.NO_PROXY);
            transport.setConnectTimeout(Duration.ofMillis(500));transport.setReadTimeout(Duration.ofMillis(250));
            var client=builder.requestFactory(transport).baseUrl("http://127.0.0.1:"+server.getAddress().getPort()).build();
            var span=tracer.nextSpan().name("receipt-status").start();
            try(var scope=tracer.withSpan(span)){
                assertEquals(200,status(client));
                assertEquals(List.of(20L,40L),pauses);
                assertEquals(3,headers.size());
                for(var header:headers) assertTrue(header.contains(span.context().traceId()),header);
                var fields=Map.of("event","receipt.status","traceId",span.context().traceId(),
                    "attempts",Integer.toString(calls),"outcome","recovered");
                var json=new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(fields);
                assertEquals(4,new com.fasterxml.jackson.databind.ObjectMapper().readTree(json).size());
                org.slf4j.LoggerFactory.getLogger(getClass()).atInfo()
                    .addKeyValue("traceId",span.context().traceId()).addKeyValue("attempts",calls)
                    .log(json);
            }finally{span.end();}
            assertEquals(400,status(client));assertEquals(4,calls);
            assertEquals(503,status(client));assertEquals(7,calls);
            assertEquals(503,status(client));assertEquals(7,calls);
            Thread.sleep(550);
            assertEquals(200,status(client));assertEquals(8,calls);
            var waiting=worker.submit(()->status(client));
            try{
                assertTrue(slow.await(2,TimeUnit.SECONDS));
                assertEquals(429,status(client));
                assertEquals(503,waiting.get(3,TimeUnit.SECONDS));
            }finally{release.countDown();}
        } finally {server.stop(0);}
    }
}
