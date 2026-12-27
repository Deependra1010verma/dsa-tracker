export const schema = `create table receipts(tenant int,ref varchar(32),cents int not null check(cents>0),revision int not null default 0,primary key(tenant,ref));
create table dispatches(id bigint generated always as identity primary key,tenant int not null,ref varchar(32) not null,state varchar(32) not null default 'pending',foreign key(tenant,ref) references receipts);
`;
export const models: Record<string, string> = {
  "model/Key.java": `package model;
import jakarta.persistence.*;
import java.util.*;
@Embeddable
public class Key implements java.io.Serializable {
 public int tenant;
 public String ref;
 public Key(){}
 public Key(int tenant,String ref){this.tenant=tenant;this.ref=ref;}
 public boolean equals(Object o){
  return o instanceof Key k && k.tenant==tenant && Objects.equals(k.ref,ref);
 }
 public int hashCode(){return Objects.hash(tenant,ref);}
}`,
  "model/Receipt.java": `package model;
import jakarta.persistence.*;
import java.util.*;
@Entity @Table(name="receipts")
@Cacheable
public class Receipt {
 @EmbeddedId public Key id;
 public int cents;
 @Version public int revision;
 @OneToMany(mappedBy="receipt",cascade=CascadeType.ALL,orphanRemoval=true)
 @OrderBy("id") public List<Dispatch> jobs=new ArrayList<>();
 public Receipt(){}
 public Receipt(Key k,int value){id=k;cents=value;}
 public void queue(Dispatch job){jobs.add(job);job.receipt=this;}
}`,
  "model/Dispatch.java": `package model;
import jakarta.persistence.*;
@Entity @Table(name="dispatches")
public class Dispatch {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false)
 @JoinColumns({@JoinColumn(name="tenant",referencedColumnName="tenant"),@JoinColumn(name="ref",referencedColumnName="ref")})
 public Receipt receipt;
 public String state="pending";
}`,
  "model/Summary.java": `package model;
public record Summary(String ref,int cents){
 public String toString(){return ref+":"+cents;}
}`,
};
export const imports = `import org.hibernate.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import com.zaxxer.hikari.*;
import model.*;
import java.util.*;
import java.util.concurrent.*;
`;
export function solution(body: string, helpers = "") {
  return (
    imports +
    `
public class Main {
 public static String solve(SessionFactory f,HikariDataSource pool,int tenant,String ref,int amount) throws Exception {
  Key key=new Key(tenant,ref);
  ` +
    body +
    `
 }
 ` +
    helpers +
    `
}
`
  );
}
export const check = `import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import model.*;
class Checks {
 @Test void tenantIsolation(){
   assertNotEquals(new Key(1,"A"),new Key(2,"A"));
   assertEquals(new Key(1,"A"),new Key(1,"A"));
 }
 @Test void connection() throws Exception {
   try(var c=Judge.pool.getConnection()){
    assertFalse(c.isClosed());
   }
 }
}`;
// Public bootstrap only. No verdict, expected rows or private fixtures in the learner container.
export function driver(extra: string[], cache: boolean, checks: boolean, checkLeases: boolean) {
  return (
    imports +
    `
class Judge {
 static HikariDataSource pool;
 static SessionFactory factory;
 public static void main(String[] args)throws Exception {
  java.util.logging.LogManager.getLogManager().reset();
  var in=new java.util.Scanner(System.in);
  var config=new HikariConfig();
  config.setJdbcUrl("jdbc:postgresql://127.0.0.1:5432/postgres?sslmode=disable&connectTimeout=2&socketTimeout=4");
  config.setUsername("learner");config.setPassword(in.nextLine());
  config.setMinimumIdle(0);config.setMaximumPoolSize(2);
  config.setConnectionTimeout(500);
  try(var ds=new HikariDataSource(config)){
   pool=ds;
   var cfg=new org.hibernate.cfg.Configuration();
   cfg.addAnnotatedClass(Receipt.class).addAnnotatedClass(Dispatch.class);
   ` +
    extra.map((t) => "cfg.addAnnotatedClass(" + t + ".class);").join("\n") +
    `
   cfg.getProperties().put("hibernate.connection.datasource",ds);
   cfg.setProperty("hibernate.hbm2ddl.auto","validate")
    .setProperty("hibernate.jdbc.batch_size","4")
    .setProperty("hibernate.query.fail_on_pagination_over_collection_fetch","true")
    .setProperty("hibernate.generate_statistics","true")
    .setProperty("hibernate.cache.use_second_level_cache","` +
    cache +
    `")
    .setProperty("hibernate.cache.use_query_cache","` +
    cache +
    `");
   ` +
    (cache
      ? 'cfg.setProperty("hibernate.cache.region.factory_class","jcache").setProperty("hibernate.javax.cache.missing_cache_strategy","create");'
      : "") +
    `
   try(var f=cfg.buildSessionFactory()){
    factory=f;
    ` +
    (checks
      ? `var listener=new org.junit.platform.launcher.listeners.SummaryGeneratingListener();
     org.junit.platform.launcher.core.LauncherFactory.create().execute(
       org.junit.platform.launcher.core.LauncherDiscoveryRequestBuilder.request()
       .selectors(org.junit.platform.engine.discovery.DiscoverySelectors.selectClass(Checks.class)).build(),listener);
     var stats=listener.getSummary();
     stats.printFailuresTo(new java.io.PrintWriter(System.err,true));
     if(stats.getTestsSucceededCount()==0||stats.getTotalFailureCount()!=0)System.exit(7);
     System.out.print(stats.getTestsSucceededCount()+" JUnit checks passed");`
      : `var result=Main.solve(f,ds,in.nextInt(),in.next(),in.nextInt());
     ` + (checkLeases ? `if(ds.getHikariPoolMXBean().getActiveConnections()!=0){
       System.out.print("Connection still checked out"); return;
     }
     try(var first=ds.getConnection();var second=ds.getConnection()){
       if(!first.getAutoCommit()||!second.getAutoCommit()){
         System.out.print("Pool lease did not reset");return;
       }
     }` : "") + "System.out.print(result);") +
    `
   }
  }
 }
}`
  );
}
