package careeros;

import static org.junit.jupiter.api.Assertions.*;
import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import redis.embedded.RedisServer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class RedisReceiptTest {
    // Only fixed ASCII commands and short replies on the disposable server.
    String command(int port,String line) throws IOException {
        try(var socket=new Socket("127.0.0.1",port)){
            socket.setSoTimeout(1000);
            socket.getOutputStream().write((line+"\r\n").getBytes(StandardCharsets.US_ASCII));
            var in=new BufferedReader(new InputStreamReader(socket.getInputStream(),StandardCharsets.US_ASCII));
            var reply=in.readLine();
            if(reply==null || reply.startsWith("-"))throw new IOException(reply);
            if(reply.equals("$-1"))return null;
            return reply.startsWith("$")?in.readLine():reply;
        }
    }
    String readThrough(int port,java.util.function.Supplier<String> authoritative) {
        try{
            var hit=command(port,"GET receipt:buyer:A");
            if(hit!=null)return hit;
        }catch(IOException unavailable){ /* This optional cache can fail open to a scoped read. */ }
        return authoritative.get();
    }
    @Test void invalidation(@TempDir Path dir) throws Exception {
        int port;
        try(var free=new ServerSocket(0,1,InetAddress.getByName("127.0.0.1"))){port=free.getLocalPort();}
        var redis=RedisServer.newRedisServer().bind("127.0.0.1").port(port)
            .setting("dir "+dir).setting("maxmemory 16mb").setting("appendonly no").setting("save \"\"").build();
        redis.start();
        try {
            assertEquals("+OK",command(port,"SET receipt:buyer:A v0 EX 30"));
            assertNull(command(port,"GET receipt:other:A"));
            assertEquals("v0",readThrough(port,()->fail("unexpected fallback")));
            assertEquals(":1",command(port,"DEL receipt:buyer:A"));
            assertNull(command(port,"GET receipt:buyer:A"));
            assertEquals("+OK",command(port,"SET receipt:buyer:A v1 PX 150"));
            assertNotNull(command(port,"GET receipt:buyer:A"));
            for(int i=0;i<40 && command(port,"GET receipt:buyer:A")!=null;i++)Thread.sleep(25);
            assertNull(command(port,"GET receipt:buyer:A"));
            assertEquals("+OK",command(port,"SET lease:A worker1 NX PX 5000"));
            assertNull(command(port,"SET lease:A worker2 NX PX 5000"));
            System.out.println("REDIS scope, DEL, expiration and NX verified");
        } finally {redis.stop();}
        assertEquals("database",readThrough(port,()->"database"));
    }
}
