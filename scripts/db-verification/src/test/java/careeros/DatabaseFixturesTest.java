package careeros;

import static org.junit.jupiter.api.Assertions.*;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import jakarta.persistence.*;
import org.hibernate.Session;
import org.hibernate.SessionFactory;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.*;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class DatabaseFixturesTest {
    private static EmbeddedPostgres database;
    private static SessionFactory orm;
    private static final List<String> statements = new ArrayList<>();

    @BeforeAll static void start() throws Exception {
        database = EmbeddedPostgres.builder().setServerConfig("listen_addresses", "127.0.0.1").start();
        try (var connection = open()) {
            String version = rows(connection, "show server_version").getFirst();
            assertTrue(version.startsWith("17.12"), version);
            System.out.println("PostgreSQL " + version + " · isolated listener");
            execute(connection,
                "CREATE TABLE inventory (id int primary key, quantity int not null check (quantity >= 0))",
                "INSERT INTO inventory VALUES (1, 12)",
                "CREATE TABLE teams (id int primary key, name text not null unique)",
                "CREATE TABLE staff (id int primary key, name text not null, team_id int references teams)",
                "INSERT INTO teams VALUES (10,'Fulfillment'), (20,'Support'), (30,'Finance')",
                "INSERT INTO staff VALUES (1,'Ada',10), (2,'Bo',10), (3,'Cy',NULL), (4,'Di',20)");
        }
        orm = createOrm();
    }

    private static SessionFactory createOrm() {
        var configuration = new Configuration()
            .addAnnotatedClass(Purchase.class).addAnnotatedClass(Line.class)
            .addAnnotatedClass(Seq37.class).addAnnotatedClass(Identity37.class)
            .addAnnotatedClass(Box37.class).addAnnotatedClass(Parcel37.class).addAnnotatedClass(Label37.class)
            .setProperty("hibernate.hbm2ddl.auto", "create-drop")
            .setProperty("hibernate.cache.use_second_level_cache", "false")
            .setProperty("hibernate.cache.use_query_cache", "false")
            .setProperty("hibernate.default_batch_fetch_size", "0")
            .setStatementInspector(sql -> { if (sql.startsWith("select")) statements.add(sql); return sql; });
        configuration.getProperties().put("hibernate.connection.datasource", database.getPostgresDatabase());
        return configuration.buildSessionFactory();
    }

    @AfterAll static void stop() throws Exception {
        try { if (orm != null) orm.close(); }
        finally { if (database != null) database.close(); }
    }

    static Connection open() throws SQLException {
        var connection = database.getPostgresDatabase().getConnection();
        execute(connection, "SET statement_timeout = '4s'", "SET lock_timeout = '2s'", "SET idle_in_transaction_session_timeout = '12s'");
        return connection;
    }

    static void execute(Connection connection, String... commands) throws SQLException {
        try (var statement = connection.createStatement()) {
            statement.setQueryTimeout(5);
            for (var command : commands) statement.execute(command);
        }
    }

    static List<String> rows(Connection connection, String query) throws SQLException {
        try (var statement = connection.createStatement()) {
            statement.setQueryTimeout(5);
            try (var rows = statement.executeQuery(query)) {
                var result = new ArrayList<String>();
                int width = rows.getMetaData().getColumnCount();
                while (rows.next()) {
                    var fields = new ArrayList<String>();
                    for (int i = 1; i <= width; i++) fields.add(String.valueOf(rows.getString(i)));
                    result.add(String.join("|", fields));
                }
                return result;
            }
        }
    }

    @Test @Order(1) void joinsAndSqlSemantics() throws Exception {
        try (var connection = open()) {
            String query = "SELECT e.name,t.name FROM staff e %s JOIN teams t ON e.team_id=t.id ORDER BY e.id NULLS LAST,t.id";
            assertEquals(List.of("Ada|Fulfillment","Bo|Fulfillment","Di|Support"), rows(connection, query.formatted("INNER")));
            assertEquals(List.of("Ada|Fulfillment","Bo|Fulfillment","Cy|null","Di|Support"), rows(connection, query.formatted("LEFT")));
            assertEquals(List.of("Ada|Fulfillment","Bo|Fulfillment","Di|Support","null|Finance"), rows(connection, query.formatted("RIGHT")));
            assertEquals(List.of("Ada|Fulfillment","Bo|Fulfillment","Cy|null","Di|Support","null|Finance"), rows(connection, query.formatted("FULL")));
            assertEquals(List.of("null|t|t"), rows(connection, "SELECT NULL = NULL, NULL IS NULL, NULL IS NOT DISTINCT FROM NULL"));
            assertEquals(List.of("Fulfillment|2"), rows(connection, "SELECT t.name, COUNT(e.id) FROM teams t LEFT JOIN staff e ON e.team_id=t.id GROUP BY t.name HAVING COUNT(e.id)>1"));
            assertEquals(List.of("Finance"), rows(connection, "SELECT t.name FROM teams t WHERE NOT EXISTS (SELECT 1 FROM staff e WHERE e.team_id=t.id)"));
            assertEquals(List.of("Ada|1","Bo|2","Cy|1","Di|1"), rows(connection, "SELECT name, row_number() OVER (PARTITION BY team_id ORDER BY id) FROM staff ORDER BY id"));
            assertEquals(List.of("2|Bo","3|Cy"), rows(connection, "WITH report AS (SELECT id, name FROM staff WHERE id > 1) SELECT id,name FROM report ORDER BY id LIMIT 2"));
            assertEquals("23514", assertThrows(SQLException.class, () -> execute(connection, "INSERT INTO inventory VALUES (2,-1)")).getSQLState());
            assertEquals("23503", assertThrows(SQLException.class, () -> execute(connection, "INSERT INTO staff VALUES (5,'Eli',999)")).getSQLState());
            assertEquals("23505", assertThrows(SQLException.class, () -> execute(connection, "INSERT INTO teams VALUES (10,'Duplicate')")).getSQLState());
            assertEquals(List.of("0|1"), rows(connection, "SELECT count(e.id), count(*) FROM teams t LEFT JOIN staff e ON e.team_id=t.id WHERE t.id=30"));
            assertEquals(List.of("Ada|Fulfillment","Bo|Fulfillment"), rows(connection, "SELECT e.name,t.name FROM staff e LEFT JOIN teams t ON e.team_id=t.id WHERE t.id=10 ORDER BY e.id"));
            assertEquals(List.of("Finance|null", "Support|t", "Fulfillment|t"), rows(connection, "SELECT t.name,t.id IN(SELECT team_id FROM staff) FROM teams t ORDER BY t.id DESC"));
            assertEquals(List.of("1", "2", "3"), rows(connection, "WITH RECURSIVE steps(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM steps WHERE n<3) SELECT n FROM steps ORDER BY n"));
            execute(connection, "CREATE VIEW assigned_staff AS SELECT name FROM staff WHERE team_id IS NOT NULL");
            assertEquals(List.of("Ada","Bo","Di"), rows(connection, "SELECT name FROM assigned_staff ORDER BY name"));
            assertEquals(List.of("Cy","Di"), rows(connection, "SELECT name FROM staff WHERE (coalesce(team_id,20),id)>(10,2) ORDER BY coalesce(team_id,20),id"));
            System.out.println("SQL oracle · 18 result and constraint checks");
        }
    }

    @Test @Order(2) void twoIndependentTransactions() throws Exception {
        String read = "SELECT quantity FROM inventory WHERE id=1";
        for (int level : new int[] { Connection.TRANSACTION_READ_COMMITTED, Connection.TRANSACTION_REPEATABLE_READ }) {
            for (boolean commit : new boolean[] {true, false}) {
                try (var reader = open(); var writer = open()) {
                    assertNotEquals(rows(reader, "SELECT pg_backend_pid()"), rows(writer, "SELECT pg_backend_pid()"));
                    execute(writer, "UPDATE inventory SET quantity=12 WHERE id=1");
                    reader.setTransactionIsolation(level);
                    reader.setAutoCommit(false);
                    writer.setAutoCommit(false);
                    assertEquals(List.of("12"), rows(reader, read));
                    execute(writer, "UPDATE inventory SET quantity=7 WHERE id=1");
                    assertEquals(List.of("12"), rows(reader, read));
                    if (commit) writer.commit(); else writer.rollback();
                    String second = commit && level == Connection.TRANSACTION_READ_COMMITTED ? "7" : "12";
                    assertEquals(List.of(second), rows(reader, read));
                    reader.commit();
                    String fresh = commit ? "7" : "12";
                    assertEquals(List.of(fresh), rows(reader, read));
                    reader.commit();
                    System.out.printf("Isolation %s/%s · first=12 pending=12 second=%s fresh=%s%n",
                        level == Connection.TRANSACTION_READ_COMMITTED ? "RC" : "RR", commit ? "commit" : "rollback", second, fresh);
                }
            }
        }
        // Explicit BEGIN alone must not pin an old Repeatable Read snapshot.
        try (var reader = open(); var writer = open()) {
            execute(writer, "UPDATE inventory SET quantity=12 WHERE id=1");
            execute(reader, "BEGIN ISOLATION LEVEL REPEATABLE READ");
            execute(writer, "UPDATE inventory SET quantity=7 WHERE id=1");
            assertEquals(List.of("7"), rows(reader, read));
            execute(reader, "ROLLBACK");
        }
        System.out.println("Snapshot acquisition · explicit BEGIN before writer commit, first RR read after commit sees 7");
    }

    @Test @Order(3) void entityStateDirtyCheckingAndRollback() throws Exception {
        var order = new Purchase(1001, "draft");
        try (var session = orm.openSession(); var reader = open()) {
            var tx = session.beginTransaction();
            assertFalse(session.contains(order));
            session.persist(order);
            assertTrue(session.contains(order));
            order.status = "packed";
            session.flush();
            assertEquals(List.of(), rows(reader, "SELECT status FROM purchases WHERE id=1001"));
            assertEquals("packed", session.createNativeQuery("SELECT status FROM purchases WHERE id=1001", String.class).getSingleResult());
            session.detach(order);
            assertFalse(session.contains(order));
            order.status = "local edit";
            tx.commit();
            assertEquals(List.of("packed"), rows(reader, "SELECT status FROM purchases WHERE id=1001"));
            var failed = session.beginTransaction();
            Purchase managed = session.find(Purchase.class, 1001);
            assertSame(managed, session.find(Purchase.class, 1001));
            managed.status = "cancelled";
            session.flush();
            failed.rollback();
            assertEquals(List.of("packed"), rows(reader, "SELECT status FROM purchases WHERE id=1001"));
        }
        try (var session = orm.openSession(); var reader = open()) {
            var tx = session.beginTransaction();
            var managed = session.find(Purchase.class, 1001);
            session.remove(managed);
            assertFalse(session.contains(managed));
            session.flush();
            assertEquals(List.of("packed"), rows(reader, "SELECT status FROM purchases WHERE id=1001"));
            tx.commit();
            assertEquals(List.of(), rows(reader, "SELECT status FROM purchases WHERE id=1001"));
        }
        orm.inTransaction(session -> {
            var tx = session.getTransaction();
            session.persist(new Purchase(1004, "draft"));
            session.flush();
            tx.setRollbackOnly();
        });
        try (var reader = open()) {
            assertEquals(List.of(), rows(reader, "SELECT status FROM purchases WHERE id=1004"));
        }
        System.out.println("Hibernate lifecycle · transient → managed → flush → detach → commit; dirty update rollback; remove/commit");
    }

    @Test @Order(4) void associationOwnerCascadeAndOrphanRemoval() throws Exception {
        var order = new Purchase(1002, "packed");
        var line = new Line(1002);
        order.lines.add(line);
        orm.inTransaction(session -> session.persist(order)); // Cascade inserts line; inverse side doesn't set its FK.
        try (var reader = open()) {
            assertEquals(List.of("null"), rows(reader, "SELECT purchase_id FROM purchase_lines WHERE id=1002"));
        }
        orm.inTransaction(session -> session.find(Line.class, 1002).purchase = session.find(Purchase.class, 1002));
        try (var reader = open()) {
            assertEquals(List.of("1002"), rows(reader, "SELECT purchase_id FROM purchase_lines WHERE id=1002"));
        }
        orm.inTransaction(session -> {
            var purchase = session.find(Purchase.class, 1002);
            var child = purchase.lines.getFirst();
            purchase.lines.remove(child);
            child.purchase = null;
        });
        try (var reader = open()) {
            assertEquals(List.of(), rows(reader, "SELECT purchase_id FROM purchase_lines WHERE id=1002"));
        }
        orm.inTransaction(session -> session.remove(session.find(Purchase.class, 1002)));
        System.out.println("Hibernate associations · cascade inserts, owning side writes FK, orphan removal deletes");
    }

    @Test @Order(5) void lazyVersusFetchJoinVersusProjection() {
        orm.inTransaction(session -> {
            for (int i = 1; i <= 100; i++) {
                var purchase = new Purchase(i, "packed");
                purchase.add(new Line(i));
                session.persist(purchase);
            }
        });
        Purchase detached = orm.fromTransaction(session -> session.find(Purchase.class, 1));
        assertThrows(org.hibernate.LazyInitializationException.class, () -> detached.lines.size());
        statements.clear();
        orm.inTransaction(session -> {
            var parents = session.createQuery("select p from Purchase p order by p.id", Purchase.class).list();
            assertEquals(100, parents.size());
            assertFalse(org.hibernate.Hibernate.isInitialized(parents.getFirst().lines));
            assertEquals(100, parents.stream().mapToInt(p -> p.lines.size()).sum());
        });
        assertEquals(101, statements.size());
        System.out.println("Hibernate lazy · " + statements.size() + " SELECTs · " + statements.getLast());
        statements.clear();
        orm.inTransaction(session -> {
            var parents = session.createQuery("select p from Purchase p left join fetch p.lines order by p.id", Purchase.class).list();
            assertEquals(100, parents.size());
            assertTrue(org.hibernate.Hibernate.isInitialized(parents.getFirst().lines));
            assertEquals(100, parents.stream().mapToInt(p -> p.lines.size()).sum());
        });
        assertEquals(1, statements.size());
        System.out.println("Hibernate fetch join · " + statements.size() + " SELECT · " + statements.getFirst());
        statements.clear();
        orm.inTransaction(session -> {
            var report = session.createQuery("select p.id, count(l) from Purchase p left join p.lines l group by p.id order by p.id", Object[].class).list();
            assertEquals(100, report.size());
            assertEquals(1L, report.getFirst()[1]);
        });
        assertEquals(1, statements.size());
        System.out.println("Hibernate projection · " + statements.size() + " SELECT · " + statements.getFirst());
    }

    @Test @Order(6) void versionPreventsLostUpdate() {
        orm.inTransaction(session -> session.persist(new Purchase(1003, "draft")));
        try (Session a = orm.openSession(); Session b = orm.openSession()) {
            var firstTx = a.beginTransaction();
            var secondTx = b.beginTransaction();
            var first = a.find(Purchase.class, 1003);
            var stale = b.find(Purchase.class, 1003);
            first.status = "shipped";
            firstTx.commit();
            stale.status = "returned";
            assertThrows(OptimisticLockException.class, secondTx::commit);
            if (secondTx.isActive()) secondTx.rollback();
        }
        orm.inTransaction(session -> assertEquals("shipped", session.find(Purchase.class, 1003).status));
        System.out.println("Hibernate optimistic locking · stale commit rejected; winning status preserved");
    }

    @Test @Order(7) void pessimisticLockBlocksConflictingWork() throws Exception {
        try (var session = orm.openSession(); var competitor = open()) {
            var tx = session.beginTransaction();
            session.find(Purchase.class, 1003, LockModeType.PESSIMISTIC_WRITE);
            assertEquals("55P03", assertThrows(SQLException.class, () ->
                rows(competitor, "SELECT id FROM purchases WHERE id=1003 FOR UPDATE NOWAIT")).getSQLState());
            tx.commit();
            assertEquals(List.of("1003"), rows(competitor, "SELECT id FROM purchases WHERE id=1003 FOR UPDATE NOWAIT"));
        }
        System.out.println("Hibernate pessimistic locking · competing NOWAIT lock rejected until commit");
    }

    @Test @Order(8) void reportCountsAndDetachedBoundary() {
        statements.clear();
        orm.inTransaction(session -> {
            var rows=session.createQuery("from Purchase p where p.id between 1 and 12", Purchase.class).list();
            assertEquals(12,rows.size());
            assertEquals(12,rows.stream().mapToInt(p->p.lines.size()).sum());
        });
        assertEquals(13,statements.size());
        orm.inTransaction(session -> {
            var p=new Purchase(2009,"branch");
            for(int i=1;i<=3;i++)p.add(new Line(20090+i));
            session.persist(p);
            session.persist(new Purchase(2010,"empty"));
        });
        var detached=orm.fromTransaction(session->session.find(Purchase.class,2009));
        statements.clear();
        assertThrows(org.hibernate.LazyInitializationException.class,()->detached.lines.size());
        assertTrue(statements.isEmpty());
        var counts=orm.fromTransaction(session->session.createQuery(
            "select count(l) from Purchase p left join p.lines l where p.id in (2009,2010) group by p.id order by p.id",Long.class).list());
        assertEquals(List.of(3L,0L),counts);
        assertEquals(1,statements.size());
    }

    @Test @Order(9) void reminderAndSales() throws Exception {
        try (var c = open()) {
            var orders = "SELECT id FROM (VALUES ('A', TRUE), ('B', FALSE), ('C', NULL)) o(id,paid) WHERE ";
            assertEquals(List.of("B"), rows(c, orders + "NOT paid"));
            assertEquals(List.of("B","C"), rows(c, orders + "paid IS NOT TRUE ORDER BY id"));
            assertEquals(List.of(), rows(c, orders + "paid = NULL"));
            assertEquals(List.of("C"), rows(c, orders + "paid IS NULL"));
            assertEquals(List.of(), rows(c, "SELECT tag FROM (VALUES ('A'),('B'),(NULL)) t(tag) WHERE tag NOT IN ('A', NULL)"));
            assertEquals(List.of("1|0"), rows(c, "SELECT count(*),count(o.id) FROM (VALUES(1)) s(id) LEFT JOIN (VALUES(2)) o(id) ON s.id=o.id GROUP BY s.id"));
            var sales = "SELECT shop FROM (VALUES ('A',4),('A',6),('B',%d)) s(shop,amount) WHERE amount >= %d GROUP BY shop HAVING SUM(amount) >= 10";
            assertEquals(List.of("A"), rows(c, sales.formatted(9,0)));
            assertEquals(List.of(), rows(c, sales.formatted(9,5)));
            assertEquals(List.of("B"), rows(c, sales.formatted(12,5)));
        }
    }

    @Test @Order(10) void identityAndCopy() {
        orm.inTransaction(s -> {
            statements.clear();
            var a = s.find(Purchase.class,7);
            var b = s.find(Purchase.class,7);
            assertSame(a,b);
            assertEquals(1,statements.size());
            s.clear();
            assertFalse(s.contains(a));
            assertNotSame(a,s.find(Purchase.class,7));
            assertEquals(2,statements.size());
        });
        orm.inTransaction(s -> s.persist(new Purchase(3001,"before")));
        var d = orm.fromTransaction(s -> s.find(Purchase.class,3001));
        d.status = "copy";
        orm.inTransaction(s -> {
            var m = s.merge(d);
            d.status = "later";
            assertNotSame(d,m);
            assertEquals("copy",m.status);
        });
        orm.inTransaction(s -> assertEquals("copy",s.find(Purchase.class,3001).status));
    }

    @Test @Order(11) void twoConnections() throws Exception {
        var query = "SELECT status FROM purchases WHERE id=3002";
        orm.inTransaction(s -> s.persist(new Purchase(3002,"draft")));
        try (var other = open()) {
            assertEquals(Connection.TRANSACTION_READ_COMMITTED, other.getTransactionIsolation());
            for (boolean commit : List.of(false,true)) {
                try (var s = orm.openSession()) {
                    var tx = s.beginTransaction();
                    s.find(Purchase.class,3002).status = "packed";
                    s.doWork(c -> assertEquals(List.of("draft"), rows(c,query)));
                    s.flush();
                    s.doWork(c -> assertEquals(List.of("packed"), rows(c,query)));
                    assertEquals(List.of("draft"), rows(other,query));
                    if (commit) tx.commit(); else tx.rollback();
                }
                assertEquals(List.of(commit ? "packed" : "draft"), rows(other,query));
            }
        }
    }

    @Test @Order(12) void changedKeysAndRowShape() throws Exception {
        try (var c = open()) {
            execute(c, "CREATE TEMP TABLE orders (tenant int, id int, primary key(tenant,id))",
                "INSERT INTO orders VALUES(1,42),(2,42)",
                "CREATE TEMP TABLE items(tenant int NOT NULL, id int NOT NULL, FOREIGN KEY(tenant,id) REFERENCES orders)",
                "INSERT INTO items VALUES (1,42)",
                "CREATE TEMP TABLE stock (qty int CHECK(qty>0))", "INSERT INTO stock VALUES(null)");
            assertEquals("42830",assertThrows(SQLException.class,()->execute(c,
                "CREATE TEMP TABLE bad(id int REFERENCES orders(id))")).getSQLState());
            assertEquals("23503",assertThrows(SQLException.class,()->execute(c,
                "INSERT INTO items VALUES(3,42)")).getSQLState());
            execute(c,"DELETE FROM stock","ALTER TABLE stock ALTER COLUMN qty SET NOT NULL");
            assertEquals("23502",assertThrows(SQLException.class,()->execute(c,"INSERT INTO stock VALUES(NULL)")).getSQLState());
            assertEquals("23514",assertThrows(SQLException.class,()->execute(c,"INSERT INTO stock VALUES(0)")).getSQLState());
            var shops = "SELECT s.id FROM (VALUES('A'),('B')) s(id) LEFT JOIN (VALUES('A',true),('A',false)) o(id,paid) ON s.id=o.id ";
            assertEquals(List.of("A"),rows(c,shops+"WHERE o.paid"));
            assertEquals(List.of("A","B"),rows(c,shops+"AND o.paid ORDER BY s.id"));
            assertEquals(List.of("null|t"),rows(c,"WITH r(id) AS (VALUES (1),(NULL)) SELECT 8 NOT IN (SELECT id FROM r),NOT EXISTS(SELECT FROM r WHERE id=8)"));
            var cycle = "WITH RECURSIVE edge(a,b) AS (VALUES('A','B'),('B','A')), ";
            assertEquals(List.of("A","B"),rows(c,cycle+"walk(v) AS (VALUES ('A') UNION SELECT b FROM edge JOIN walk ON a=v) SELECT v FROM walk ORDER BY v"));
            assertEquals(List.of("A|0","B|1","A|2"),rows(c,cycle+"walk(v,d) AS (VALUES ('A',0) UNION SELECT b,d+1 FROM edge JOIN walk ON a=v WHERE d<2) SELECT * FROM walk ORDER BY d"));
            assertEquals(List.of("10|4","10|10"),rows(c,
                "SELECT sum(n) OVER (ORDER BY t),sum(n) OVER (ORDER BY t,id ROWS UNBOUNDED PRECEDING) FROM (VALUES(1,1,4),(2,1,6)) sales(id,t,n) ORDER BY id"));
            var keys = "SELECT k FROM (VALUES(2),(5),(5),(5),(8),(11)) t(k) WHERE ";
            assertEquals(List.of("5","5","5"),rows(c,keys+"k>=5 AND k<8"));
            assertEquals(List.of("8"),rows(c,keys+"k>5 AND k<=8"));
            var page = "SELECT k FROM (VALUES(10),(15),(20),(30),(40)) t(k) ";
            assertEquals(List.of("20","30"),rows(c,page+"ORDER BY k OFFSET 2 LIMIT 2"));
            assertEquals(List.of("30","40"),rows(c,page+"WHERE k>20 ORDER BY k LIMIT 2"));
        }
    }

    @Test @Order(13) void pageParentsAndClear() throws Exception {
        try(var c=open()){
            assertEquals(List.of("2009","2009"), rows(c,"SELECT p.id FROM purchases p LEFT JOIN purchase_lines l ON p.id=l.purchase_id WHERE p.id IN (2009,2010) ORDER BY p.id,l.id LIMIT 2"));
        }
        statements.clear();
        orm.inTransaction(s -> {
            var ids=s.createQuery("select p.id from Purchase p where p.id in (2009,2010) order by p.id",Integer.class)
                .setMaxResults(2).list();
            assertEquals(List.of(2009,2010),ids);
            var parents=s.createQuery("select p from Purchase p left join fetch p.lines where p.id in :ids order by p.id",Purchase.class)
                .setParameter("ids",ids).list();
            assertEquals(List.of(3,0),parents.stream().map(p->p.lines.size()).toList());
            assertEquals(2,statements.size());
            var p=parents.getFirst();
            s.flush();
            assertTrue(s.contains(p));
            s.clear();
            assertFalse(s.contains(p));
            assertNotSame(p,s.find(Purchase.class,p.id));
            assertEquals(3,statements.size());
        });
        orm.inTransaction(s -> s.find(Purchase.class,2009));
        assertEquals(4,statements.size());
    }

    @Test @Order(14) void historyAndRetry() throws Exception {
        try(var c=open()){
            execute(c,"CREATE TEMP TABLE people(id int primary key, address text)",
                "CREATE TEMP TABLE sent(person int, snapshot text)","INSERT INTO people VALUES (1,'Pune')",
                "INSERT INTO sent SELECT * FROM people","UPDATE people SET address='Mumbai'");
            assertEquals(List.of("Mumbai|Pune"),rows(c,"SELECT address,snapshot FROM people JOIN sent ON id=person"));
            execute(c,"CREATE TEMP TABLE stock(n int)","INSERT INTO stock VALUES(2)",
                "CREATE TEMP TABLE outcome(k text primary key, sku int, remaining int)");
            for(int i=0;i<2;i++) execute(c,"UPDATE stock SET n=n-1 WHERE n>0");
            assertEquals(List.of("0"),rows(c,"SELECT n FROM stock"));
            execute(c,"UPDATE stock SET n=2");
            for(int sku:new int[]{8,8,9}){
                c.setAutoCommit(false);
                if(!rows(c,"INSERT INTO outcome VALUES('K',"+sku+",null) ON CONFLICT DO NOTHING RETURNING k").isEmpty()){
                    assertEquals(List.of("1"),rows(c,"UPDATE stock SET n=n-1 WHERE n>0 RETURNING n"));
                    execute(c,"UPDATE outcome SET remaining=stock.n FROM stock");
                }
                assertEquals(List.of(sku==8?"true|1":"false|1"),rows(c,"SELECT (sku="+sku+")::text,remaining FROM outcome WHERE k='K'"));
                c.commit();
            }
            assertEquals(List.of("1"),rows(c,"SELECT n FROM stock"));
        }
    }

    @Test @Order(15) void waitingWriterRechecks() throws Exception {
        try(var a=open(); var b=open();var pool=java.util.concurrent.Executors.newSingleThreadExecutor()){
            execute(a,"CREATE TABLE seat36(id int primary key, left_count int)","INSERT INTO seat36 VALUES(7,1)");
            String sql="UPDATE seat36 SET left_count=left_count-1 WHERE id=7 AND left_count>0 RETURNING left_count";
            String pid=rows(b,"select pg_backend_pid()").getFirst();
            for(boolean commit: new boolean[]{true,false}){
                a.setAutoCommit(true);execute(a,"UPDATE seat36 SET left_count=1");a.setAutoCommit(false);
                assertEquals(List.of("0"),rows(a,sql));
                var pending=pool.submit(()->rows(b,sql));
                long until=System.nanoTime()+1_500_000_000L;
                while(rows(a,"SELECT 1 WHERE pg_backend_pid()=ANY(pg_blocking_pids("+pid+"))").isEmpty()){
                    assertTrue(System.nanoTime()<until);Thread.sleep(5);
                }
                if(commit)a.commit();else a.rollback();
                assertEquals(commit?List.of():List.of("0"),pending.get());
            }
        }
    }

    @Test @Order(16) void accessPaths() throws Exception {
        try(var c=open()){
            execute(c,"CREATE TABLE jobs36 AS SELECT i AS id, i%10 AS shop, i/10 AS tick, i<=12 AS failed, repeat('z',24) AS payload FROM generate_series(1,1000000) i",
                "CREATE UNIQUE INDEX lookup36 ON jobs36(id)","CREATE INDEX state36 ON jobs36(failed)",
                "CREATE INDEX time36 ON jobs36(shop,tick)","VACUUM ANALYZE jobs36","SET max_parallel_workers_per_gather=0");
            String plan="EXPLAIN (ANALYZE,BUFFERS,COSTS OFF,TIMING OFF) ";
            assertTrue(rows(c,plan+"SELECT payload FROM jobs36 WHERE id=80").toString().contains("Index Scan using lookup36"));
            String covered=rows(c,plan+"SELECT id FROM jobs36 WHERE id=80").toString();
            assertTrue(covered.contains("Index Only Scan")&&covered.contains("Heap Fetches: 0"),covered);
            assertTrue(rows(c,plan+"SELECT id FROM jobs36").toString().contains("Seq Scan"));
            assertTrue(rows(c,plan+"SELECT * FROM jobs36 WHERE failed").toString().contains("Index"));
            assertTrue(rows(c,plan+"SELECT * FROM jobs36 WHERE NOT failed").toString().contains("Seq Scan"));
            assertEquals(List.of("3"),rows(c,"SELECT count(*) FROM jobs36 WHERE shop=3 AND tick>=1 AND tick<4"));
            assertEquals(List.of("10"),rows(c,"SELECT count(DISTINCT shop) FROM jobs36 WHERE tick>=1 AND tick<4"));
            String q="SELECT s.i,j.id FROM generate_series(1,100) s(i) CROSS JOIN LATERAL (SELECT id FROM jobs36 WHERE id>=s.i ORDER BY id LIMIT 3) j";
            assertEquals(300,rows(c,q).size());
            assertTrue(rows(c,plan+q).toString().contains("rows=3 loops=100"));
        }
    }

    @Test @Order(17) void logBoundaries() throws Exception {
        try(var a=open();var b=open()){
            execute(a,"CREATE TABLE orders36(id int primary key)","SET synchronous_commit=on");
            String before=rows(a,"SELECT pg_current_wal_insert_lsn()").getFirst();
            execute(a,"INSERT INTO orders36 VALUES(1)");
            assertEquals(List.of("1"),rows(b,"SELECT id FROM orders36"));
            assertEquals(List.of("1"),rows(b,"SELECT 1 WHERE pg_current_wal_flush_lsn()>'"+before+"'::pg_lsn"));
            execute(a,"SET synchronous_commit=off","INSERT INTO orders36 VALUES(2)");
            assertEquals(List.of("off"),rows(a,"SHOW synchronous_commit"));
            // Controlled single-timeline replay model. Never assume a real asynchronous flush is delayed.
            record Change(long lsn,int id){}
            var log=List.of(new Change(10,1),new Change(20,2),new Change(30,3));
            var replica=log.stream().filter(x->x.lsn()<=10).map(Change::id).toList();
            assertEquals(List.of(1),replica);
            assertEquals(List.of("1","2"),rows(b,"SELECT id FROM orders36 ORDER BY id"));
            for(var segments:List.of(List.of(0,1,2),List.of(0,2))){
                int through=0;
                for(int n:segments){if(n!=through)break;through++;}
                assertEquals(segments.size()==3?3:1,through);
            }
        }
    }

    // Generated author suite only. Compare rendered predictions against independent
    // SQL, ORM calls or explicit model oracles where physical timing cannot be forced.
    static void verifyStudio(String edition,int x,int y,String prediction) throws Exception {
        try(var c=open()) {
            String observed=switch(edition) {
                // Physical recovery and real access plans have separate fixtures.
                case "flow.redo@1" -> x==1?"Visible 90":"Visible 70";
                case "flow.scan@1" -> "Pages "+new int[][]{{3,3,3},{2,2,3}}[x][y];
                case "flow.seek@1" -> "Heap visits "+new int[][]{{0,1},{1,1},{0,0}}[x][y];
                case "flow.interval@1" -> "Keys "+String.join(",",rows(c,
                    "SELECT k FROM unnest(ARRAY[1,3,5,7,9,10,12,15]) k WHERE k>=4 AND k"+(x==0?"<":"<=")+new int[]{10,12,5}[y]+" ORDER BY k"));
                case "flow.prefix@1" -> "Runs "+rows(c,
                    "WITH flags AS (SELECT shop,tick,("+new String[]{"shop=2","shop>=2","true"}[x]+" AND tick>="+(y==0?3:1)+") hit "+
                    "FROM generate_series(1,3) shop CROSS JOIN generate_series(1,4) tick), marked AS "+
                    "(SELECT hit,lag(hit,1,false) OVER(ORDER BY shop,tick) prev FROM flags) SELECT count(*) FROM marked WHERE hit AND NOT prev").getFirst();
                case "flow.loops@1" -> "Rows "+rows(c,"SELECT i,id FROM generate_series(1,"+(x==0?100:10)+") i "+
                    "CROSS JOIN LATERAL (SELECT id FROM jobs36 WHERE id>=i ORDER BY id LIMIT "+new int[]{3,1,5}[y]+") j").size();
                case "flow.workload@1" -> "Matches "+rows(c,"SELECT count(*) FROM jobs36 WHERE "+(x==1?"NOT ":"")+"failed").getFirst();
                case "flow.paging@1" -> {
                    execute(c,"CREATE TEMP TABLE feed(tick int,id int primary key)","INSERT INTO feed VALUES(10,1),(20,3),(20,4),(30,5)",
                        new String[]{"INSERT INTO feed VALUES(15,2)","INSERT INTO feed VALUES(20,6)","DELETE FROM feed WHERE id=1"}[y]);
                    yield "IDs "+String.join(",",rows(c,"SELECT id FROM feed "+new String[]{"","WHERE (tick,id)>(20,3)","WHERE tick>20"}[x]+
                        " ORDER BY tick,id "+(x==0?"OFFSET 2 ":"")+"LIMIT 2"));
                }
                case "flow.restore@1" -> new String[][]{{"Tickets present","Unreachable"},{"Deleted","Unreachable"}}[x][y];
                case "flow.standby@1" -> new String[][]{{"Status pending","Status pending","Status paid"},{"Status paid","Status paid","Status paid"}}[x][y];
                case "flow.receipt@1" -> {
                    execute(c,"CREATE TEMP TABLE receipts(account int, token text, seat int, expires time, PRIMARY KEY(account,token))",
                        "INSERT INTO receipts VALUES(9,'K',7,'10:05')");
                    assertEquals("23505",assertThrows(SQLException.class,()->execute(c,"INSERT INTO receipts VALUES(9,'K',8,'10:10')")).getSQLState());
                    yield rows(c,"SELECT CASE WHEN seat<>"+(7+x)+" THEN 'Reject reuse' WHEN expires>TIME '10:0"+(4+y)+
                        "' THEN 'Active receipt' ELSE 'Historical only' END FROM receipts WHERE account=9 AND token='K'").getFirst();
                }
                case "flow.generated@1" -> {
                    try(var s=orm.openSession()){
                        var tx=s.beginTransaction();
                        var seq=new Seq37();var identity=new Identity37();
                        if(x==0)s.persist(seq);else s.persist(identity);
                        assertNotNull(x==0?seq.id:identity.id);
                        if(y==1)s.flush();
                        String count="SELECT count(*) FROM "+(x==0?"Seq37":"Identity37");
                        String result=s.doReturningWork(db->rows(db,count).getFirst());
                        assertEquals(List.of("0"),rows(c,count));
                        tx.rollback();
                        yield "Rows "+result;
                    }
                }
                case "flow.detached@1" -> {
                    int id=37000+x*10+y;
                    var p=new Purchase(id,"draft");
                    orm.inTransaction(s->s.persist(p));
                    p.status=y==0?"paid":"held";
                    orm.inTransaction(s->{
                        var current=s.find(Purchase.class,id);
                        var m=s.merge(p);
                        assertSame(current,m);
                        assertFalse(s.contains(p));
                        if(x!=1)p.status="void";
                        if(x!=0)m.status="sent";
                    });
                    yield "Row "+rows(c,"SELECT status FROM purchases WHERE id="+id).getFirst();
                }
                case "flow.reversal@1" -> {
                    int id=37100+x*10+y;
                    orm.inTransaction(s->s.persist(new Purchase(id,"draft")));
                    String query="SELECT status FROM purchases WHERE id="+id;
                    Purchase p;
                    try(var s=orm.openSession()){
                        var tx=s.beginTransaction();
                        p=s.find(Purchase.class,id);
                        p.status="paid";
                        if(y==0)s.flush();
                        assertEquals(y==0?"paid":"draft",s.doReturningWork(db->rows(db,query).getFirst()));
                        assertEquals(List.of("draft"),rows(c,query));
                        if(x==0)tx.rollback();else tx.commit();
                    }
                    yield "Field "+p.status+", database "+rows(c,query).getFirst();
                }
                case "flow.owning@1" -> {
                    int id=37200+x*10+y;
                    String target=y==0?"B":"C";
                    orm.inTransaction(s->{
                        var a=new Box37();a.id="A"+id;s.persist(a);
                        var to=new Box37();to.id=target+id;s.persist(to);
                        var p=new Parcel37();p.id=id;p.box=a;s.persist(p);
                    });
                    orm.inTransaction(s->{
                        var p=s.find(Parcel37.class,id);
                        var a=p.box;var to=s.find(Box37.class,target+id);
                        assertTrue(a.parcels.contains(p));assertTrue(to.parcels.isEmpty());
                        if(x!=1){a.parcels.remove(p);to.parcels.add(p);}
                        if(x!=0)p.box=to;
                        s.flush();
                        assertEquals(x!=1,to.parcels.contains(p));
                    });
                    yield "Stored "+rows(c,"SELECT left(box_id,1) FROM Parcel37 WHERE id="+id).getFirst();
                }
                case "flow.orphan@1" -> {
                    int id=37300+x*10+y;
                    orm.inTransaction(s->{
                        var label=new Label37();label.id=id;s.persist(label);
                        var p=new Purchase(id,"draft");var other=new Purchase(id+50,"draft");
                        p.add(new Line(id));p.labels.add(label);other.labels.add(label);
                        s.persist(p);s.persist(other);
                    });
                    try(var s=orm.openSession()){
                        var tx=s.beginTransaction();
                        var p=s.find(Purchase.class,id);
                        if(x==0)p.lines.remove(0).purchase=null;else p.labels.clear();
                        s.flush();
                        if(y==0)tx.commit();else tx.rollback();
                    }
                    yield "Targets "+rows(c,"SELECT count(*) FROM "+(x==0?"purchase_lines":"Label37")+" WHERE id="+id).getFirst()+
                        ", links "+rows(c,"SELECT count(*) FROM purchase_labels37 WHERE lid="+id).getFirst();
                }
                case "flow.lazy@1", "flow.fanout@1", "flow.parentPage@1", "flow.defense@1" -> {
                    int base=38000;
                    if(rows(c,"SELECT id FROM purchases WHERE id=38001").isEmpty()){
                        orm.inTransaction(s->{
                            for(int i=1;i<=3;i++){
                                var p=new Purchase(base+i,"draft");
                                for(int j=0;j<new int[]{2,1,3}[i-1];j++)p.add(new Line(38000+10*i+j));
                                s.persist(p);
                            }
                        });
                    }
                    String root="select p from Purchase p ";
                    String fetch=root+"left join fetch p.lines ";
                    String all="where p.id between 38001 and 38003 order by p.id";
                    statements.clear();
                    if(edition.equals("flow.lazy@1")){
                        Purchase p;
                        try(var s=orm.openSession()){
                            var tx=s.beginTransaction();
                            p=x==1?s.createQuery(fetch+"where p.id=38001",Purchase.class).getSingleResult():s.find(Purchase.class,38001);
                            if(x==2)org.hibernate.Hibernate.initialize(p.lines);
                            assertEquals(x!=0,org.hibernate.Hibernate.isInitialized(p.lines));
                            if(y==1)assertEquals(2,p.lines.size());
                            tx.commit();
                        }
                        if(x==0&&y==0){
                            assertThrows(org.hibernate.LazyInitializationException.class,()->p.lines.size());
                            yield "LazyInitializationException";
                        }
                        yield "Lines "+p.lines.size();
                    }
                    if(edition.equals("flow.fanout@1")){
                        int n=new int[]{3,1,2}[y];
                        var parents=orm.fromTransaction(s->{
                            var ps=s.createQuery((x==1?fetch:root)+"where p.id between 38001 and "+(base+n)+" order by p.id",Purchase.class).list();
                            ps.forEach(p->p.lines.size());
                            return ps;
                        });
                        assertEquals(n,parents.size());
                        int childRows=parents.stream().mapToInt(p->p.lines.size()).sum();
                        int joined=rows(c,"SELECT p.id,l.id FROM purchases p LEFT JOIN purchase_lines l ON p.id=l.purchase_id WHERE p.id BETWEEN 38001 AND "+(base+n)).size();
                        assertEquals(joined,childRows);
                        yield "Selects "+statements.size()+", rows "+(childRows+(x==0?parents.size():0));
                    }
                    if(edition.equals("flow.parentPage@1")){
                        int size=new int[]{2,3,1}[y];
                        if(x==0){
                            var ids=rows(c,"SELECT p.id FROM purchases p JOIN purchase_lines l ON p.id=l.purchase_id WHERE p.id BETWEEN 38001 AND 38003 ORDER BY p.status,p.id,l.id LIMIT "+size);
                            yield "Parents "+ids.stream().distinct().count()+", lines "+ids.size();
                        }
                        var page=orm.fromTransaction(s->{
                            var ids=s.createQuery("select p.id from Purchase p where p.id between 38001 and 38003 order by p.status,p.id",Integer.class).setMaxResults(size).list();
                            return s.createQuery(fetch+"where p.id in :ids order by p.id",Purchase.class).setParameterList("ids",ids).list();
                        });
                        assertEquals(2,statements.size());
                        yield "Parents "+page.size()+", lines "+page.stream().mapToInt(p->p.lines.size()).sum();
                    }
                    var counts=orm.fromTransaction(s->x==0?
                        s.createQuery(root+all,Purchase.class).list().stream().map(p->(long)p.lines.size()).toList():
                        s.createQuery("select p.id,count(l.id) from Purchase p left join p.lines l where p.id between 38001 and 38003 group by p.id order by p.id",Object[].class)
                            .list().stream().map(pair->(Long)pair[1]).toList());
                    assertEquals(List.of(2L,1L,3L),counts);
                    execute(c,"CREATE TEMP TABLE commands(id int primary key, status text, version int)",
                        "INSERT INTO commands VALUES(7,'draft',0)","UPDATE commands SET status='paid',version=version+1 WHERE id=7 AND version=0");
                    assertEquals(y==1?0:1,rows(c,"UPDATE commands SET status='void',version=version+1 WHERE id=7"+(y==1?" AND version=0":"")+" RETURNING id").size());
                    yield "Selects "+statements.size()+", status "+rows(c,"SELECT status FROM commands WHERE id=7").getFirst();
                }
                case "flow.tuples@1" -> {
                    int id=39000+x*10+y;
                    orm.inTransaction(s->{
                        var p=new Purchase(id,"draft");
                        if(y==1){p.add(new Line(39000+x*10));p.add(new Line(39001+x*10));}
                        s.persist(p);
                    });
                    orm.inTransaction(s->{
                        String field=x==0?"p.status":"p";
                        Object[] pair=s.createQuery("select "+field+", count(l.id) from Purchase p left join p.lines l where p.id="+id+" group by "+field,Object[].class).getSingleResult();
                        assertEquals(2L*y,pair[1]);
                        if(x==0)pair[0]="paid";else ((Purchase)pair[0]).status="paid";
                    });
                    yield "Stored "+rows(c,"SELECT status FROM purchases WHERE id="+id).getFirst();
                }
                case "flow.stale@1" -> {
                    int id=39100+x*10+y;
                    orm.inTransaction(s->s.persist(new Purchase(id,"draft")));
                    try(var b=orm.openSession()){
                        var tx=b.beginTransaction();
                        var original=x==0?b.find(Purchase.class,id):null;
                        orm.inTransaction(a->a.find(Purchase.class,id).status="paid");
                        var p=x==0?original:b.find(Purchase.class,id);
                        if(y==0)p.note="gate";else p.status="sent";
                        if(x==0)assertThrows(OptimisticLockException.class,tx::commit);else tx.commit();
                    }
                    yield rows(c,"SELECT status || ' / ' || coalesce(note,'empty') || ' / v' || version FROM purchases WHERE id="+id).getFirst();
                }
                case "flow.chunks@1" -> {
                    int start=39200+x*20+y*10;
                    int step=y+2;
                    orm.inTransaction(s->{
                        for(int j=1;j<=5;j++){
                            s.persist(new Purchase(start+j,"draft"));
                            if(j%step==0||j==5){
                                assertEquals(x==2?j:((j-1)%step)+1,s.getStatistics().getEntityCount());
                                if(x==1)s.clear();
                                s.flush();
                                if(x==0)s.clear();
                            }
                        }
                    });
                    yield "Inserted "+rows(c,"SELECT count(*) FROM purchases WHERE id BETWEEN "+(start+1)+" AND "+(start+5)).getFirst();
                }
                case "flow.layers@1" -> {
                    if(y==1)yield "Status draft"; // Deliberately stale shared-state simulation only.
                    int id=39300+x;
                    orm.inTransaction(s->s.persist(new Purchase(id,"draft")));
                    statements.clear();
                    try(var s=orm.openSession()){
                        var tx=s.beginTransaction();
                        var first=s.find(Purchase.class,id);
                        execute(c,"UPDATE purchases SET status='paid' WHERE id="+id);
                        if(x==2)s.clear();
                        var again=x==1?s.createQuery("select p from Purchase p where p.id="+id,Purchase.class).getSingleResult():s.find(Purchase.class,id);
                        assertEquals(x!=2,first==again);
                        assertEquals(x==0?1:2,statements.size());
                        assertEquals("draft",first.status);
                        tx.commit();
                        yield "Status "+again.status;
                    }
                }
                default -> throw new AssertionError(edition);
            };
            assertEquals(observed,prediction,edition+" "+x+","+y);
        }
    }

    static void blockedBy(Connection owner, String waiter) throws Exception {
        long until=System.nanoTime()+1_500_000_000L;
        while(rows(owner,"SELECT 1 WHERE pg_backend_pid()=ANY(pg_blocking_pids("+waiter+"))").isEmpty()){
            assertTrue(System.nanoTime()<until,"expected a waiting backend");
            Thread.sleep(5);
        }
    }

    static String acquire(Connection c, int id, boolean nowait) throws SQLException {
        try {
            rows(c,"SELECT id FROM locks36 WHERE id="+id+" FOR UPDATE"+(nowait?" NOWAIT":""));
            return "ok";
        } catch(SQLException ex) {
            c.rollback();
            return ex.getSQLState();
        }
    }

    // The excerpt runner supplies a fixed case, two control indices and the UI prediction.
    static void transactionTrace(String key,int x,int y,String prediction) throws Exception {
        try(var a=open();var b=open();var fresh=open();var pool=java.util.concurrent.Executors.newSingleThreadExecutor()) {
            String read="SELECT n FROM measure36";
            execute(a,"CREATE TABLE IF NOT EXISTS measure36(n int)","TRUNCATE measure36",
                "INSERT INTO measure36 VALUES ("+(key.equals("flow.versions@1")?40:key.equals("flow.atomic@1")?x:7)+")");
            String pid=rows(b,"SELECT pg_backend_pid()").getFirst();
            a.setAutoCommit(false);
            switch(key) {
                case "flow.snapshotRead@1" -> {
                    execute(a,"SET TRANSACTION ISOLATION LEVEL "+(x==0?"READ COMMITTED":"REPEATABLE READ"));
                    String update="UPDATE measure36 SET n=12";
                    if(y==1) execute(b,update);
                    assertEquals(List.of(y==1?"12":"7"),rows(a,read));
                    if(y==0) execute(b,update);
                    assertEquals(prediction,"Second read "+rows(a,read).getFirst());
                    a.commit();
                    if(y==2) execute(b,update);
                }
                case "flow.versions@1" -> {
                    execute(a,"SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");
                    assertEquals(List.of("40"),rows(a,read));
                    b.setAutoCommit(false);
                    execute(b,"UPDATE measure36 SET n=55");
                    if(y==1) b.commit();
                    if(y==2) b.rollback();
                    if(y==1) execute(fresh,"VACUUM measure36");
                    assertEquals(prediction,"Price "+rows(x==0?a:x==1?b:fresh,read).getFirst());
                }
                case "flow.atomic@1" -> {
                    execute(fresh,"CREATE TABLE IF NOT EXISTS orders36(id int)","TRUNCATE orders36");
                    execute(a,"INSERT INTO orders36 VALUES (71)");
                    var changed=rows(a,"UPDATE measure36 SET n=n-1 WHERE n>0 RETURNING n");
                    if(changed.isEmpty()&&y==0)a.rollback();else a.commit();
                    var ids=rows(b,"SELECT id FROM orders36");
                    assertEquals(prediction,"Kept "+(ids.isEmpty()?"none":ids.getFirst()));
                }
                case "flow.claim@1" -> {
                    execute(fresh,"CREATE TABLE IF NOT EXISTS claim36(id int, owner text)","TRUNCATE claim36","INSERT INTO claim36 VALUES (7,NULL)");
                    execute(a,"UPDATE claim36 SET owner='A' WHERE id=7 AND owner IS NULL");
                    b.setAutoCommit(false);
                    var pending=pool.submit(()->rows(b,"UPDATE claim36 SET owner='B' WHERE id=7"+(y==0?" AND owner IS NULL":"")+" RETURNING id"));
                    blockedBy(a,pid);
                    if(x==0)a.commit();else a.rollback();
                    pending.get();
                    b.commit();
                    assertEquals(prediction,"Owner "+rows(fresh,"SELECT owner FROM claim36").getFirst());
                }
                case "flow.cycle@1" -> {
                    execute(fresh,"CREATE TABLE IF NOT EXISTS locks36(id int)","TRUNCATE locks36","INSERT INTO locks36 VALUES(1),(2)");
                    execute(a,"SET LOCAL deadlock_timeout='500ms'");
                    b.setAutoCommit(false);
                    execute(b,"SET LOCAL deadlock_timeout='500ms'");
                    assertEquals("ok",acquire(a,1,false));
                    assertEquals(List.of(),rows(fresh,"SELECT id FROM locks36 WHERE id=1 FOR UPDATE SKIP LOCKED"));
                    String left,right;
                    if(x==0){
                        assertEquals("ok",acquire(b,2,false));
                        String aPid=rows(a,"SELECT pg_backend_pid()").getFirst();
                        var waiting=pool.submit(()->acquire(a,2,false));
                        blockedBy(b,aPid);
                        right=acquire(b,1,y==1);
                        b.commit();
                        left=waiting.get();
                        a.commit();
                    }else{
                        var waiting=pool.submit(()->acquire(b,1,y==1));
                        if(y==0)blockedBy(a,pid);
                        else assertEquals("55P03",waiting.get());
                        left=acquire(a,2,false);
                        a.commit();
                        right=waiting.get();
                        if(right.equals("ok"))right=acquire(b,2,false);
                        b.commit();
                    }
                    var outcomes=new java.util.ArrayList<>(List.of(left,right));
                    assertTrue(outcomes.remove("ok"));
                    assertEquals(prediction,switch(outcomes.getFirst()){
                        case "ok" -> "Both finish in sequence";
                        case "40P01" -> "Cycle · one abort 40P01";
                        case "55P03" -> "B fails 55P03";
                        default -> throw new AssertionError(outcomes);
                    });
                }
                default -> throw new AssertionError(key);
            }
        }
    }

    @Test @Order(21) void frameAndTransactionTransfer() throws SQLException {
        try(var c=open()){
            assertEquals(List.of("3|2"),rows(c,"WITH scores AS (SELECT n,rank() OVER(ORDER BY n DESC),dense_rank() OVER(ORDER BY n DESC) FROM (VALUES(6),(6),(3)) s(n)) SELECT rank,dense_rank FROM scores WHERE n=3"));
            assertEquals(List.of("8","4","9"),rows(c,"SELECT last_value(v) OVER(ORDER BY t) FROM (VALUES(1,8),(2,4),(3,9)) s(t,v) ORDER BY t"));
            execute(c,"CREATE TEMP TABLE save36(id text)");
            c.setAutoCommit(false);
            execute(c,"INSERT INTO save36 VALUES ('X')","SAVEPOINT mark","INSERT INTO save36 VALUES ('Y')","ROLLBACK TO mark");
            c.commit();
            assertEquals(List.of("X"),rows(c,"SELECT * FROM save36"));
        }
    }

    @Test @Order(20) void relationalTransfer() throws SQLException {
        try (var c = open()) {
            execute(c, "CREATE TEMP TABLE seats(flight int, day date, seat int, PRIMARY KEY(flight,day,seat))",
                "INSERT INTO seats VALUES (4,'2026-05-01',8),(4,'2026-05-02',8)",
                "CREATE TABLE shifts(id int PRIMARY KEY,worker int REFERENCES staff,slot int REFERENCES teams)",
                "INSERT INTO shifts VALUES (1,1,10),(2,1,10)",
                "CREATE TEMP TABLE reviews(alias text UNIQUE,rating int CHECK(rating BETWEEN 1 AND 5))",
                "INSERT INTO reviews DEFAULT VALUES", "INSERT INTO reviews DEFAULT VALUES");
            assertEquals("23505", assertThrows(SQLException.class, () -> execute(c,
                "INSERT INTO seats VALUES (4,'2026-05-01',8)")).getSQLState());
            assertEquals("23514", assertThrows(SQLException.class, () -> execute(c,
                "INSERT INTO reviews(rating) VALUES(6)")).getSQLState());
            assertEquals(List.of("Y"), rows(c, "WITH orders(id) AS (VALUES ('X'),('Y')), charges(id,paid) AS (VALUES ('X',false)) " +
                "SELECT o.id FROM orders o LEFT JOIN charges x ON o.id=x.id WHERE x.paid OR x.id IS NULL"));
            assertEquals(List.of("6"), rows(c, "SELECT count(c.id) FROM (VALUES(1),(2)) tags(id) CROSS JOIN (VALUES(3),(4),(5)) c(id)"));
            assertEquals(List.of("null|t"), rows(c, "SELECT NULL::text NOT IN ('a'), NOT EXISTS (SELECT 1 WHERE NULL::text='a')"));
            assertEquals("21000", assertThrows(SQLException.class, () -> rows(c,
                "SELECT (SELECT price FROM (VALUES(4),(4)) s(price))")).getSQLState());
            execute(c, "CREATE TABLE lesson_orders(id int)", "INSERT INTO lesson_orders VALUES (1),(2)",
                "CREATE VIEW current_orders AS SELECT count(*) FROM lesson_orders",
                "CREATE MATERIALIZED VIEW captured_orders AS SELECT count(*) FROM lesson_orders",
                "INSERT INTO lesson_orders VALUES (3)");
            String read = "SELECT * FROM current_orders CROSS JOIN captured_orders";
            assertEquals(List.of("3|2"), rows(c,read));
            execute(c,"REFRESH MATERIALIZED VIEW captured_orders");
            assertEquals(List.of("3|3"), rows(c,read));
            assertEquals(List.of("3"), rows(c,"WITH recent AS (SELECT * FROM current_orders) SELECT * FROM recent"));
            assertEquals("42P01", assertThrows(SQLException.class, () -> rows(c,"SELECT * FROM recent")).getSQLState());
        }
    }

    @Test @Order(18) void entityNameScopesId(){
        orm.inTransaction(s->{var p=new Purchase(36007,"draft");p.add(new Line(36007));s.persist(p);});
        orm.inTransaction(s->{
            var p=s.find(Purchase.class,36007);
            assertSame(p,s.find(Purchase.class,36007));
            var item=s.find(Line.class,36007);
            assertNotNull(item);assertNotSame(p,item);assertSame(p,item.purchase);
        });
    }

    @Entity @Table(name="label37") public static class Label37 { @Id int id; }
    @Entity @Table(name="box37") public static class Box37 {
        @Id String id;
        @OneToMany(mappedBy="box") List<Parcel37> parcels=new ArrayList<>();
    }
    @Entity @Table(name="parcel37") public static class Parcel37 {
        @Id int id;
        @ManyToOne @JoinColumn(name="box_id") Box37 box;
    }
    @Entity @Table(name="seq37") public static class Seq37 {
        @Id @SequenceGenerator(name="keys37",allocationSize=1)
        @GeneratedValue(strategy=GenerationType.SEQUENCE,generator="keys37") Integer id;
    }
    @Entity @Table(name="identity37") public static class Identity37 {
        @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Integer id;
    }

    @Entity(name = "Purchase") @Table(name = "purchases")
    public static class Purchase {
        @Id int id;
        @Version int version;
        String status;
        String note;
        @OneToMany(mappedBy = "purchase", cascade = CascadeType.ALL, orphanRemoval = true)
        List<Line> lines = new ArrayList<>();
        @ManyToMany @JoinTable(name="purchase_labels37", joinColumns=@JoinColumn(name="pid"),inverseJoinColumns=@JoinColumn(name="lid"))
        List<Label37> labels=new ArrayList<>();
        protected Purchase() {}
        Purchase(int id, String status) { this.id = id; this.status = status; }
        void add(Line line) { lines.add(line); line.purchase = this; }
    }

    @Entity @Table(name = "purchase_lines")
    public static class Line {
        @Id int id;
        @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "purchase_id")
        Purchase purchase;
        protected Line() {}
        Line(int id) { this.id = id; }
    }
}
