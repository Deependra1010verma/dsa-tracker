package careeros;

import static org.junit.jupiter.api.Assertions.*;
import java.util.*;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.springframework.boot.test.context.*;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;

@SpringBootTest(classes={OrderFixture.class,ReceiptApi.class,ReceiptService.class,
        ReceiptApiTest.Local.class,AdvancedReceipts.class,ReceiptBrowserTest.Browser.class},
    webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,properties={
    "server.address=127.0.0.1","spring.jpa.open-in-view=false","spring.jpa.hibernate.ddl-auto=validate",
    "spring.jpa.properties.hibernate.cache.use_second_level_cache=false"})
class ReceiptBrowserTest {
    // Same-origin session adapter for this disposable test only. The original controllers,
    // version checks, role checks, migrations and stores remain in charge.
    @TestConfiguration @RestController
    static class Browser {
        @Bean @Order(0) SecurityFilterChain local(HttpSecurity http) throws Exception {
            var local = new org.springframework.security.provisioning.InMemoryUserDetailsManager(
                org.springframework.security.core.userdetails.User.withUsername("buyer")
                    .password("{noop}demo-fixture").authorities("ROLE_BUYER","SCOPE_write").build(),
                org.springframework.security.core.userdetails.User.withUsername("other")
                    .password("{noop}demo-fixture").roles("BUYER").build());
            return http.authenticationManager(new org.springframework.security.authentication.ProviderManager(
                new org.springframework.security.authentication.dao.DaoAuthenticationProvider(local)))
                .securityMatcher("/","/index.html","/app.js","/app.css","/session","/login","/logout","/receipts/**","/api/reviews/**")
                .authorizeHttpRequests(a->a.requestMatchers("/","/index.html","/app.js","/app.css","/session","/login").permitAll()
                    .anyRequest().hasRole("BUYER"))
                .formLogin(f->f.successHandler((req,res,a)->res.setStatus(204))
                    .failureHandler((req,res,e)->res.setStatus(401)))
                .logout(l->l.logoutSuccessHandler((req,res,a)->res.setStatus(204)))
                .exceptionHandling(e->e.authenticationEntryPoint((req,res,x)->res.setStatus(401)))
                .build();
        }
        @GetMapping("/session") Map<String,String> session(CsrfToken token,Principal principal){
            return Map.of("csrf",token.getToken(),"owner",principal==null?"":principal.getName());
        }
    }
    @LocalServerPort int port;
    @Test @Timeout(750) void check() throws Exception {
        var output=java.nio.file.Files.createTempFile("receipt-browser",".log");
        var child=new ProcessBuilder("node",System.getProperty("client.test"),"http://127.0.0.1:"+port).redirectErrorStream(true).redirectOutput(output.toFile()).start();
        try{
            assertTrue(child.waitFor(100,TimeUnit.SECONDS));
            var report=java.nio.file.Files.readString(output);
            assertEquals(0,child.exitValue(),report);
            System.out.println(report);
            int seconds=Integer.parseInt(System.getenv().getOrDefault("RECEIPT_LAB_SECONDS","0"));
            if(seconds>0 && seconds<=600){
                System.out.printf("Practice at http://127.0.0.1:%d for %d seconds%n",port,seconds);
                TimeUnit.SECONDS.sleep(seconds);
            }
        }finally{if(child.isAlive())child.destroyForcibly();java.nio.file.Files.deleteIfExists(output);}
    }
}
