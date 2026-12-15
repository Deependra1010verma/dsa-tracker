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

    @Entity(name = "Purchase") @Table(name = "purchases")
    public static class Purchase {
        @Id int id;
        @Version int version;
        String status;
        @OneToMany(mappedBy = "purchase", cascade = CascadeType.ALL, orphanRemoval = true)
        List<Line> lines = new ArrayList<>();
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
