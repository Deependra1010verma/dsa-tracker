package careeros;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import java.nio.file.*;
import java.sql.Connection;
import java.util.List;
import static careeros.DatabaseFixturesTest.*;
import static org.junit.jupiter.api.Assertions.*;

class RecoveryLessonTest {
    static EmbeddedPostgres.Builder cluster(Path dir) {
        return EmbeddedPostgres.builder().setErrorRedirector(ProcessBuilder.Redirect.INHERIT).setDataDirectory(dir).setCleanDataDirectory(false)
            .setServerConfig("listen_addresses","127.0.0.1")
            .setServerConfig("fsync","on").setServerConfig("full_page_writes","on")
            .setServerConfig("wal_level","replica").setServerConfig("wal_keep_size","128MB");
    }
    static EmbeddedPostgres replica(Path dir,int port) throws Exception {
        Files.writeString(dir.resolve("postgresql.auto.conf"),"\nprimary_conninfo = 'host=127.0.0.1 port="+port+" user=postgres'\n",StandardOpenOption.APPEND);
        return cluster(dir).setServerConfig("hot_standby","on").start();
    }
    static void coldCopy(Path src,Path dst) throws Exception {
        assertFalse(Files.exists(src.resolve("postmaster.pid")));
        try(var files=Files.walk(src)){
            for(var file:files.toList()) Files.copy(file,dst.resolve(src.relativize(file)),StandardCopyOption.COPY_ATTRIBUTES);
        }
    }
    static void await(Connection c,String condition) throws Exception {
        long end=System.nanoTime()+8_000_000_000L;
        while(rows(c,"select 1 where "+condition).isEmpty()){
            assertTrue(System.nanoTime()<end,condition);
            Thread.sleep(30);
        }
    }
    @Test void restoreAndReplay(@TempDir Path root) throws Exception {
        Path primary=root.resolve("primary"), standby=root.resolve("standby"), restore=root.resolve("restore");
        try(var db=cluster(primary).start();var c=db.getPostgresDatabase().getConnection()){
            execute(c,"CREATE TABLE orders(id int primary key)");
            assertEquals(List.of("on"),rows(c,"show fsync"));
        }
        coldCopy(primary,standby);
        coldCopy(primary,restore);
        Files.createFile(standby.resolve("standby.signal"));
        String first,last;
        try(var db=cluster(primary).start();var a=db.getPostgresDatabase().getConnection();
            var secondary=replica(standby,db.getPort());
            var b=secondary.getPostgresDatabase().getConnection()){
            await(b,"pg_is_in_recovery() AND EXISTS (SELECT 1 FROM pg_stat_wal_receiver WHERE status='streaming')");
            rows(b,"select pg_wal_replay_pause()");
            await(b,"pg_get_wal_replay_pause_state()='paused'");
            first=rows(a,"select pg_walfile_name(pg_current_wal_insert_lsn())").getFirst();
            execute(a,"SET synchronous_commit=on","INSERT INTO orders VALUES(7)");
            String committed=rows(a,"select pg_current_wal_flush_lsn()").getFirst();
            await(b,"pg_last_wal_receive_lsn()>='"+committed+"'::pg_lsn");
            assertEquals(List.of("7"),rows(a,"select id from orders"));
            assertTrue(rows(b,"select id from orders").isEmpty());
            rows(b,"select pg_wal_replay_resume()");
            await(b,"pg_last_wal_replay_lsn()>='"+committed+"'::pg_lsn");
            assertEquals(List.of("7"),rows(b,"select id from orders"));
            rows(a,"select pg_switch_wal()");
            rows(a,"select pg_create_restore_point('orders_saved')");
            last=rows(a,"select pg_walfile_name(pg_current_wal_insert_lsn())").getFirst();
            assertNotEquals(first,last);
            execute(a,"DELETE FROM orders");
            assertTrue(rows(a,"select id from orders").isEmpty());
        }
        // Supply just the saved log to the earlier, stopped copy. No newer table pages.
        Path wal=restore.resolve("pg_wal");
        try(var files=Files.list(primary.resolve("pg_wal"))){
            for(var file:files.filter(p->p.getFileName().toString().matches("[A-F0-9]{24}")).toList())
                Files.copy(file,wal.resolve(file.getFileName()),StandardCopyOption.REPLACE_EXISTING);
        }
        assertTrue(Files.exists(wal.resolve(first))&&Files.exists(wal.resolve(last)));
        Files.createFile(restore.resolve("recovery.signal"));
        try(var restored=cluster(restore).setServerConfig("restore_command","false")
               .setServerConfig("recovery_target_name","orders_saved").setServerConfig("recovery_target_action","promote").start();
            var c=restored.getPostgresDatabase().getConnection()){
            await(c,"NOT pg_is_in_recovery()");
            assertEquals(List.of("7"),rows(c,"select id from orders"));
        }
    }
}
