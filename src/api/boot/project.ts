import { checkoutSeeds, security } from "./catalog.js";
export const schema = `create table entries(id varchar(64) primary key, owner varchar(32) not null, amount int not null check(amount>=0), revision int not null default 0, active boolean not null default true);
create table events(id varchar(64) primary key, kind varchar(32) not null);
`;
export const imports = `package api;
import java.util.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.context.annotation.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.stereotype.*;
import org.springframework.transaction.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
`;
export const entry = `package api;
import jakarta.persistence.*;
@Entity @Table(name="entries")
public class Entry {
 @Id public String id;
 public String owner;
 public int amount;
 @Version public int revision;
 public boolean active=true;
 public Entry(){}
 public Entry(String id,String owner,int amount){this.id=id;this.owner=owner;this.amount=amount;}
}
`;
export const repo = (code = "") =>
  `package api;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.domain.*;
public interface Entries extends JpaRepository<Entry,String>{
 ` +
  code +
  `
}
`;
export const identity = `package api;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.security.Principal;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

// Local exercise identity only. The gateway provides a synthetic bearer value.
@Component
public class ExerciseIdentity extends OncePerRequestFilter {
 @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain) throws IOException,ServletException {
  String owner=request.getHeader("X-Owner");
  if(owner==null){chain.doFilter(request,response);return;}
  if(!("Bearer practice-"+owner).equals(request.getHeader("Authorization"))){
   response.setStatus(401);return;
  }
  chain.doFilter(new HttpServletRequestWrapper(request){
   @Override public Principal getUserPrincipal(){return ()->owner;}
   @Override public String getRemoteUser(){return owner;}
  },response);
 }
}
`;
export const app = `package api;
import org.springframework.boot.autoconfigure.SpringBootApplication;
@SpringBootApplication
public class Application {}
`;
export const main = `import org.springframework.boot.SpringApplication;
public class Main {
 public static void main(String[] args){ SpringApplication.run(api.Application.class,args); }
}
`;
export function driver(tests: boolean, limit: number, task: string, hidden: boolean) {
  return (
    `class Judge {
 public static void main(String[] args)throws Exception{
  var password=new java.util.Scanner(System.in).nextLine();
  System.setProperty("spring.datasource.url","jdbc:postgresql://127.0.0.1:5432/postgres?sslmode=disable&socketTimeout=4");
  System.setProperty("spring.datasource.username","learner");
  System.setProperty("spring.datasource.password",password);
  System.setProperty("spring.datasource.hikari.maximum-pool-size","3");
  ` +
    (task === "pool"
      ? 'System.setProperty("spring.datasource.hikari.connection-timeout","300");'
      : "") +
    `
  System.setProperty("spring.datasource.hikari.minimum-idle","0");
  System.setProperty("server.address","127.0.0.1");
  System.setProperty("server.port","8080");
  
  System.setProperty("server.tomcat.threads.min-spare","1");
  System.setProperty("server.shutdown","immediate");
  System.setProperty("spring.main.banner-mode","off");
  System.setProperty("logging.level.root","ERROR");
  System.setProperty("logging.exception-conversion-word","%ex{2}");
  System.setProperty("logging.level.org.springframework.boot.SpringApplication","OFF");
  System.setProperty("spring.jpa.hibernate.ddl-auto","validate");
  System.setProperty("spring.jpa.open-in-view","false");
  System.setProperty("spring.profiles.active","` +
    (hidden && ["profiles", "ports"].includes(task) ? "live" : "practice") +
    `");
  System.setProperty("export.csv","` +
    (hidden ? "true" : "false") +
    `");
  System.setProperty("course.limit","` +
    limit +
    `");
  ` +
    (tests
      ? `var listener=new org.junit.platform.launcher.listeners.SummaryGeneratingListener();
  org.junit.platform.launcher.core.LauncherFactory.create().execute(
    org.junit.platform.launcher.core.LauncherDiscoveryRequestBuilder.request()
      .selectors(org.junit.platform.engine.discovery.DiscoverySelectors.selectClass(api.Checks.class)).build(),listener);
  var summary=listener.getSummary();
  summary.printFailuresTo(new java.io.PrintWriter(System.err,true));
  if(summary.getTestsSucceededCount()==0||summary.getTotalFailureCount()>0)System.exit(7);
  System.out.print(summary.getTestsSucceededCount()+" tests passed");System.exit(0);`
      : "try{Main.main(args);}catch(Throwable t){while(t.getCause()!=null&&t.getCause()!=t)t=t.getCause();System.err.println(t);System.exit(1);}") +
    `
 }
}`
  );
}
export function checks(
  method: string,
  path: string,
  body: string,
  status: number,
  owner: string,
  match: string,
  exercise: string,
) {
  const synthetic = security.includes(exercise);
  const auth = ["jwt", "handoff", ...checkoutSeeds].includes(exercise)
    ? '.with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt().jwt(j->j.subject("' +
      owner +
      '")))'
    : synthetic
      ? '.with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic("' +
        owner +
        '","practice"))'
      : '.header("X-Owner","' +
        owner +
        '").header("Authorization","Bearer practice-' +
        owner +
        '")';
  const browser =
    exercise === "cors" || exercise === "preflight"
      ? '.header("Origin","https://desk.example")' +
        (method === "OPTIONS" ? '.header("Access-Control-Request-Method","GET")' : "")
      : "";

  return (
    `package api;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
@SpringBootTest @AutoConfigureMockMvc
public class Checks {
 @Autowired MockMvc mvc;
 @Test void publicExample() throws Exception {
  mvc.perform(` +
    method.toLowerCase() +
    "(" +
    JSON.stringify(path) +
    ")" +
    (owner ? auth : "") +
    browser +
    (match ? '.header("If-Match","' + match + '")' : "") +
    '.contentType("application/json").content(' +
    JSON.stringify(body) +
    "))\n   .andExpect(status().is(" +
    status +
    "));" +
    `
 }
}
`
  );
}
