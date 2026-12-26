package careeros;

import static org.junit.jupiter.api.Assertions.*;
import com.zaxxer.hikari.*;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import jakarta.persistence.*;
import org.hibernate.*;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.*;
import java.io.Serializable;
import java.lang.reflect.*;
import java.sql.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import javax.sql.DataSource;

class ReceiptPersistenceTest {
    static EmbeddedPostgres db;
    static HikariDataSource pool;
    static SessionFactory factory;
    static final List<String> sql=new CopyOnWriteArrayList<>();
    static final List<String> callbacks=new CopyOnWriteArrayList<>();
    static final AtomicInteger batches=new AtomicInteger();

    // Observe real JDBC calls without replacing their results.
    static <T> T observe(Class<T> type,T delegate) {
        return type.cast(java.lang.reflect.Proxy.newProxyInstance(type.getClassLoader(),new Class<?>[]{type},
            (proxy,method,args)-> {
                try {
                    Object result=method.invoke(delegate,args);
                    if(method.getName().equals("getConnection")) return observe(Connection.class,(Connection)result);
                    if(method.getName().equals("prepareStatement")) return observe(PreparedStatement.class,(PreparedStatement)result);
                    if(method.getName().equals("executeBatch")) batches.incrementAndGet();
                    return result;
                } catch(InvocationTargetException e) {throw e.getCause();}
            }));
    }
    @BeforeAll static void start() throws Exception {
        db=EmbeddedPostgres.builder().setServerConfig("listen_addresses","127.0.0.1").start();
        var cfg=new HikariConfig();
        cfg.setDataSource(db.getPostgresDatabase());
        cfg.setMaximumPoolSize(2);
        cfg.setMinimumIdle(0);
        cfg.setConnectionTimeout(500);
        pool=new HikariDataSource(cfg);
        var config=new Configuration().addAnnotatedClass(Receipt.class).addAnnotatedClass(Dispatch.class)
            .setProperty("hibernate.hbm2ddl.auto","create-drop")
            .setProperty("hibernate.jdbc.batch_size","4")
            .setProperty("hibernate.order_inserts","true")
            .setProperty("hibernate.cache.use_second_level_cache","false")
            .setProperty("hibernate.query.fail_on_pagination_over_collection_fetch","true")
            .setStatementInspector(statement->{sql.add(statement);return statement;});
        config.getProperties().put("hibernate.connection.datasource",observe(DataSource.class,pool));
        factory=config.buildSessionFactory();
    }
    @AfterAll static void stop() throws Exception {
        try { if(factory!=null) factory.close(); }
        finally { if(pool!=null) pool.close(); if(db!=null) db.close(); }
    }
    @AfterEach void released() {
        assertEquals(0,pool.getHikariPoolMXBean().getActiveConnections());
    }

    // example entities
    @Embeddable public static class Key implements Serializable {
        int tenant;
        String ref;
        public Key() {}
        Key(int tenant,String ref){this.tenant=tenant;this.ref=ref;}
        public boolean equals(Object o) {
            return o instanceof Key k && tenant==k.tenant && Objects.equals(ref,k.ref);
        }
        public int hashCode(){return Objects.hash(tenant,ref);}
    }
    // end
    @Entity(name="Receipt") @Table(name="receipts")
    public static class Receipt {
        @PostPersist void created(){callbacks.add("insert");}
        @PostLoad void loaded(){callbacks.add("load");}
        @PreUpdate void dirty(){callbacks.add("before-update");}
        @PostUpdate void flushed(){callbacks.add("after-update");}
        @PostRemove void deleted(){callbacks.add("remove");}
        @EmbeddedId Key id;
        @jakarta.persistence.Version int revision;
        @Column(nullable=false) int cents;
        @OneToMany(mappedBy="receipt",cascade=CascadeType.PERSIST,orphanRemoval=true)
        List<Dispatch> jobs=new ArrayList<>();
        protected Receipt(){}
        Receipt(Key id,int cents){this.id=id;this.cents=cents;}
        public int amount(){return cents;}
        // example associations
        void queue(Dispatch job) {
            jobs.add(job);
            job.receipt=this;
        }
        // end
    }
    @Entity(name="Dispatch") @Table(name="dispatches")
    public static class Dispatch {
        @Id @GeneratedValue(strategy=GenerationType.SEQUENCE) Long id;
        @ManyToOne(fetch=FetchType.LAZY,optional=false)
        @JoinColumns({@JoinColumn(name="tenant",referencedColumnName="tenant"),
                      @JoinColumn(name="ref",referencedColumnName="ref")})
        Receipt receipt;
        public Dispatch(){}
    }
    record Input(int tenant,String ref,int cents){}
    public record Summary(String ref,int cents){}
    static int scalar(String query) throws Exception {
        try(var c=pool.getConnection();var st=c.createStatement();var rs=st.executeQuery(query)){
            assertTrue(rs.next());return rs.getInt(1);
        }
    }
    @Test void callbackBoundaries() throws Exception {
        callbacks.clear();
        var id=new Key(9,"MONITOR");
        try(var s=factory.openSession()){
            var tx=s.beginTransaction();
            var row=new Receipt(id,10);
            assertFalse(s.contains(row));
            s.persist(row);
            assertTrue(s.contains(row));
            assertTrue(callbacks.isEmpty());
            s.flush();
            assertEquals(List.of("insert"),callbacks);
            s.clear();
            assertFalse(s.contains(row));
            var copy=s.find(Receipt.class,id);
            assertSame(copy,s.find(Receipt.class,id));
            copy.cents=11;
            assertEquals(List.of("insert","load"),callbacks);
            s.flush();
            assertEquals(List.of("insert","load","before-update","after-update"),callbacks);
            assertEquals(0,scalar("select count(*) from receipts where tenant=9"));
            s.remove(copy);
            s.flush();
            assertEquals("remove",callbacks.getLast());
            tx.commit();
        }
        System.out.println("LIFECYCLE "+callbacks);
    }
    @Test void deferredCommit() throws Exception {
        try(var c=pool.getConnection(); var st=c.createStatement()){
            st.execute("create temp table deferred_receipts(ref int unique deferrable initially deferred)");
            c.setAutoCommit(false);
            assertEquals(2,st.executeUpdate("insert into deferred_receipts values(1),(1)"));
            var failure=assertThrows(SQLException.class,c::commit);
            assertEquals("23505",failure.getSQLState());
            c.rollback();
            try(var rs=st.executeQuery("select count(*) from deferred_receipts")){
                assertTrue(rs.next());assertEquals(0,rs.getInt(1));
            }
            st.execute("drop table deferred_receipts");
            c.commit();
        }
    }
    @Test void boundedImport() throws Exception {
        batches.set(0);
        factory.inTransaction(s->{
            for(int i=1;i<=128;i++){
                s.persist(new Receipt(new Key(8,"L"+i),i));
                assertTrue(s.getStatistics().getEntityCount()<=8);
                if(i%8==0){s.flush();s.clear();assertEquals(0,s.getStatistics().getEntityCount());}
            }
        });
        assertEquals(128,scalar("select count(*) from receipts where tenant=8"));
        assertEquals(32,batches.get());
        System.out.println("IMPORT 128 rows, 32 JDBC batches, at most 8 managed entities");
    }
    @Test void lifecycle() throws Exception {
        Key k=new Key(1,"A");
        assertEquals(k,new Key(1,"A"));
        assertNotEquals(k,new Key(2,"A"));
        assertEquals(k.hashCode(),new Key(1,"A").hashCode());
        factory.inTransaction(s->s.persist(new Receipt(k,100)));
        sql.clear();
        factory.inTransaction(s->{
            // example context
            var first=s.find(Receipt.class,k);
            assertSame(first,s.find(Receipt.class,new Key(1,"A")));
            assertEquals(1,sql.size());
            s.clear();
            var second=s.find(Receipt.class,k);
            assertNotSame(first,second);
            assertEquals(2,sql.size());
            // end
            // example states
            s.detach(second);
            second.cents=120;
            Receipt managed=s.merge(second);
            assertFalse(s.contains(second));
            assertTrue(s.contains(managed));
            second.cents=999;
            assertEquals(120,managed.cents);
            // end
        });
        assertEquals(120,scalar("select cents from receipts where tenant=1"));
        try(var s=factory.openSession()){
            var tx=s.beginTransaction();
            // example flush
            var r=s.find(Receipt.class,k);
            sql.clear();
            r.cents=140;
            assertTrue(sql.isEmpty());
            s.flush();
            assertTrue(sql.getFirst().startsWith("update receipts"));
            // end
            System.out.println("FLUSH "+sql.getFirst());
            // example transactions
            assertEquals(120,scalar("select cents from receipts where tenant=1"));
            tx.rollback();
            assertEquals(120,scalar("select cents from receipts where tenant=1"));
            // end
        }
        factory.inTransaction(s->{
            // example bulk
            var loaded=s.find(Receipt.class,k);
            int n=s.createMutationQuery("update Receipt r set r.cents=125 where r.id=:k")
                .setParameter("k",k).executeUpdate();
            assertEquals(1,n);
            assertEquals(120,loaded.cents);
            s.clear();
            assertEquals(125,s.find(Receipt.class,k).cents);
            // end
        });
        factory.inTransaction(s->{
            var ref=s.getReference(Receipt.class,k);
            assertFalse(Hibernate.isInitialized(ref));
            assertEquals(125,ref.amount());
            assertTrue(Hibernate.isInitialized(ref));
            s.remove(ref);
            assertFalse(s.contains(ref));
        });
        assertEquals(0,scalar("select count(*) from receipts where tenant=1"));
    }

    @Test void reading() throws Exception {
        factory.inTransaction(s->{
            for(int i=1;i<=3;i++){
                var r=new Receipt(new Key(2,"R"+i),i*100);
                r.queue(new Dispatch());
                if(i==1) r.queue(new Dispatch());
                s.persist(r);
            }
        });
        assertEquals(4,scalar("select count(*) from dispatches d join receipts r on (d.tenant,d.ref)=(r.tenant,r.ref) where d.tenant=2"));
        var k=new Key(2,"R1");
        Receipt detached=factory.fromTransaction(s->s.find(Receipt.class,k));
        assertThrows(LazyInitializationException.class,()->detached.jobs.size());
        sql.clear();
        factory.inTransaction(s->{
            // example fetch
            var graph=s.createEntityGraph(Receipt.class);
            graph.addAttributeNodes("jobs");
            var r=s.find(Receipt.class,k,Map.of("jakarta.persistence.fetchgraph",graph));
            assertTrue(Hibernate.isInitialized(r.jobs));
            assertEquals(2,r.jobs.size());
            // end
        });
        assertEquals(1,sql.size());
        System.out.println("GRAPH "+sql.getFirst());
        sql.clear();
        factory.inTransaction(s->{
            // example n-plus-one
            var list=s.createQuery("select r from Receipt r where r.id.tenant=2 order by r.id.ref",Receipt.class).list();
            assertEquals(4,list.stream().mapToInt(r->r.jobs.size()).sum());
            assertEquals(4,sql.size());
            // end
        });
        sql.clear();
        factory.inTransaction(s->{
            // Same root keys and child count as the lazy traversal above.
            var list=s.createQuery("select r from Receipt r left join fetch r.jobs where r.id.tenant=2 order by r.id.ref",Receipt.class).list();
            assertEquals(List.of("R1","R2","R3"),list.stream().map(r->r.id.ref).toList());
            assertEquals(4,list.stream().mapToInt(r->r.jobs.size()).sum());
        });
        assertEquals(1,sql.size());
        sql.clear();
        factory.inTransaction(s->{
            // example fetch-pagination
            var ids=s.createQuery("select r.id.ref from Receipt r where r.id.tenant=:t order by r.id.ref",String.class)
                .setParameter("t",2).setMaxResults(2).list();
            var page=s.createQuery("select r from Receipt r left join fetch r.jobs where r.id.tenant=:t and r.id.ref in :refs order by r.id.ref",Receipt.class)
                .setParameter("t",2).setParameter("refs",ids).list();
            assertEquals(2,page.size());
            assertEquals(2,page.getFirst().jobs.size());
            // end
        });
        assertEquals(2,sql.size());
        factory.inTransaction(s->{
            // example queries
            var cb=s.getCriteriaBuilder();
            var q=cb.createQuery(Summary.class);
            var r=q.from(Receipt.class);
            q.select(cb.construct(Summary.class,r.get("id").get("ref"),r.get("cents")))
             .where(cb.equal(r.get("id").get("tenant"),2))
             .orderBy(cb.asc(r.get("id").get("ref")));
            assertEquals(List.of(new Summary("R1",100),new Summary("R2",200),
                new Summary("R3",300)),s.createQuery(q).list());
            // end
        });
        factory.inTransaction(s->{
            // example cascade
            Receipt r=s.find(Receipt.class,k);
            var old=r.jobs.removeFirst();
            old.receipt=null;
            s.flush();
            // end
        });
        assertEquals(3,scalar("select count(*) from dispatches where tenant=2"));
        sql.clear();
        // example cache
        for(int i=0;i<2;i++) factory.inTransaction(s->{
            var r=s.find(Receipt.class,k);
            assertSame(r,s.find(Receipt.class,k));
        });
        assertEquals(2,sql.size());
        // end
    }
    @Test void batching() throws Exception {
        batches.set(0);
        factory.inTransaction(s->{
            // example batching
            for(int i=1;i<=10;i++){
                s.persist(new Receipt(new Key(3,"K"+i),i));
                if(i%4==0){s.flush();s.clear();}
            }
            s.flush();
            s.clear();
            // end
        });
        assertEquals(10,scalar("select count(*) from receipts where tenant=3"));
        assertEquals(3,batches.get());
        System.out.println("BATCH 10 rows, "+batches.get()+" executeBatch calls");
    }
    @Test void capacity() throws Exception {
        // example pool
        try(var a=pool.getConnection();var b=pool.getConnection()){
            assertEquals(2,pool.getHikariPoolMXBean().getActiveConnections());
            assertThrows(SQLTransientConnectionException.class,()->{
                try(var ignored=pool.getConnection()){fail("third lease granted");}
            });
        }
        try(var next=pool.getConnection()){assertTrue(next.isValid(1));}
        // end
        System.out.println("POOL 2 held, third timed out, reacquired");
    }

    // example import
    static String accept(Session s,Input dto){
        if(dto.cents()<=0 || dto.ref()==null || dto.ref().isBlank()) return "INVALID";
        int n=s.createNativeMutationQuery("""
            insert into receipts(tenant,ref,cents,revision)
            values(:t,:ref,:c,0) on conflict(tenant,ref) do nothing
            """).setParameter("t",dto.tenant()).setParameter("ref",dto.ref())
            .setParameter("c",dto.cents()).executeUpdate();
        var r=s.find(Receipt.class,new Key(dto.tenant(),dto.ref()));
        if(n==0) return r.cents==dto.cents()?"REPLAY":"CONFLICT";
        var job=new Dispatch();
        r.queue(job);
        s.persist(job);
        return "NEW";
    }
    // end
    @Test void importAndRepair() throws Exception {
        var input=new Input(4,"A",100);
        assertThrows(IllegalStateException.class,()->factory.inTransaction(s->{
            accept(s,input); s.flush(); throw new IllegalStateException("interrupted");
        }));
        assertEquals(0,scalar("select count(*) from receipts where tenant=4"));
        assertEquals(0,scalar("select count(*) from dispatches where tenant=4"));
        var gate=new CyclicBarrier(2);
        try(var workers=Executors.newFixedThreadPool(2)){
            Callable<String> submit=()->factory.fromTransaction(s->{
                try {gate.await(3,TimeUnit.SECONDS);}
                catch(Exception e){throw new IllegalStateException(e);}
                return accept(s,input);
            });
            var a=workers.submit(submit);var b=workers.submit(submit);
            assertEquals(Set.of("NEW","REPLAY"),Set.of(a.get(6,TimeUnit.SECONDS),b.get(6,TimeUnit.SECONDS)));
        }
        factory.inTransaction(s->{
            assertEquals("INVALID",accept(s,new Input(4,"A",0)));
            assertEquals("CONFLICT",accept(s,new Input(4,"A",101)));
            assertEquals("NEW",accept(s,new Input(5,"A",100)));
        });
        assertEquals(1,scalar("select count(*) from dispatches where tenant=4"));
        assertEquals(1,scalar("select count(*) from dispatches where tenant=5"));
        assertEquals(1,scalar("select count(*) from receipts where tenant=4"));
        var k=new Key(4,"A");
        // example locking
        try(var a=factory.openSession();var b=factory.openSession()){
            var ta=a.beginTransaction();var tb=b.beginTransaction();
            var first=a.find(Receipt.class,k);
            var stale=b.find(Receipt.class,k);
            first.cents=110;
            ta.commit();
            stale.cents=120;
            assertThrows(OptimisticLockException.class,b::flush);
            tb.rollback();
        }
        // end
        assertEquals(110,scalar("select cents from receipts where tenant=4"));
        factory.inTransaction(s->{
            s.persist(new Receipt(new Key(4,"B"),20));
            var c=new Receipt(new Key(4,"C"),30);
            c.queue(new Dispatch());
            c.queue(new Dispatch());
            s.persist(c);
        });
        // example reconcile
        sql.clear();
        var exceptions=factory.fromTransaction(s->s.createQuery("""
            select r.id.ref, count(j)
            from Receipt r left join r.jobs j
            where r.id.tenant=:t
            group by r.id.ref having count(j)<>1
            order by r.id.ref
            """,Object[].class).setParameter("t",4).list());
        assertEquals(2,exceptions.size());
        assertArrayEquals(new Object[]{"B",0L},exceptions.get(0));
        assertArrayEquals(new Object[]{"C",2L},exceptions.get(1));
        assertEquals(1,sql.size());
        // end
        System.out.println("RECONCILE "+sql.getFirst());
        System.out.println("IMPORT rollback, race NEW/REPLAY, tenant separation, version conflict passed");
    }
}
