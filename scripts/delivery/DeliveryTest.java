package careeros;

import static org.junit.jupiter.api.Assertions.*;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.*;
import java.net.*;
import java.net.http.*;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;

class DeliveryTest {
    @Test @Timeout(90)
    void probe() throws Exception {
        var log = Path.of("target/app.log");
        var cmd = new ArrayList<>(List.of(System.getProperty("java.home")+"/bin/java","-Xmx320m","-XX:ActiveProcessorCount=2"));
        String jar = System.getProperty("delivery.jar");
        if (jar == null) {
            // Thin application archive against Maven's resolved local dependency classpath.
            var pack = new ProcessBuilder(System.getProperty("java.home")+"/bin/jar","--create",
                "--file","target/lab.jar","-C","target/classes",".").inheritIO().start();
            assertEquals(0,pack.waitFor());
            var libs = Arrays.stream(System.getProperty("surefire.test.class.path").split(File.pathSeparator))
                .filter(p -> p.endsWith(".jar")).toList();
            cmd.addAll(List.of("-cp","target/lab.jar"+File.pathSeparator+String.join(File.pathSeparator,libs),"careeros.ReceiptDeliveryApp"));
        } else cmd.addAll(List.of("-jar",jar));
        var builder = new ProcessBuilder(cmd).redirectErrorStream(true).redirectOutput(log.toFile());
        var env = builder.environment();
        env.clear();
        var broken = builder.start();
        try {
            assertTrue(broken.waitFor(10,TimeUnit.SECONDS));
            assertNotEquals(0,broken.exitValue());
            assertTrue(Files.readString(log).contains("Missing SPRING_DATASOURCE_URL"));
        } finally { broken.destroyForcibly(); }
        try (var pg=EmbeddedPostgres.builder().setServerConfig("listen_addresses","127.0.0.1")
                .setServerConfig("statement_timeout","5s").start()) {
            int port;
            try (var socket=new ServerSocket(0,1,InetAddress.getByName("127.0.0.1"))) {port=socket.getLocalPort();}
            String origin="http://127.0.0.1:"+port;
            String password=UUID.randomUUID().toString();
            env.put("SERVER_PORT",""+port);
            env.put("LAB_PASSWORD",password);
            env.put("SPRING_DATASOURCE_URL","jdbc:postgresql://127.0.0.1:"+pg.getPort()+"/postgres");
            env.put("SPRING_DATASOURCE_USERNAME","postgres");
            var app=builder.start();
            try (var client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(1)).build()) {
                long deadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(45);
                while(true){
                    assertTrue(app.isAlive() && System.nanoTime()<deadline, "Inspect target/app.log");
                    try {if(get(client,origin+"/actuator/health/readiness",null)==200)break;}
                    catch(IOException waiting){}
                    Thread.sleep(200);
                }
                assertEquals(200,get(client,origin+"/actuator/health/liveness",null));
                assertEquals(401,get(client,origin+"/receipts/A",null));
                try(var db=pg.getPostgresDatabase().getConnection();var sql=db.createStatement()){
                    sql.executeUpdate("insert into receipts(tenant,ref,cents) values ('lab','A',100)");
                }
                assertEquals(200,get(client,origin+"/receipts/A",password));
                assertEquals(404,get(client,origin+"/receipts/B",password));
                System.out.println("Verified startup refusal, readiness, liveness, tenant read, unauthorized and missing receipt");
            } finally {
                app.destroy();
                if(!app.waitFor(8,TimeUnit.SECONDS))app.destroyForcibly().waitFor();
            }
        }
    }
    int get(HttpClient client,String url,String password)throws Exception {
        var request=HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(3));
        if(password!=null)request.header("Authorization","Basic "+Base64.getEncoder().encodeToString(("lab:"+password).getBytes()));
        return client.send(request.build(),HttpResponse.BodyHandlers.discarding()).statusCode();
    }
}
