package careeros;

import static org.junit.jupiter.api.Assertions.*;
import jakarta.validation.constraints.Min;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.availability.*;
import org.springframework.boot.context.properties.*;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.*;
import org.springframework.data.mapping.PropertyReferenceException;
import org.springframework.data.repository.query.parser.PartTree;
import org.springframework.mock.web.*;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.cors.CorsConfiguration;

// Explicit sources, no component scan, no external storage.
class TheorySpringTest {
    record Exporter(String name) {}
    @Configuration(proxyBeanMethods=false)
    static class Defaults {
        @Bean @ConditionalOnMissingBean(Exporter.class)
        Exporter fallback(){ return new Exporter("fallback"); }
    }
    @Test void backoff(){
        var runner = new ApplicationContextRunner().withConfiguration(AutoConfigurations.of(Defaults.class));
        runner.run(c -> assertEquals("fallback",c.getBean(Exporter.class).name()));
        runner.withBean("csv",Exporter.class,()->new Exporter("csv"))
            .run(c -> assertEquals("csv",c.getBean(Exporter.class).name()));
    }

    record Checkout(@Qualifier("card") Exporter gateway) {}
    @Test void qualifierNarrowsCandidates(){
        new ApplicationContextRunner()
          .withBean("bank",Exporter.class,()->new Exporter("bank"))
          .withBean("card",Exporter.class,()->new Exporter("card"))
          .withBean(Checkout.class)
          .run(c -> assertEquals("card",c.getBean(Checkout.class).gateway().name()));
    }

    @ConfigurationProperties("pool") @Validated
    record Pool(@Min(1) int limit) {}
    @Configuration(proxyBeanMethods=false) @EnableConfigurationProperties(Pool.class)
    static class Limits {
        @Bean ReadinessProbe observations(){return new ReadinessProbe();}
        @Bean ApplicationRunner warm(ApplicationAvailability state,ReadinessProbe probe){
            return args -> probe.duringRun=state.getReadinessState();
        }
    }
    static class ReadinessProbe { ReadinessState duringRun; }
    @Test void cliWinsAndReadinessFollowsRunner(){
        var app = new SpringApplication(Limits.class,org.springframework.boot.autoconfigure.availability.ApplicationAvailabilityAutoConfiguration.class);
        app.setWebApplicationType(WebApplicationType.NONE);
        app.setRegisterShutdownHook(false);
        app.setDefaultProperties(Map.of("pool.limit","8"));
        try(var ctx=app.run("--pool.limit=2")){
            assertEquals(2,ctx.getBean(Pool.class).limit());
            assertEquals(ReadinessState.REFUSING_TRAFFIC,ctx.getBean(ReadinessProbe.class).duringRun);
            assertEquals(ReadinessState.ACCEPTING_TRAFFIC,ctx.getBean(ApplicationAvailability.class).getReadinessState());
        }
    }
    @Test void invalidLimit(){
        for(String input : List.of("0","blue")){
            new ApplicationContextRunner().withUserConfiguration(Limits.class)
                .withConfiguration(AutoConfigurations.of(org.springframework.boot.autoconfigure.availability.ApplicationAvailabilityAutoConfiguration.class))
                .withPropertyValues("pool.limit="+input).run(c -> {
                    Throwable cause = c.getStartupFailure();
                    assertNotNull(cause);
                    while(cause.getCause()!=null) cause=cause.getCause();
                    if(input.equals("0")) assertInstanceOf(org.springframework.boot.context.properties.bind.validation.BindValidationException.class,cause);
                    else assertInstanceOf(NumberFormatException.class,cause);
                });
        }
    }
    record Shipment(String region){}
    @Test void finderProperty(){
        assertEquals("region",new PartTree("findByRegion",Shipment.class).getParts().iterator().next().getProperty().toDotPath());
        assertThrows(PropertyReferenceException.class,()->new PartTree("findByRegoin",Shipment.class));
    }
    @Test void credentialedOrigins(){
        var policy=new CorsConfiguration();
        policy.setAllowCredentials(true);
        policy.setAllowedOrigins(List.of("*"));
        assertThrows(IllegalArgumentException.class,policy::validateAllowCredentials);
        policy.setAllowedOrigins(List.of("https://desk.example"));
        assertEquals("https://desk.example",policy.checkOrigin("https://desk.example"));
        assertNull(policy.checkOrigin("https://other.example"));
    }
    @Test void tokenGate() throws Exception {
        var repository=new HttpSessionCsrfTokenRepository();
        var filter=new CsrfFilter(repository);
        filter.setRequestHandler(new CsrfTokenRequestAttributeHandler());
        for(String method : List.of("GET","POST")) for(boolean supply : List.of(false,true)){
            var request=new MockHttpServletRequest(method,"/test");
            var response=new MockHttpServletResponse();
            var token=repository.generateToken(request);
            repository.saveToken(token,request,response);
            if(supply)request.addHeader(token.getHeaderName(),token.getToken());
            var passed=new AtomicBoolean();
            filter.doFilter(request,response,(req,res)->passed.set(true));
            assertEquals(supply || method.equals("GET"),passed.get());
            assertEquals(passed.get()?200:403,response.getStatus());
        }
    }
    @Test void lateFillAndExceptionalCompletion(){
        var cache=new org.springframework.cache.concurrent.ConcurrentMapCache("prices");
        cache.evict("P");
        cache.put("P",10);
        assertEquals(10,cache.get("P",Integer.class));
        try(var pool=Executors.newSingleThreadExecutor()){
            var result=CompletableFuture.runAsync(()->{throw new IllegalStateException();},pool);
            assertInstanceOf(IllegalStateException.class,assertThrows(CompletionException.class,result::join).getCause());
            pool.shutdown();
            assertThrows(RejectedExecutionException.class,()->pool.submit(()->{}));
        }
    }
}
