package careeros;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.concurrent.*;
import javax.sql.DataSource;
import org.junit.jupiter.api.*;
import org.springframework.aop.support.AopUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.SpringBootVersion;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.core.SpringVersion;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.SpringSecurityCoreVersion;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, classes = {OrderFixture.class, OrderFixtureTest.LocalDatabase.class},
    properties = {"server.address=127.0.0.1", "spring.jpa.hibernate.ddl-auto=validate", "spring.jpa.properties.hibernate.cache.use_second_level_cache=false","spring.jpa.open-in-view=false", "spring.main.banner-mode=off"})
@AutoConfigureMockMvc
@DirtiesContext
class OrderFixtureTest {
    @TestConfiguration
    static class LocalDatabase {
        @Bean(destroyMethod = "close") EmbeddedPostgres postgres() throws IOException {
            return EmbeddedPostgres.builder().setServerConfig("listen_addresses", "127.0.0.1")
                .setServerConfig("statement_timeout", "8s").setServerConfig("lock_timeout", "6s").start();
        }
        @Bean DataSource dataSource(EmbeddedPostgres cluster) { return cluster.getPostgresDatabase(); }
    }

    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    @Autowired MockMvc mock;
    @Autowired ObjectMapper json;
    @Autowired ApplicationContext context;
    @Autowired OrderService orders;
    @Autowired ClaimGate claim;
    private JsonNode fixtures;

    @BeforeEach void prepare() throws Exception {
        try(var input=getClass().getResourceAsStream("/verifiedCases.json")) { fixtures=json.readTree(input); }
        reset();
    }

    private void reset() {
        jdbc.execute("TRUNCATE request_receipts, orders, inventory, audit_events RESTART IDENTITY");
        jdbc.update("INSERT INTO inventory VALUES ('PEN',10)");
    }

    private void state(JsonNode fixture) {
        assertEquals(fixture.get("stock").asInt(), jdbc.queryForObject("SELECT available FROM inventory WHERE sku='PEN'", Integer.class), fixture.toString());
        assertEquals(fixture.get("orders").asInt(), jdbc.queryForObject("SELECT count(*) FROM orders", Integer.class), fixture.toString());
        if (fixture.has("audit")) assertEquals(fixture.get("audit").asInt(), jdbc.queryForObject("SELECT count(*) FROM audit_events", Integer.class));
    }

    private static String basic(String username) {
        return "Basic " + Base64.getEncoder().encodeToString((username + ":demo-fixture").getBytes(StandardCharsets.UTF_8));
    }

    private MvcResult submit(String username, String key, int quantity) throws Exception {
        var request=post("/orders").header("Authorization",basic(username)).contentType("application/json")
            .content("{\"sku\":\"PEN\",\"quantity\":" + quantity + "}");
        if(key!=null) request.header("Idempotency-Key",key);
        return mock.perform(request).andReturn();
    }
    private JsonNode body(MvcResult result) throws Exception { return json.readTree(result.getResponse().getContentAsByteArray()); }

    @Test void loopbackServletContainerNavigatesFromPostToOwnedOrder() throws Exception {
        try(var client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build()) {
            var root=URI.create("http://127.0.0.1:"+port+"/orders");
            var create=HttpRequest.newBuilder(root).timeout(Duration.ofSeconds(4))
                .header("Authorization",basic("buyer")).header("Content-Type","application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"sku\":\"PEN\",\"quantity\":2}")).build();
            var result=client.send(create,HttpResponse.BodyHandlers.ofString());
            assertEquals(201,result.statusCode());
            var location=root.resolve(result.headers().firstValue("Location").orElseThrow());
            var read=HttpRequest.newBuilder(location).timeout(Duration.ofSeconds(4))
                .header("Authorization",basic("buyer")).GET().build();
            var retrieved=client.send(read,HttpResponse.BodyHandlers.ofString());
            assertEquals(200,retrieved.statusCode());
            assertEquals(json.readTree(result.body()),json.readTree(retrieved.body()));
            assertEquals(8,jdbc.queryForObject("SELECT available FROM inventory",Integer.class));
        }
    }

    @Test void beanWiringLifecycleScopesMigrationAndExactVersions() {
        assertTrue(context.getBean(LifecycleMarker.class).initialized);
        assertSame(orders,context.getBean(OrderService.class));
        assertNotSame(context.getBean("probe"),context.getBean("probe"));
        assertTrue(AopUtils.isAopProxy(orders));
        assertEquals(3,jdbc.queryForObject("SELECT count(*) FROM flyway_schema_history WHERE success", Integer.class));
        assertEquals("3.5.8", SpringBootVersion.getVersion());
        assertEquals("17.12",jdbc.queryForObject("SHOW server_version",String.class));
        System.out.println("Order fixture versions · Boot " + SpringBootVersion.getVersion() + " · Framework " + SpringVersion.getVersion() +
            " · Security " + SpringSecurityCoreVersion.getVersion() + " · Hibernate " + org.hibernate.Version.getVersionString() +
            " · Java " + Runtime.version() + " · PostgreSQL 17.12");
    }

    @Test void requestAndSecurityCasesMatchLearnerFixture() throws Exception {
        for (JsonNode example : fixtures.get("requests")) {
            reset();
            String id=example.get("id").asText();
            var request=request(org.springframework.http.HttpMethod.valueOf(example.get("method").asText()),example.get("target").asText());
            if(!id.equals("unauthenticated")) request.header("Authorization",basic(id.equals("forbidden")?"viewer":"buyer"));
            if(example.get("method").asText().equals("POST")) request.contentType("application/json").content(example.get("body").asText());
            var result=mock.perform(request).andReturn();
            assertEquals(example.get("status").asInt(),result.getResponse().getStatus(),id);
            if (id.equals("created")) {
                assertEquals("PEN",body(result).get("sku").asText());
                assertEquals(2,body(result).get("quantity").asInt());
                assertEquals("/orders/" + body(result).get("id").asLong(),result.getResponse().getHeader("Location"));
            } else assertEquals(example.get("result").asText(),body(result).get("code").asText());
            state(example);
        }
        System.out.println("HTTP oracle · seven published request cases matched statuses, JSON and committed stock/order counts");
    }

    @Test void ownedResourceValidationAndKeyScope() throws Exception {
        var created=submit("buyer","same_scope",2);
        assertEquals(201,created.getResponse().getStatus());
        String url=created.getResponse().getHeader("Location");
        var allowed=mock.perform(get(url).header("Authorization",basic("buyer"))).andReturn();
        assertEquals(200,allowed.getResponse().getStatus());
        assertEquals(body(created),body(allowed));
        assertEquals(404,mock.perform(get(url).header("Authorization",basic("other"))).andReturn().getResponse().getStatus());
        assertEquals(201,submit("other","same_scope",2).getResponse().getStatus());
        assertEquals(400,submit("buyer","bad key",1).getResponse().getStatus());
        assertEquals(2,jdbc.queryForObject("SELECT count(*) FROM request_receipts",Integer.class));
    }

    @Test void transactionalResultsMatchLearnerFixture() {
        for(JsonNode example:fixtures.get("transactions")) {
            reset();
            switch(example.get("id").asText()) {
                case "success" -> orders.succeed();
                case "runtime" -> assertThrows(IllegalStateException.class,orders::unchecked);
                case "checked" -> assertThrows(IOException.class,orders::checked);
                case "checked-rollback" -> assertThrows(IOException.class,orders::checkedRollback);
                case "required" -> assertThrows(IllegalStateException.class,()->orders.withAudit(false));
                case "requires-new" -> assertThrows(IllegalStateException.class,()->orders.withAudit(true));
                case "proxy" -> assertThrows(IllegalStateException.class,orders::reserveThenFail);
                case "self" -> assertThrows(IllegalStateException.class,orders::internalCall);
                default -> fail("Unhandled learner case "+example);
            }
            state(example);
        }
        System.out.println("Transaction oracle · eight published cases matched stock, order and audit rows");
    }

    @Test void retriesAndConcurrentUniquenessMatchLearnerFixture() throws Exception {
        for(JsonNode example:fixtures.get("retries")) {
            reset();
            String id=example.get("id").asText();
            String key=id.equals("plain")?null:"fixture_key";
            int quantity=id.contains("changed")||id.contains("conflict")?3:2;
            MvcResult first,second;
            if (id.startsWith("concurrent")) {
                var requests=race(key,quantity);
                first=requests[0]; second=requests[1];
            } else {
                first=submit("buyer",key,2);
                // A lost response is modeled by the client ignoring the first result.
                second=submit("buyer",key,quantity);
            }
            assertEquals(201,first.getResponse().getStatus());
            assertEquals(example.get("status").asInt(),second.getResponse().getStatus());
            if(id.equals("plain")) assertNotEquals(body(first).get("id"),body(second).get("id"));
            else if(second.getResponse().getStatus()==201) {
                assertEquals(body(first),body(second));
                assertEquals(first.getResponse().getHeader("Location"),second.getResponse().getHeader("Location"));
            } else assertEquals("idempotency_mismatch",body(second).get("code").asText());
            state(example);
            assertEquals(key==null?0:1,jdbc.queryForObject("SELECT count(*) FROM request_receipts",Integer.class));
        }
        System.out.println("Retry oracle · five cases, including two actual PostgreSQL uniqueness waits");
    }

    @Test void failedOrderDoesNotLeaveAnIdempotencyReceipt() throws Exception {
        assertEquals(409,submit("buyer","retry_after_stock_change",11).getResponse().getStatus());
        assertEquals(0,jdbc.queryForObject("SELECT count(*) FROM request_receipts",Integer.class));
        jdbc.update("UPDATE inventory SET available=20");
        assertEquals(201,submit("buyer","retry_after_stock_change",11).getResponse().getStatus());
        assertEquals(9,jdbc.queryForObject("SELECT available FROM inventory",Integer.class));
    }

    private MvcResult[] race(String key,int quantity) throws Exception {
        var held=new ClaimGate.Hold(key,new CountDownLatch(1),new CountDownLatch(1));
        claim.active=held;
        var workers=Executors.newFixedThreadPool(2);
        try {
            Future<MvcResult> first=workers.submit(()->submit("buyer",key,2));
            assertTrue(held.reserved().await(4,TimeUnit.SECONDS));
            Future<MvcResult> second=workers.submit(()->submit("buyer",key,quantity));
            long deadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(4);
            boolean waiting=false;
            while (!waiting && System.nanoTime()<deadline) {
                waiting=Boolean.TRUE.equals(jdbc.queryForObject("""
                    SELECT EXISTS(SELECT 1 FROM pg_stat_activity
                     WHERE cardinality(pg_blocking_pids(pid)) > 0 AND query LIKE 'INSERT INTO request_receipts%')
                    """,Boolean.class));
                if(!waiting) Thread.sleep(10);
            }
            assertTrue(waiting,"the concurrent request must actually wait on PostgreSQL uniqueness");
            held.release().countDown();
            return new MvcResult[]{first.get(4,TimeUnit.SECONDS),second.get(4,TimeUnit.SECONDS)};
        } finally {
            held.release().countDown();
            claim.active=null;
            workers.shutdownNow();
            assertTrue(workers.awaitTermination(5,TimeUnit.SECONDS));
        }
    }
}
