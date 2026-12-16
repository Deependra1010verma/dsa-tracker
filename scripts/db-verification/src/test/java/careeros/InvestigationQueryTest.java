package careeros;
import static org.junit.jupiter.api.Assertions.*;
import static careeros.DatabaseFixturesTest.*;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.Test;
import java.util.List;

class InvestigationQueryTest {
    @Test void cardinalityAndAccessPaths() throws Exception {
        try(var pg=EmbeddedPostgres.builder().setServerConfig("listen_addresses","127.0.0.1").start();
            var c=pg.getPostgresDatabase().getConnection()){
            execute(c,"create temp table tickets(id int primary key, cost int)",
                "insert into tickets values (1,8),(2,8),(3,5)",
                "create temp table tags(ticket int, name text)",
                "insert into tags values (1,'red'),(1,'blue'),(2,null)",
                "create temp table inbox(email text)",
                "insert into inbox select 'u'||n from generate_series(1,50000) n",
                "create index plain on inbox(email)", "analyze inbox");
            assertEquals(List.of("4|3|2|29|13"),rows(c,
                "select count(*),count(ticket),count(name),sum(cost),sum(distinct cost) from tickets left join tags on ticket=id"));
            assertEquals(List.of("21"),rows(c,"select sum(cost) from tickets"));
            assertEquals(List.of("2","3"),rows(c,"select id from tickets left join tags on ticket=id where name is null order by id"));
            String q="select email from inbox where lower(email)='u42'";
            assertTrue(rows(c,"explain analyze "+q).toString().contains("Seq Scan"));
            assertEquals(List.of("u42"),rows(c,q));
            execute(c,"create index folded on inbox(lower(email))","analyze inbox");
            assertTrue(rows(c,"explain analyze "+q).toString().contains("Index Scan using folded"));
            assertEquals(List.of("u42"),rows(c,q));
        }
    }
}
