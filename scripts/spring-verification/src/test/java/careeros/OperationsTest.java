package careeros;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import javax.crypto.SecretKey;
import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.availability.*;
import org.springframework.cache.CacheManager;
import org.springframework.context.ApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionTemplate;
import org.junit.jupiter.api.*;

@SpringBootTest(classes={OrderFixture.class,ReceiptApi.class,ReceiptService.class,ReceiptApiTest.Local.class,AdvancedReceipts.class},
    webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,properties={
    "server.address=127.0.0.1","spring.jpa.open-in-view=false","spring.jpa.hibernate.ddl-auto=validate",
    "spring.jpa.properties.hibernate.cache.use_second_level_cache=true",
    "spring.jpa.properties.hibernate.cache.region.factory_class=jcache",
    "spring.jpa.properties.hibernate.javax.cache.provider=com.github.benmanes.caffeine.jcache.spi.CaffeineCachingProvider",
    "management.endpoint.health.probes.enabled=true","management.endpoints.web.exposure.include=health,metrics",
    "management.tracing.sampling.probability=1.0"})
@org.springframework.boot.test.autoconfigure.actuate.observability.AutoConfigureObservability
@DirtiesContext @AutoConfigureMockMvc
class OperationsTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired SecretKey signingKey;
    @Autowired @Qualifier("revoked") Set<String> revoked;
    @Autowired ReceiptService receipts;
    @Autowired CacheManager caches;
    @Autowired jakarta.persistence.EntityManagerFactory factory;
    @Autowired ApplicationContext app;
    @Autowired io.micrometer.core.instrument.MeterRegistry meters;
    @Autowired DeliveryWorker worker;
    @Autowired TransactionTemplate tx;
    @Autowired com.zaxxer.hikari.HikariDataSource pool;
    final String path="/api/reviews/buyer/A";
    final List<String> sql=ReceiptApiTest.sql;
    String token(String scope,int seconds,String audience,String id) throws Exception {
        var jwt=new SignedJWT(new JWSHeader(JWSAlgorithm.HS256),new JWTClaimsSet.Builder()
            .subject("buyer").issuer("urn:fixture").audience(audience).jwtID(id).claim("scope",scope)
            .expirationTime(Date.from(Instant.now().plusSeconds(seconds))).build());
        jwt.sign(new MACSigner(signingKey));
        return "Bearer "+jwt.serialize();
    }
    String token(String scope) throws Exception{return token(scope,300,"receipts",UUID.randomUUID().toString());}
    @BeforeEach void reset(){
        caches.getCache("reviews").clear();factory.getCache().evictAll();
        jdbc.execute("truncate receipts,pending_dispatch,notifications");
        receipts.create("buyer",new NewReceipt("A",100,null)); sql.clear();
    }
    @Autowired io.micrometer.tracing.Tracer tracer;
    @Autowired org.springframework.web.client.RestClient.Builder client;
    @Test void crossInstanceCache(@org.junit.jupiter.api.io.TempDir java.nio.file.Path dir)throws Exception{
        int port;
        try(var free=new java.net.ServerSocket(0,1,java.net.InetAddress.getByName("127.0.0.1"))){port=free.getLocalPort();}
        var sharedRedis=redis.embedded.RedisServer.newRedisServer().bind("127.0.0.1").port(port)
            .setting("dir "+dir).setting("maxmemory 16mb").setting("appendonly no").setting("save \"\"").build();
        var a=new RedisReceiptTest();
        var b=new RedisReceiptTest();
        java.util.function.Supplier<String> database=()->jdbc.queryForObject("select coalesce(review,'pending') from receipts where ref='A'",String.class);
        sharedRedis.start();
        try{
            assertEquals("+OK",a.command(port,"SET receipt:buyer:A pending EX 30"));
            for(boolean abort:List.of(true,false)){
                tx.executeWithoutResult(status->{
                    jdbc.update("update receipts set review='approved' where ref='A'");
                    org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                        new org.springframework.transaction.support.TransactionSynchronization(){
                            public void afterCommit(){
                                try{assertEquals(":1",a.command(port,"DEL receipt:buyer:A"));}
                                catch(Exception e){throw new IllegalStateException(e);}
                            }
                        });
                    assertEquals("pending",b.readThrough(port,database));
                    if(abort)status.setRollbackOnly();
                });
                if(abort){
                    assertEquals("pending",database.get());
                    assertEquals("pending",b.command(port,"GET receipt:buyer:A"));
                }
            }
            assertNull(b.command(port,"GET receipt:buyer:A"));
            assertEquals("approved",database.get());
            // A paused pre-commit reader publishes an old value after eviction.
            a.command(port,"SET receipt:buyer:A pending PX 500");
            assertEquals("pending",b.readThrough(port,database));
            for(int i=0;i<60&&a.command(port,"GET receipt:buyer:A")!=null;i++)Thread.sleep(25);
            assertNull(a.command(port,"GET receipt:buyer:A"));
            var gate=new CyclicBarrier(2);
            var loads=new java.util.concurrent.atomic.AtomicInteger();
            try(var executor=Executors.newFixedThreadPool(2)){
                var tasks=List.of(a,b).stream().map(client->(Callable<String>)()->{
                    assertNull(client.command(port,"GET receipt:buyer:A"));
                    gate.await(2,TimeUnit.SECONDS);
                    if("+OK".equals(client.command(port,"SET lease:buyer:A yes NX PX 4000"))){
                        loads.incrementAndGet();
                        client.command(port,"SET receipt:buyer:A "+database.get()+" EX 30");
                    }
                    for(int i=0;i<50;i++){
                        var value=client.command(port,"GET receipt:buyer:A");
                        if(value!=null)return value;
                        Thread.sleep(20);
                    }
                    return "timeout";
                }).toList();
                for(var reply:executor.invokeAll(tasks))assertEquals("approved",reply.get());
            }
            assertEquals(1,loads.get());
        }finally{sharedRedis.stop();}
        assertEquals("approved",b.readThrough(port,database));
        sharedRedis.start();
        try{
            assertEquals("+OK",a.command(port,"SET receipt:buyer:A approved EX 30"));
            assertEquals("approved",b.readThrough(port,()->fail("expected Redis hit")));
        }finally{sharedRedis.stop();}
        System.out.println("REDIS two clients: rollback, commit eviction, stale fill, TTL, 2 misses / 1 load, outage, restart");
    }
    @Test void downstream() throws Exception {new DownstreamProbe().exercise(client,tracer);}
    private long successfulReads(){
        return meters.find("http.server.requests").tag("uri","/api/reviews/{tenant}/{ref}")
            .tag("method","GET").tag("status","200").timers().stream()
            .mapToLong(io.micrometer.core.instrument.Timer::count).sum();
    }
    @Test void relay() throws Exception {
        long before=successfulReads();
        var auth=token("read write");
        mvc.perform(get(path).header("Authorization",auth)).andExpect(status().isOk());
        mvc.perform(put(path).header("Authorization",auth).header("If-Match","\"0\"").content("reviewed"))
            .andExpect(status().isNoContent());
        assertNull(caches.getCache("reviews").get(new ReceiptKey("buyer","A")));
        new ReceiptDelivery(jdbc).exercise();
        mvc.perform(get(path).header("Authorization",auth)).andExpect(jsonPath("$.text").value("reviewed"));
        assertFalse(receipts.create("buyer",new NewReceipt("A",100,null)).created());
        assertEquals(0,jdbc.queryForObject("select count(*) from pending_dispatch",Integer.class));
        assertEquals(before+2,successfulReads());
    }
    @Test void bearerAccess() throws Exception {
        mvc.perform(get("/receipts/A").header("Authorization","Basic "+Base64.getEncoder()
            .encodeToString("buyer:invalid-fixture".getBytes()))).andExpect(status().isUnauthorized());
        mvc.perform(get(path)).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("authentication_required"));
        for(var bad:List.of("Bearer invalid",token("read",-180,"receipts","expired"),token("read",300,"wrong","wrong")))
            mvc.perform(get(path).header("Authorization",bad)).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("authentication_required"));
        var valid=token("read",300,"receipts","t1");
        mvc.perform(get(path).header("Authorization",valid)).andExpect(status().isOk());
        mvc.perform(get("/api/reviews/other/A").header("Authorization",valid)).andExpect(status().isForbidden());
        mvc.perform(put(path).header("Authorization",valid).header("If-Match","\"0\"").content("denied")).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("access_denied"));
        revoked.add("t1");
        mvc.perform(get(path).header("Authorization",valid)).andExpect(status().isUnauthorized());
        assertNull(jdbc.queryForObject("select review from receipts",String.class));
        mvc.perform(put("/api/reviews/other/A").header("Authorization",token("write"))
            .header("If-Match","\"0\"").content("denied")).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("access_denied"));
    }
    @Test void browserPolicy() throws Exception {
        var origin="https://desk.example";
        for(var host:List.of(origin,"https://unrelated.example")){
            var result=mvc.perform(options("/desk/receipts").header("Origin",host)
                .header("Access-Control-Request-Method","POST").header("Access-Control-Request-Headers","content-type,x-csrf-token"));
            if(host.equals(origin))result.andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Origin",origin));
            else result.andExpect(status().isForbidden()).andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
        }
        var login=mvc.perform(post("/desk/login").with(csrf()).param("username","buyer").param("password","demo-fixture"))
            .andExpect(status().is3xxRedirection()).andReturn();
        var session=(MockHttpSession)login.getRequest().getSession(false);
        var body=ReceiptApiTest.body.replace("A","B");
        mvc.perform(post("/desk/receipts").session(session).contentType("application/json").content(body)).andExpect(status().isForbidden());
        mvc.perform(post("/desk/receipts").session(session).with(csrf().useInvalidToken()).contentType("application/json").content(body)).andExpect(status().isForbidden());
        assertEquals(1,jdbc.queryForObject("select count(*) from receipts",Integer.class));
        mvc.perform(post("/desk/receipts").session(session).with(csrf()).contentType("application/json").content(body)).andExpect(status().isOk());
        assertEquals(2,jdbc.queryForObject("select count(*) from receipts",Integer.class));
    }
    @Test void sessionEnds() throws Exception {
        var login=mvc.perform(post("/desk/login").with(csrf()).param("username","buyer").param("password","demo-fixture"))
            .andExpect(status().is3xxRedirection()).andReturn();
        var session=(MockHttpSession)login.getRequest().getSession(false);
        mvc.perform(get(path).session(session)).andExpect(status().isUnauthorized());
        session.invalidate();
        mvc.perform(post("/desk/receipts").with(csrf()).contentType("application/json").content(ReceiptApiTest.body))
            .andExpect(status().is3xxRedirection());
        assertEquals(1,jdbc.queryForObject("select count(*) from receipts",Integer.class));
    }
    @Test void versionAndCache() throws Exception {
        var auth=token("read write");
        try(var workers=Executors.newFixedThreadPool(4)){
            var start=new CyclicBarrier(4);
            Callable<Integer> read=()->{
                start.await(4,TimeUnit.SECONDS);
                return mvc.perform(get(path).header("Authorization",auth)).andReturn().getResponse().getStatus();
            };
            for(var f:workers.invokeAll(Collections.nCopies(4,read)))assertEquals(200,f.get());
        }
        assertEquals(1,sql.size());
        sql.clear();
        mvc.perform(get(path).header("Authorization",auth)).andExpect(header().string("ETag","\"0\""));
        assertTrue(sql.isEmpty());
        caches.getCache("reviews").clear();
        var stats=factory.unwrap(org.hibernate.SessionFactory.class).getStatistics();
        stats.setStatisticsEnabled(true);
        stats.clear();
        assertTrue(factory.getCache().contains(ReceiptRow.class,new ReceiptKey("buyer","A")));
        mvc.perform(get(path).header("Authorization",auth)).andExpect(status().isOk());
        assertTrue(sql.isEmpty());
        assertTrue(stats.getSecondLevelCacheHitCount()>0);
        System.out.println("L2 hits "+stats.getSecondLevelCacheHitCount());
        stats.setStatisticsEnabled(false);
        mvc.perform(put(path).header("Authorization",auth).header("If-Match","\"0\"").content("approved")).andExpect(status().isNoContent());
        assertNull(caches.getCache("reviews").get(new ReceiptKey("buyer","A")));
        mvc.perform(put(path).header("Authorization",auth).header("If-Match","\"0\"").content("late")).andExpect(status().isPreconditionFailed());
        mvc.perform(get(path).header("Authorization",auth)).andExpect(header().string("ETag","\"1\"")).andExpect(jsonPath("$.text").value("approved"));
        assertEquals("approved",jdbc.queryForObject("select review from receipts",String.class));
        System.out.println("CACHE four readers 1 SELECT, warm 0, L2 0, after edit "+sql);
    }
    @Autowired ReviewStore store;
    @Test void rolledBackReview(){
        var key=new ReceiptKey("buyer","A");
        var initial=store.read(key);
        tx.executeWithoutResult(status->{
            store.update(key,0,"temporary");
            status.setRollbackOnly();
        });
        assertSame(initial,store.read(key));
        assertNull(jdbc.queryForObject("select review from receipts",String.class));
    }
    @Test void probes() throws Exception {
        var ops=token("ops");
        mvc.perform(get("/actuator/metrics").header("Authorization",token("read"))).andExpect(status().isForbidden());
        AvailabilityChangeEvent.publish(app,ReadinessState.REFUSING_TRAFFIC);
        try {
            mvc.perform(get("/actuator/health/readiness").header("Authorization",ops)).andExpect(status().isServiceUnavailable());
            mvc.perform(get("/actuator/health/liveness").header("Authorization",ops)).andExpect(status().isOk());
        } finally {AvailabilityChangeEvent.publish(app,ReadinessState.ACCEPTING_TRAFFIC);}
        mvc.perform(get("/actuator/health/readiness").header("Authorization",ops)).andExpect(status().isOk());
    }
    @Test void competingEdits() throws Exception {
        var credential=token("write");
        var gate=new CyclicBarrier(2);
        try(var workers=Executors.newFixedThreadPool(2)){
            Callable<Integer> edit=()->{
                gate.await(3,TimeUnit.SECONDS);
                return mvc.perform(put(path).header("Authorization",credential)
                    .header("If-Match","\"0\"").content(Thread.currentThread().getName())).andReturn().getResponse().getStatus();
            };
            var a=workers.submit(edit);var b=workers.submit(edit);
            assertEquals(Set.of(204,412),Set.of(a.get(),b.get()));
        }
        assertEquals(1,jdbc.queryForObject("select revision from receipts",Integer.class));
        assertFalse(receipts.create("buyer",new NewReceipt("A",100,null)).created());
    }
    @Test void telemetry() throws Exception {
        var auth=token("read");
        mvc.perform(get(path).header("Authorization",auth)).andExpect(status().isOk());
        var timer=meters.get("http.server.requests").tag("uri","/api/reviews/{tenant}/{ref}").tag("status","200").timer();
        assertTrue(timer.count()>=1 && timer.totalTime(TimeUnit.NANOSECONDS)>0);
        try(var a=pool.getConnection();var b=pool.getConnection()){
            assertEquals(2,meters.get("hikaricp.connections.active").gauge().value());
        }
    }
    @Test void saturation() throws Exception {
        var gate=new CountDownLatch(1);var entered=new CountDownLatch(1);
        try {
            org.slf4j.MDC.put("requestId","synthetic-7");
            var first=tx.execute(status->worker.process(entered,gate));
            assertTrue(entered.await(2,TimeUnit.SECONDS));
            var second=worker.process(entered,gate);
            assertThrows(org.springframework.core.task.TaskRejectedException.class,()->worker.process(entered,gate));
            assertTrue(second.cancel(false));
            gate.countDown();
            assertEquals("synthetic-7:false",first.get(3,TimeUnit.SECONDS));
            assertTrue(second.isCancelled());
        } finally {gate.countDown();org.slf4j.MDC.remove("requestId");}
    }
}
