package careeros;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.test.web.servlet.*;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.support.TransactionTemplate;

class KitApiTest {
    static EmbeddedPostgres cluster;
    static JdbcTemplate db;
    static MockMvc api;
    @BeforeAll static void start() throws Exception {
        cluster=EmbeddedPostgres.builder().setServerConfig("listen_addresses","127.0.0.1")
            .setServerConfig("statement_timeout","4s").start();
        var ds=cluster.getPostgresDatabase();
        db=new JdbcTemplate(ds);
        db.execute("""
            create table stock(sku text primary key,n int not null check(n>=0));
            create table holds(owner text,k text,units int not null check(units between 1 and 10),
              state text not null check(state in ('HELD','CANCELLED')),primary key(owner,k));
            """);
        api=MockMvcBuilders.standaloneSetup(new KitApi(db,new TransactionTemplate(new DataSourceTransactionManager(ds)))).build();
    }
    @AfterAll static void close() throws Exception {if(cluster!=null)cluster.close();}
    @BeforeEach void seed(){
        db.execute("truncate holds,stock");
        db.update("insert into stock values('CABLE',6),('SENSOR',2)");
    }
    int order(String user,String key,int units) throws Exception {
        return api.perform(post("/kits/"+key).principal(()->user).contentType("application/json")
            .content("{\"units\":"+units+"}")).andReturn().getResponse().getStatus();
    }
    void stock(int cables,int sensors,int holds){
        assertEquals(List.of(cables,sensors),db.queryForList("select n from stock order by sku",Integer.class));
        assertEquals(holds,db.queryForObject("select count(*) from holds",Integer.class));
    }
    @Test void retriesAndIsolation() throws Exception {
        api.perform(post("/kits/A").principal(()->"E").contentType("application/json")
            .content("{\"units\":1.5}")).andExpect(status().isBadRequest());
        assertEquals(400,order("E","A",0));
        assertEquals(400,order("E","bad",1));
        assertEquals(409,order("E","B",3));
        stock(6,2,0);
        assertEquals(201,order("E","A",1));
        api=MockMvcBuilders.standaloneSetup(new KitApi(db,new TransactionTemplate(
            new DataSourceTransactionManager(db.getDataSource())))).build();
        assertEquals(200,order("E","A",1));
        assertEquals(409,order("E","A",2));
        api.perform(get("/kits/A").principal(()->"W")).andExpect(status().isNotFound());
        api.perform(delete("/kits/A").principal(()->"W")).andExpect(status().isNotFound());
        assertEquals(201,order("W","A",1));
        stock(2,0,2);
    }
    List<Integer> race(Callable<Integer> first,Callable<Integer> second) throws Exception {
        var gate=new CyclicBarrier(2);
        try(var workers=Executors.newFixedThreadPool(2)){
            var a=workers.submit(()->{gate.await(3,TimeUnit.SECONDS);return first.call();});
            var b=workers.submit(()->{gate.await(3,TimeUnit.SECONDS);return second.call();});
            return java.util.stream.Stream.of(a.get(),b.get()).sorted().toList();
        }
    }
    @Test void lastKit() throws Exception {
        assertEquals(201,order("E","A",1));
        assertEquals(List.of(201,409),race(()->order("E","B",1),()->order("W","C",1)));
        stock(2,0,2);
    }
    @Test void duplicateThenCancel() throws Exception {
        assertEquals(List.of(200,201),race(()->order("E","A",2),()->order("E","A",2)));
        stock(2,0,1);
        Callable<Integer> cancel=()->api.perform(delete("/kits/A").principal(()->"E"))
            .andExpect(jsonPath("$.state").value("CANCELLED")).andReturn().getResponse().getStatus();
        assertEquals(List.of(200,200),race(cancel,cancel));
        assertEquals(200,order("E","A",2));
        api.perform(get("/kits/A").principal(()->"E")).andExpect(jsonPath("$.state").value("CANCELLED"));
        stock(6,2,1);
    }
}
