package careeros;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.*;
import org.junit.jupiter.api.Test;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.sql.SQLException;
import java.util.*;

class WorkSimulationTest {
    record OrderInput(@Min(1) int quantity) {}
    @RestController
    static class Controller {
        int calls;
        @PostMapping("/orders")
        void submit(@Valid @RequestBody OrderInput body) { calls++; }
    }
    @Test void directVersusMvc() throws Exception {
        var direct = new Controller();
        direct.submit(new OrderInput(0));
        assertEquals(1,direct.calls);
        var controller = new Controller();
        var mvc = MockMvcBuilders.standaloneSetup(controller).build();
        for(String invalid : List.of("{","{\"quantity\":0}"))
            mvc.perform(post("/orders").contentType("application/json").content(invalid))
                .andExpect(status().isBadRequest());
        assertEquals(0,controller.calls);
        mvc.perform(post("/orders").contentType("application/json").content("{\"quantity\":1}"))
            .andExpect(status().isOk());
        assertEquals(1,controller.calls);
    }

    @Test void reviewAndIntegration() throws Exception {
        try (var pg=EmbeddedPostgres.builder().setServerConfig("listen_addresses","127.0.0.1").start();
             var c=pg.getPostgresDatabase().getConnection(); var s=c.createStatement()) {
            s.execute("CREATE TABLE support(id int primary key, label text, internal_note text, staff_code text)");
            for (int width : List.of(4,5)) {
                if(width==5)s.execute("alter table support add column extra text");
                try(var r=s.executeQuery("select * from support order by id")){
                    assertEquals(width,r.getMetaData().getColumnCount());
                }
                try(var r=s.executeQuery("select id,label from support order by id")){
                    var meta=r.getMetaData();
                    assertEquals(2,meta.getColumnCount());
                    assertEquals("id",meta.getColumnName(1));
                    assertEquals("label",meta.getColumnName(2));
                }
            }
            s.execute("create table feed(stamp int not null,id int primary key)");
            s.execute("insert into feed values (9,8),(9,7),(9,6),(8,5)");
            s.execute("create index feed_order on feed(stamp desc,id desc)");
            for(String predicate:List.of("stamp < 9","(stamp,id)<(9,7)","stamp<9 or (stamp=9 and id<7)")){
                var ids=new ArrayList<Integer>();
                try(var r=s.executeQuery("select id from feed where "+predicate+" order by stamp desc,id desc limit 2")){
                    while(r.next()) ids.add(r.getInt(1));
                }
                assertEquals(predicate.equals("stamp < 9")?List.of(5):List.of(6,5),ids);
            }
            var fake = new HashSet<String>();
            assertTrue(fake.add(null));
            assertFalse(fake.add(null));
            s.execute("create table holds(account int not null,token text,unique(account,token))");
            for(int n=0;n<2;n++)assertEquals(1,s.executeUpdate("insert into holds values (8,null)"));
            s.execute("create table fixed(account int not null,token text not null,unique(account,token))");
            assertEquals("23502",assertThrows(SQLException.class,()->s.execute("insert into fixed values(8,null)")).getSQLState());
            s.execute("insert into fixed values(8,'A'),(9,'A')");
            assertEquals("23505",assertThrows(SQLException.class,()->s.execute("insert into fixed values(8,'A')")).getSQLState());
        }
    }
}
