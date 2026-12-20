package careeros;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import java.sql.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.*;

class SqlPracticeTest {
    static String run(Connection c,String sql) throws Exception {
        try(var s=c.createStatement()) {
            s.setQueryTimeout(8);
            boolean returns=s.execute(sql);
            var rows=new ArrayList<String>();
            while(returns || s.getUpdateCount()!=-1) {
                if(returns) try(var rs=s.getResultSet()) {
                    rows.clear();
                    while(rs.next()) {
                        var cells=new ArrayList<String>();
                        for(int i=1;i<=rs.getMetaData().getColumnCount();i++)
                            cells.add(Objects.toString(rs.getString(i),"NULL"));
                        rows.add(String.join(",",cells));
                    }
                }
                returns=s.getMoreResults();
            }
            return String.join("\n",rows);
        }
    }
    static String decode(String input) {
        return new String(Base64.getDecoder().decode(input), StandardCharsets.UTF_8);
    }
    @Test void referenceAnswers() throws Exception {
        var process=new ProcessBuilder("node","--import","tsx","scripts/sql-fixtures.ts")
            .directory(Path.of("../..").toFile()).redirectError(ProcessBuilder.Redirect.INHERIT).start();
        var fixtures=process.inputReader().lines().toList();
        assertEquals(0,process.waitFor());
        assertEquals(68,fixtures.size());
        try(var db=EmbeddedPostgres.builder().setServerConfig("listen_addresses","127.0.0.1").start()) {
            int i=0;
            for(String line:fixtures) {
                var parts=line.split("\t",-1);
                String id=decode(parts[0]),sql=decode(parts[2]),schema="case_"+(++i);
                try(var c=db.getPostgresDatabase().getConnection()) {
                    run(c,"CREATE SCHEMA "+schema+"; SET search_path TO "+schema+"; SET TIME ZONE 'UTC'");
                    assertTrue(run(c,"SHOW server_version").startsWith("17."));
                    run(c,decode(parts[1]));
                    if(id.equals("pg17-query-plan-1@1")) plan(c,"before");
                    if(id.equals("pg17-db-interview-1@1")) {
                        run(c,sql.substring(0,sql.indexOf("BEGIN;")));
                        run(c,sql.substring(sql.indexOf("BEGIN;"),sql.indexOf("COMMIT;"))+"ROLLBACK;");
                        assertEquals("2,160",run(c,"SELECT count(*),sum(cents) FROM payments"));
                        assertEquals("0",run(c,"SELECT count(*) FROM pending"));
                        run(c,"DROP TABLE pending");
                    }
                    assertEquals(decode(parts[3]),run(c,sql),id);
                    if(id.equals("pg17-query-plan-1@1")) plan(c,"after");
                    if(id.equals("pg17-subqueries-1@1"))
                        assertEquals("",run(c,"SELECT id FROM customers WHERE id NOT IN (SELECT buyer FROM orders)"));
                    if(id.equals("pg17-db-interview-1@1")) {
                        var transaction=sql.substring(sql.indexOf("BEGIN;"),sql.indexOf("COMMIT;"));
                        assertEquals("1,REPLAY\n2,INVALID\n3,REPLAY\n4,REPLAY\n5,CONFLICT\n6,INVALID",run(c,transaction+"COMMIT;"));
                        assertEquals("3,180",run(c,"SELECT count(*),sum(cents) FROM payments"));
                        assertEquals("1,B",run(c,"SELECT * FROM pending"));
                        assertEquals("1,120\n2,60",run(c,"SELECT tenant,sum(cents) FROM payments GROUP BY tenant ORDER BY tenant"));
                        assertEquals("23514",assertThrows(SQLException.class,()->run(c,"INSERT INTO payments VALUES(3,'X',-1)")).getSQLState());
                        assertEquals("23503",assertThrows(SQLException.class,()->run(c,"INSERT INTO pending VALUES(3,'X')")).getSQLState());
                        assertEquals("23505",assertThrows(SQLException.class,()->run(c,"INSERT INTO payments VALUES(1,'B',25)")).getSQLState());
                        run(c,"CREATE INDEX valid_stage ON staging(tenant,ref,line) WHERE cents>0; ANALYZE staging");
                        var lookup=run(c,"EXPLAIN (ANALYZE, BUFFERS, TIMING OFF) SELECT line FROM staging WHERE tenant=1 AND ref='B' AND cents>0 ORDER BY line");
                        assertTrue(lookup.contains("actual rows=2"),lookup);
                        System.out.println("Receipt lookup on six staged rows\n"+lookup);
                    }
                    System.out.println("PASS "+id);
                } catch(Exception e) {throw new AssertionError(id,e);}
            }
            races(db);
        }
    }
    static void plan(Connection c,String phase) throws Exception {
        var plan=run(c,"EXPLAIN (ANALYZE, BUFFERS, TIMING OFF) SELECT count(*) FROM catalog WHERE active AND region=2");
        assertTrue(plan.contains("actual rows=667"),plan);
        System.out.println("Measured "+phase+"\n"+plan);
    }
    static void races(EmbeddedPostgres db) throws Exception {
        try(var a=db.getPostgresDatabase().getConnection();var b=db.getPostgresDatabase().getConnection();
            var pool=Executors.newSingleThreadExecutor()) {
            run(a,"CREATE TABLE seats(id int PRIMARY KEY, owner_id int); INSERT INTO seats VALUES (1,NULL),(2,NULL); CREATE TABLE inventory(id int PRIMARY KEY,qty int); INSERT INTO inventory VALUES(1,1); CREATE TABLE claims(id int PRIMARY KEY)");
            for(var sql:List.of("UPDATE seats SET owner_id=7 WHERE id=1 AND owner_id IS NULL RETURNING id",
                    "UPDATE inventory SET qty=qty-1 WHERE id=1 AND qty>0 RETURNING id",
                    "INSERT INTO claims VALUES(1) ON CONFLICT DO NOTHING RETURNING id")) {
                run(a,"BEGIN");
                assertEquals("1",run(a,sql));
                String pid=run(b,"SELECT pg_backend_pid()");
                var waiting=pool.submit(()->run(b,sql.replace("owner_id=7","owner_id=8")));
                try {
                    long end=System.nanoTime()+TimeUnit.SECONDS.toNanos(4);
                    while(!run(a,"SELECT pg_backend_pid()=ANY(pg_blocking_pids("+pid+"))").equals("t"))
                        if(System.nanoTime()>end) fail("no observed blocker");
                } finally {run(a,"COMMIT");}
                assertEquals("",waiting.get(5,TimeUnit.SECONDS));
            }
            assertEquals("7",run(a,"SELECT owner_id FROM seats WHERE id=1"));
            assertEquals("0",run(a,"SELECT qty FROM inventory"));
            run(a,"BEGIN; UPDATE seats SET owner_id=9 WHERE id=1");
            run(b,"BEGIN; UPDATE seats SET owner_id=8 WHERE id=2");
            var first=pool.submit(()->updateOrAbort(a,2));
            var other=updateOrAbort(b,1);
            assertEquals(Set.of("40P01","ok"),Set.of(first.get(8,TimeUnit.SECONDS),other));
            System.out.println("PASS simultaneous seat, inventory, payment claim and deadlock victim");
        }
    }
    static String updateOrAbort(Connection c,int id) throws Exception {
        try {run(c,"UPDATE seats SET owner_id=5 WHERE id="+id);return "ok";}
        catch(SQLException ex){return ex.getSQLState();}
        finally {run(c,"ROLLBACK");}
    }
}
