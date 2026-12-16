package careeros;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.security.Principal;
import java.util.List;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

// The principal and its permissions are fixture inputs, not an authentication mechanism.
class LendingTest {
    static EmbeddedPostgres postgres;
    static JdbcTemplate sql;
    static TransactionTemplate tx;
    static MockMvc api;
    static final List<String> audit = new CopyOnWriteArrayList<>();

    @BeforeAll static void start() throws Exception {
        postgres = EmbeddedPostgres.builder().setServerConfig("listen_addresses","127.0.0.1")
            .setServerConfig("statement_timeout","6s").start();
        var source = postgres.getPostgresDatabase();
        sql = new JdbcTemplate(source);
        tx = new TransactionTemplate(new DataSourceTransactionManager(source));
        api = MockMvcBuilders.standaloneSetup(new Desk()).build();
        sql.execute("create table stock(book int primary key, copies int not null check(copies>=0))");
        sql.execute("create table loans(id bigint generated always as identity primary key, member text not null, request_key text not null, book int not null references stock, unique(member, request_key))");
        sql.execute("create table inbox(event text primary key)");
    }
    @AfterAll static void close() throws Exception { if(postgres!=null) postgres.close(); }
    @BeforeEach void reset(){
        sql.execute("truncate stock, loans, inbox restart identity");
        sql.update("insert into stock values (42,3),(43,0)");
        audit.clear();
    }
    @Test void receiptAndEffectMustCommitTogether() {
        sql.execute("create table applied(event_id int primary key)");
        sql.execute("create table receipt_credits(event_id int primary key)");
        for(boolean atomic : new boolean[]{false,true}) {
            int id=atomic?12:11;
            Runnable mark=()->sql.update("insert into applied values (?)",id);
            if(!atomic) tx.executeWithoutResult(s->mark.run());
            tx.executeWithoutResult(s->{
                if(atomic) mark.run();
                sql.update("insert into receipt_credits values (?)",id);
                s.setRollbackOnly();
            });
            for(int n=0;n<2;n++) tx.executeWithoutResult(s->{
                if(sql.update("insert into applied values (?) on conflict do nothing",id)==1)
                    sql.update("insert into receipt_credits values (?)",id);
            });
            assertEquals(atomic?1:0,sql.queryForObject("select count(*) from receipt_credits where event_id=?",Integer.class,id));
        }
    }
    @Test void mixedReaderMigration() {
        sql.execute("create table terms(id int primary key, days int not null)");
        sql.update("insert into terms values (1,2)");
        var missing = assertThrows(org.springframework.jdbc.BadSqlGrammarException.class,
            () -> count("select hours from terms"));
        assertEquals("42703", missing.getSQLException().getSQLState());
        sql.execute("alter table terms add column hours int");
        sql.execute("alter table terms alter column days drop not null");
        sql.update("update terms set hours=days*24");
        assertEquals(0,count("select count(*) from terms where days is null"));
        sql.update("insert into terms values (2,null,36)");
        assertEquals(1,count("select count(days) from terms"));
        assertEquals(List.of(48,36),sql.queryForList(
            "select coalesce(hours,days*24) from terms order by id",Integer.class));
        assertEquals(1,count("select count(*) from terms where hours%24<>0"));
        // Compatible roll-forward keeps fractional days intact.
        sql.update("insert into terms values (3,1,24)");
        assertEquals(0,count("select count(*) from terms where days*24<>hours"));
        assertEquals(36,count("select hours from terms where id=2"));
    }
    @Test void relayBoundaries() throws Exception {
        sql.execute("create table sent_event(event text primary key, loan bigint references loans)");
        sql.execute("create table received_event(sub text, event text, primary key(sub,event))");
        sql.execute("create table credits(balance int)");
        sql.update("insert into credits values (0)");
        try {
            for(boolean crash: List.of(true,false)){
                tx.executeWithoutResult(s -> {
                    var receipt=(Receipt)borrow("Blue","K7",42,false).getBody();
                    sql.update("insert into sent_event values ('E9',?)",receipt.id());
                    if(crash)s.setRollbackOnly();
                });
                assertEquals(crash?0:1,count("select count(*) from loans"));
                assertEquals(crash?0:1,count("select count(*) from sent_event"));
            }
            Callable<Integer> handler=()->tx.execute(s->{
                int claimed=sql.update("insert into received_event values ('desk','E9') on conflict do nothing");
                if(claimed==1) sql.update("update credits set balance=balance+1");
                return claimed;
            });
            try(var pool=Executors.newFixedThreadPool(2)){
                var both=pool.invokeAll(List.of(handler,handler));
                assertEquals(1,both.getFirst().get()+both.getLast().get());
            }
            assertEquals(0,handler.call());
            assertEquals(1,count("select balance from credits"));
            sql.execute("create table loan_view(id int primary key, version int)");
            for(var order : List.of(List.of(6,5,6),List.of(5,6,6))){
                sql.update("insert into loan_view values(1,4) on conflict(id) do update set version=4");
                for(int v:order)sql.update("update loan_view set version=? where id=1 and version<?",v,v);
                assertEquals(6,count("select version from loan_view"));
            }
        } finally {
            sql.execute("drop table sent_event");
        }
    }
    interface Gateway { void notifyDesk(); }
    static boolean issue(Gateway g, boolean repair){
        return tx.execute(s -> {
            if(sql.update("update stock set copies=copies-1 where book=42 and copies>0")==0) return false;
            try { g.notifyDesk(); return true; }
            catch(IllegalStateException ex){
                if(repair) s.setRollbackOnly();
                return false;
            }
        });
    }
    @Test void falseNegative(){
        var g = org.mockito.Mockito.mock(Gateway.class);
        org.mockito.Mockito.doThrow(new IllegalStateException()).when(g).notifyDesk();
        assertFalse(issue(g,false));
        org.mockito.Mockito.verify(g).notifyDesk();
        assertEquals(2,copies());
        reset();
        assertFalse(issue(g,true));
        assertEquals(3,copies());
        assertTrue(issue(()->{},true));
        assertEquals(2,copies());
    }
    @Test void exhausted(){
        sql.update("update stock set copies=0 where book=42");
        assertFalse(issue(()->fail("No stock to notify"),true));
        assertEquals(0,copies());
    }
    @Test void independentAudit(){
        for(boolean separate : List.of(false,true)){
            var nested = new TransactionTemplate(tx.getTransactionManager());
            if(separate) nested.setPropagationBehavior(TransactionTemplate.PROPAGATION_REQUIRES_NEW);
            tx.executeWithoutResult(s -> {
                sql.update("update stock set copies=2 where book=42");
                nested.executeWithoutResult(inner -> sql.update("insert into inbox values ('audit')"));
                s.setRollbackOnly();
            });
            assertEquals(3,copies());
            assertEquals(separate?1:0,count("select count(*) from inbox"));
        }
    }
    @Test void counterAndSnapshot() throws Exception {
        class DeskCount {
            volatile int total;
            final CyclicBarrier read = new CyclicBarrier(2);
            void record() throws Exception {
                int n=total;
                read.await(3,TimeUnit.SECONDS);
                total=n+1;
            }
        }
        var d=new DeskCount();
        var safe=new java.util.concurrent.atomic.AtomicInteger();
        try(var pool=Executors.newFixedThreadPool(2)){
            Callable<Integer> job=()->{d.record();return safe.incrementAndGet();};
            var tasks=pool.invokeAll(List.of(job,job));
            for(var task:tasks)task.get();
        }
        assertEquals(1,d.total);
        assertEquals(2,safe.get());
        record Batch(List<Integer> ids){}
        var ids=new java.util.ArrayList<>(List.of(42));
        var live=new Batch(ids);
        var snapshot=new Batch(List.copyOf(ids));
        ids.add(43);
        assertEquals(2,live.ids().size());
        assertEquals(1,snapshot.ids().size());
    }
    static int count(String query){return sql.queryForObject(query,Integer.class);}
    static int copies(){return count("select copies from stock where book=42");}
    record Receipt(long id,int book){}
    static class Unavailable extends RuntimeException {}
    static ResponseEntity<?> borrow(String member,String key,int book, boolean interrupt) {
        return tx.execute(status -> {
            var claim = sql.query("insert into loans(member,request_key,book) values (?,?,?) on conflict(member,request_key) do nothing returning id",
                (rs,i)->rs.getLong(1),member,key,book);
            if(claim.isEmpty()){
                var previous = sql.queryForObject("select id,book from loans where member=? and request_key=?",
                    (rs,i)->new Receipt(rs.getLong(1),rs.getInt(2)),member,key);
                return previous.book()==book ? ResponseEntity.ok(previous) : ResponseEntity.status(409).build();
            }
            if(sql.update("update stock set copies=copies-1 where book=? and copies>0",book)==0) throw new Unavailable();
            if(interrupt) throw new IllegalStateException();
            return ResponseEntity.status(201).body(new Receipt(claim.getFirst(),book));
        });
    }
    @RestController
    static class Desk {
        @PostMapping("/loans")
        ResponseEntity<?> create(Principal me,@RequestHeader("Idempotency-Key") String key,@RequestParam("book") int book){
            if(me==null) return ResponseEntity.status(401).build();
            if(!me.getName().equals("Blue"))return ResponseEntity.status(403).build();
            if(book<1||key.isBlank())return ResponseEntity.badRequest().build();
            if(sql.queryForList("select book from stock where book=?",book).isEmpty())return ResponseEntity.notFound().build();
            try{return borrow(me.getName(),key,book,false);}
            catch(Unavailable e){return ResponseEntity.status(409).build();}
        }
        @GetMapping("/loans/{id}")
        ResponseEntity<?> detail(Principal me,@PathVariable("id") long id){
            if(me==null)return ResponseEntity.status(401).build();
            if(!List.of("Blue","Green").contains(me.getName()))return ResponseEntity.status(403).build();
            var rows=sql.query("select id,book from loans where member=? and id=?",
                (rs,i)->new Receipt(rs.getLong(1),rs.getInt(2)),me.getName(),id);
            audit.add("request-7 "+(rows.isEmpty()?"404":"200"));
            return rows.isEmpty()?ResponseEntity.notFound().build():ResponseEntity.ok(rows.getFirst());
        }
    }
    @Test void endpointAndOwnerBoundary() throws Exception {
        for(var sample:List.of("Green 42 403","Blue 0 400","Blue 43 409","Blue 42 201","Blue 42 200","Blue 43 409")){
            var p=sample.split(" ");
            api.perform(post("/loans").principal(()->p[0]).header("Idempotency-Key","K9").param("book",p[1]))
               .andExpect(status().is(Integer.parseInt(p[2])));
        }
        assertEquals(2,copies());
        assertEquals(1,count("select count(*) from loans"));
        int id=count("select id from loans");
        api.perform(get("/loans/"+id).principal(()->"Blue")).andExpect(status().isOk()).andExpect(jsonPath("$.book").value(42));
        for(int n:List.of(id,999)){
            api.perform(get("/loans/"+n).principal(()->"Green")).andExpect(status().isNotFound()).andExpect(content().string(""));
        }
        api.perform(get("/loans/"+id)).andExpect(status().isUnauthorized());
        assertEquals(List.of("request-7 200","request-7 404","request-7 404"),audit);
        // The original ID-only lookup reaches the log twice. Count hits without logging a record.
        int hits=0;
        for(int lookup:List.of(id,id,999)) {
            if(!sql.queryForList("select id from loans where id=?",lookup).isEmpty()) hits++;
        }
        assertEquals(2,hits);
        assertEquals(2,copies());
    }
    @Test void simultaneousRetryAndRollback() throws Exception {
        assertThrows(IllegalStateException.class,()->borrow("Blue","K9",42,true));
        assertEquals(3,copies());
        assertEquals(0,count("select count(*) from loans"));
        var gate=new CyclicBarrier(2);
        try(var pool=Executors.newFixedThreadPool(2)){
            Callable<ResponseEntity<?>> request=()->{gate.await(4,TimeUnit.SECONDS);return borrow("Blue","K9",42,false);};
            var a=pool.submit(request); var b=pool.submit(request);
            var left=a.get(10,TimeUnit.SECONDS);var right=b.get(10,TimeUnit.SECONDS);
            assertEquals(left.getBody(),right.getBody());
            assertEquals(List.of(200,201),java.util.stream.Stream.of(left,right).map(x->x.getStatusCode().value()).sorted().toList());
        }
        assertEquals(2,copies());
        assertEquals(1,count("select count(*) from loans"));
        assertEquals(201,borrow("Green","K9",42,false).getStatusCode().value());
    }
    @Test void reproduceDuplicateAndEventReturn(){
        sql.execute("alter table loans drop constraint loans_member_request_key_key");
        try{
            for(int i=0;i<2;i++)tx.executeWithoutResult(s->{
                sql.update("update stock set copies=copies-1 where book=42 and copies>0");
                sql.update("insert into loans(member,request_key,book) values ('Blue','K9',42)");
            });
            assertEquals(1,copies());
            assertEquals(2,count("select count(*) from loans"));
        }finally{
            sql.execute("truncate loans");
            sql.execute("alter table loans add unique(member,request_key)");
        }
        for(boolean deduplicate:List.of(false,true)){
            sql.update("update stock set copies=0");
            for(int i=0;i<2;i++)tx.executeWithoutResult(s->{
                if(!deduplicate||sql.update("insert into inbox values ('R4') on conflict do nothing")==1)
                    sql.update("update stock set copies=copies+1 where book=42");
            });
            assertEquals(deduplicate?1:2,copies());
        }
    }
    @Test void countAndListShareScope(){
        String dataset="with visible(id,member,is_open) as (select n,case when n<=4 then 'Blue' else 'Green' end,n not in (4,9,10) from generate_series(1,10) as n) ";
        assertEquals(7,count(dataset+"select count(*) from visible where is_open"));
        assertEquals(3,count(dataset+"select count(*) from visible where member='Blue' and is_open"));
        assertEquals(List.of(1,2),sql.queryForList(dataset+"select id from visible where member=? and is_open order by id limit 2",Integer.class,"Blue"));
    }
    @Test void isolatedReportsInBothOrders(){
        class Counter {int exports;}
        for(boolean writerFirst:List.of(true,false)){
            Counter shared=new Counter();
            if(writerFirst)shared.exports++;
            assertEquals(writerFirst?1:0,shared.exports);
            Counter own=new Counter();
            assertEquals(0,own.exports);
            if(!writerFirst)shared.exports++;
            assertEquals(1,shared.exports);
        }
    }
}
