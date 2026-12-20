package careeros;

import static org.junit.jupiter.api.Assertions.*;
import java.net.*;
import java.net.http.*;
import java.time.Duration;
import java.util.Base64;
import java.util.concurrent.*;
import javax.sql.DataSource;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.Test;
import org.springframework.boot.*;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.web.servlet.context.ServletWebServerApplicationContext;
import org.springframework.context.annotation.*;
import org.springframework.context.event.ContextClosedEvent;
import org.springframework.jdbc.core.JdbcTemplate;
import jakarta.servlet.Filter;

class RolloutTest {
    @Configuration(proxyBeanMethods=false)
    static class Providers {
        @Bean @Profile("demo & !live") String fake(){return "demo";}
        @Bean @Profile("live & !demo") String actual(){return "live";}
    }
    @Test void profiles(){
        for(var profile:new String[]{"demo","live","demo,live","default"}){
            new ApplicationContextRunner().withUserConfiguration(Providers.class)
                .withPropertyValues("spring.profiles.active="+profile)
                .run(ctx->{
                    var ports=ctx.getBeansOfType(String.class);
                    if(profile.equals("demo")||profile.equals("live"))assertTrue(ports.size()==1 && ports.containsValue(profile));
                    else assertTrue(ports.isEmpty());
                });
        }
    }
    static ServletWebServerApplicationContext boot(DataSource ds,Filter gate){
        var app=new SpringApplication(OrderFixture.class,ReceiptApi.class,ReceiptService.class);
        app.setRegisterShutdownHook(false);
        app.addInitializers(ctx->{
            ctx.getBeanFactory().registerSingleton("receiptDatabase",ds);
            ctx.getBeanFactory().registerSingleton("requestGate",gate);
        });
        return (ServletWebServerApplicationContext)app.run("--server.address=127.0.0.1","--server.port=0",
            "--server.shutdown=graceful","--spring.lifecycle.timeout-per-shutdown-phase=8s",
            "--spring.jpa.hibernate.ddl-auto=validate","--spring.jpa.open-in-view=false",
            "--spring.jpa.properties.hibernate.cache.use_second_level_cache=false");
    }
    static HttpRequest post(int port){
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:"+port+"/receipts"))
            .timeout(Duration.ofSeconds(12)).header("Content-Type","application/json")
            .header("Authorization","Basic "+Base64.getEncoder().encodeToString("buyer:demo-fixture".getBytes()))
            .POST(HttpRequest.BodyPublishers.ofString(ReceiptApiTest.body)).build();
    }
    @Test void drain() throws Exception {
        try(var cluster=EmbeddedPostgres.builder().setServerConfig("listen_addresses","127.0.0.1").start();
            var client=HttpClient.newBuilder().proxy(HttpClient.Builder.NO_PROXY).build();
            var executor=Executors.newSingleThreadExecutor()){
            var ds=cluster.getPostgresDatabase();
            var entered=new CountDownLatch(1);var release=new CountDownLatch(1);var closing=new CountDownLatch(1);
            Filter gate=(req,res,chain)->{
                entered.countDown();
                try{if(!release.await(6,TimeUnit.SECONDS))throw new IllegalStateException();}
                catch(InterruptedException e){Thread.currentThread().interrupt();throw new IllegalStateException(e);}
                chain.doFilter(req,res);
            };
            try(var ctx=boot(ds,gate)){
                ctx.addApplicationListener(event->{if(event instanceof ContextClosedEvent)closing.countDown();});
                var response=client.sendAsync(post(ctx.getWebServer().getPort()),HttpResponse.BodyHandlers.ofString());
                assertTrue(entered.await(4,TimeUnit.SECONDS));
                var shutdown=executor.submit(ctx::close);
                try{
                    assertTrue(closing.await(3,TimeUnit.SECONDS));
                    assertThrows(TimeoutException.class,()->shutdown.get(150,TimeUnit.MILLISECONDS));
                }finally{release.countDown();}
                assertEquals(201,response.get(5,TimeUnit.SECONDS).statusCode());
                shutdown.get(10,TimeUnit.SECONDS);
            }
            var jdbc=new JdbcTemplate(ds);
            jdbc.execute("alter table receipts add column rollout_hint text");
            try(var restarted=boot(ds,gate)){
                assertEquals(200,client.send(post(restarted.getWebServer().getPort()),HttpResponse.BodyHandlers.ofString()).statusCode());
                assertEquals(1,jdbc.queryForObject("select count(*) from pending_dispatch",Integer.class));
            }
        }
    }
}
