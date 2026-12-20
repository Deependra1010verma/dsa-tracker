package careeros;

import static org.junit.jupiter.api.Assertions.*;
import java.net.*;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import com.zaxxer.hikari.*;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.orm.jpa.HibernatePropertiesCustomizer;
import org.springframework.boot.test.context.*;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,
    classes={OrderFixture.class,ReceiptApi.class,ReceiptService.class,ReceiptApiTest.Local.class},
    properties={"server.address=127.0.0.1","spring.jpa.properties.hibernate.cache.use_second_level_cache=false","spring.jpa.open-in-view=false","spring.jpa.hibernate.ddl-auto=validate"})
@DirtiesContext
class ReceiptApiTest {
    static final List<String> sql=new CopyOnWriteArrayList<>();
    @TestConfiguration
    static class Local {
        @Bean(destroyMethod="close") EmbeddedPostgres pg() throws Exception {
            return EmbeddedPostgres.builder().setServerConfig("listen_addresses","127.0.0.1")
                .setServerConfig("statement_timeout","5s").start();
        }
        @Bean(destroyMethod="close") HikariDataSource pool(EmbeddedPostgres pg){
            var c=new HikariConfig();
            c.setDataSource(pg.getPostgresDatabase());
            c.setMaximumPoolSize(2);
            c.setConnectionTimeout(600);
            return new HikariDataSource(c);
        }
        @Bean HibernatePropertiesCustomizer inspector(){
            return props->props.put("hibernate.session_factory.statement_inspector",
                (org.hibernate.resource.jdbc.spi.StatementInspector)statement->{
                    assertTrue(TransactionSynchronizationManager.isActualTransactionActive());
                    sql.add(statement);
                    return statement;
                });
        }
    }
    @Autowired HikariDataSource pool;
    @Autowired JdbcTemplate jdbc;
    @LocalServerPort int port;
    final HttpClient client=HttpClient.newBuilder().proxy(HttpClient.Builder.NO_PROXY).build();
    static final String body="{\"ref\":\"A\",\"cents\":100}";
    HttpResponse<String> request(String user,String path,String content) throws Exception {
        var builder=HttpRequest.newBuilder(URI.create("http://127.0.0.1:"+port+"/receipts"+path))
            .timeout(Duration.ofSeconds(10))
            .header("Authorization","Basic "+Base64.getEncoder().encodeToString((user+":demo-fixture").getBytes()));
        if(content!=null) builder.header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(content));
        return client.send(builder.build(),HttpResponse.BodyHandlers.ofString());
    }
    void check(int status,String code,HttpResponse<String> result){
        assertEquals(status,result.statusCode(),result.body());
        assertTrue(result.body().contains(code),result.body());
    }
    @BeforeEach void reset(){jdbc.execute("truncate receipts,pending_dispatch");sql.clear();}
    @AfterEach void release(){client.close();assertEquals(0,pool.getHikariPoolMXBean().getActiveConnections());}
    @Test void contract() throws Exception {
        check(400,"malformed_json",request("buyer","","{"));
        check(400,"invalid_request",request("buyer","",body.replace("100","0")));
        check(403,"access_denied",request("viewer","",body));
        assertTrue(sql.isEmpty());
        var result=request("buyer","",body);
        check(201,"\"memo\":null",result);
        assertEquals("/receipts/A",result.headers().firstValue("Location").orElseThrow());
        assertEquals(1,sql.size());
        System.out.println("CREATE "+sql.getFirst());
        check(200,"100",request("buyer","/A",null));
        check(404,"receipt_missing",request("other","/A",null));
        check(200,"100",request("buyer","",body));
        check(409,"receipt_conflict",request("buyer","",body.replace("100","101")));
        check(201,"100",request("other","",body));
        check(201,"\"memo\":\"NULL\"",request("buyer","",body.replace("A","B").replace("}",",\"memo\":\"NULL\"}")));
        check(201,"50",request("buyer","",body.replace("A","C").replace("100","50")));
        assertNull(jdbc.queryForObject("select memo from receipts where tenant='buyer' and ref='A'",String.class));
        assertEquals("NULL",jdbc.queryForObject("select memo from receipts where ref='B'",String.class));
        sql.clear();
        check(200,"\"ref\":\"B\"",request("buyer","?min=100&size=1&order=desc",null));
        assertEquals(1,sql.size());
        System.out.println("LIST "+sql.getFirst());
        check(200,"\"ref\":\"A\"",request("buyer","?min=100&size=1&order=desc&page=1",null));
        check(200,"[]",request("buyer","?min=100&size=1&page=2",null));
        check(400,"invalid_page",request("buyer","?size=51",null));
        check(400,"invalid_page",request("buyer","?page=x",null));
    }
    @Test void rollbackAndCapacity() throws Exception {
        jdbc.execute("alter table pending_dispatch add constraint blocked check(ref <> 'A')");
        try {check(503,"storage_failure",request("buyer","",body));}
        finally {jdbc.execute("alter table pending_dispatch drop constraint blocked");}
        assertEquals(0,jdbc.queryForObject("select count(*) from receipts",Integer.class));
        try(var a=pool.getConnection();var b=pool.getConnection()){
            check(503,"storage_failure",request("buyer","",body));
        }
        check(201,"100",request("buyer","",body));
    }
    @Autowired ReceiptRepository repository;
    @Autowired org.springframework.transaction.PlatformTransactionManager manager;

    @Test void staleWrite() throws Exception {
        check(201,"100",request("buyer","",body));
        var key=new ReceiptKey("buyer","A");
        var tx=new org.springframework.transaction.support.TransactionTemplate(manager);
        tx.setPropagationBehavior(org.springframework.transaction.TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        assertThrows(org.springframework.dao.OptimisticLockingFailureException.class,()->tx.executeWithoutResult(outer->{
            var stale=repository.findById(key).orElseThrow();
            tx.executeWithoutResult(inner->repository.findById(key).orElseThrow().cents=110);
            stale.cents=120;
            repository.flush();
        }));
        assertEquals(110,jdbc.queryForObject("select cents from receipts",Integer.class));
    }

    @Test void deferredFailure() throws Exception {
        jdbc.execute("create table permitted(ref varchar(32) primary key)");
        jdbc.execute("alter table pending_dispatch add constraint allowed foreign key(ref) references permitted(ref) deferrable initially deferred");
        try {
            check(503,"storage_failure",request("buyer","",body));
            assertEquals(0,jdbc.queryForObject("select count(*) from receipts",Integer.class));
            assertEquals(0,jdbc.queryForObject("select count(*) from pending_dispatch",Integer.class));
        } finally {
            jdbc.execute("alter table pending_dispatch drop constraint allowed");
            jdbc.execute("drop table permitted");
        }
    }

    @Test void missingDependency(){
        new org.springframework.boot.test.context.runner.ApplicationContextRunner()
            .withUserConfiguration(ReceiptApi.class)
            .run(context->assertInstanceOf(org.springframework.beans.factory.UnsatisfiedDependencyException.class,context.getStartupFailure()));
    }

    @Test void race() throws Exception {
        var gate=new CyclicBarrier(2);
        try(var workers=Executors.newFixedThreadPool(2)){
            Callable<Integer> submit=()->{gate.await(4,TimeUnit.SECONDS);return request("buyer","",body).statusCode();};
            var a=workers.submit(submit);
            var b=workers.submit(submit);
            assertEquals(Set.of(201,200),Set.of(a.get(),b.get()));
        }
        assertEquals(1,jdbc.queryForObject("select count(*) from receipts",Integer.class));
        assertEquals(1,jdbc.queryForObject("select count(*) from pending_dispatch",Integer.class));
    }
}
