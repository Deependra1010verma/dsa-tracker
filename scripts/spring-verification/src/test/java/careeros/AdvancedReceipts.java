package careeros;

import java.util.*;
import java.util.concurrent.*;
import java.security.Principal;
import java.time.Duration;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.cache.annotation.*;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.*;
import org.springframework.core.annotation.Order;
import org.springframework.http.*;
import org.springframework.scheduling.annotation.*;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.cors.*;

@TestConfiguration
@EnableMethodSecurity @EnableCaching @EnableAsync
@Import({Reviews.class,ReviewStore.class,ReviewApi.class,DeliveryWorker.class})
class AdvancedReceipts {
    @Bean SecretKey signingKey() throws Exception {
        var gen=KeyGenerator.getInstance("HmacSHA256");
        gen.init(256);
        return gen.generateKey();
    }
    @Bean Set<String> revoked(){return ConcurrentHashMap.newKeySet();}
    @Bean JwtDecoder decoder(SecretKey key,@org.springframework.beans.factory.annotation.Qualifier("revoked") Set<String> revoked){
        var decoder=NimbusJwtDecoder.withSecretKey(key).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer("urn:fixture"),
            token->token.getExpiresAt()!=null && token.getId()!=null && token.getSubject()!=null &&
                token.getAudience()!=null && token.getAudience().contains("receipts") && !revoked.contains(token.getId())
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"))));
        return decoder;
    }
    private static void denied(jakarta.servlet.http.HttpServletResponse response,int status) throws java.io.IOException {
        response.setStatus(status);
        if(status==401)response.setHeader("WWW-Authenticate","Bearer");
        response.setContentType("application/json");
        response.getWriter().write(status==401?"{\"code\":\"authentication_required\"}":"{\"code\":\"access_denied\"}");
    }
    @Bean @Order(1) SecurityFilterChain bearer(HttpSecurity http) throws Exception {
        return http.securityMatcher("/api/**","/actuator/**")
            .sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(c->c.disable()) // This chain only accepts explicit bearer credentials.
            .authorizeHttpRequests(a->a.requestMatchers("/actuator/**").hasAuthority("SCOPE_ops")
                .requestMatchers(HttpMethod.PUT,"/api/**").hasAuthority("SCOPE_write")
                .anyRequest().hasAuthority("SCOPE_read"))
            .oauth2ResourceServer(s->s.jwt(org.springframework.security.config.Customizer.withDefaults())
                .authenticationEntryPoint((r,w,x)->denied(w,401)).accessDeniedHandler((r,w,x)->denied(w,403)))
            .exceptionHandling(e->e.authenticationEntryPoint((r,w,x)->denied(w,401))
                .accessDeniedHandler((r,w,x)->denied(w,403))).build();
    }
    @Bean @Order(2) SecurityFilterChain browser(HttpSecurity http) throws Exception {
        var rules=new CorsConfiguration();
        rules.setAllowedOrigins(List.of("https://desk.example"));
        rules.setAllowedMethods(List.of("GET","POST"));
        rules.setAllowedHeaders(List.of("X-CSRF-TOKEN","Content-Type"));
        rules.setAllowCredentials(true);
        return http.securityMatcher("/desk/**").cors(c->c.configurationSource(r->rules))
            .formLogin(f->f.loginProcessingUrl("/desk/login").permitAll())
            .authorizeHttpRequests(a->a.anyRequest().hasRole("BUYER")).build();
    }
    @Bean CaffeineCacheManager reviewCache(){
        var manager=new CaffeineCacheManager("reviews");
        manager.setCaffeine(Caffeine.newBuilder().maximumSize(64).expireAfterWrite(Duration.ofMinutes(1)));
        return manager;
    }
    @Bean ThreadPoolTaskExecutor dispatchExecutor(){
        var pool=new ThreadPoolTaskExecutor();
        pool.setCorePoolSize(1);pool.setMaxPoolSize(1);pool.setQueueCapacity(1);
        pool.setThreadNamePrefix("dispatch-");
        pool.setTaskDecorator(task->{
            var id=org.slf4j.MDC.get("requestId");
            return ()->{try{if(id!=null)org.slf4j.MDC.put("requestId",id); task.run();}
                finally{org.slf4j.MDC.remove("requestId");}};
        });
        return pool;
    }
}

record Review(int revision,String text){}
record Changed(ReceiptKey key){}
class ReviewStore {
    private final ReceiptRepository repository;
    private final ApplicationEventPublisher events;
    ReviewStore(ReceiptRepository repository,ApplicationEventPublisher events){
        this.repository=repository;this.events=events;
    }
    @Cacheable(value="reviews",sync=true)
    @Transactional(readOnly=true)
    public Review read(ReceiptKey key){
        var row=repository.findById(key).orElseThrow(()->new ReceiptFailure(404,"receipt_missing"));
        return new Review(row.revision,row.review);
    }
    @Transactional
    public void update(ReceiptKey key,int expected,String text){
        var row=repository.findById(key).orElseThrow(()->new ReceiptFailure(404,"receipt_missing"));
        if(row.revision!=expected) throw new ReceiptFailure(412,"stale_revision");
        row.review=text;
        events.publishEvent(new Changed(key));
    }
    @TransactionalEventListener
    @CacheEvict(value="reviews",key="#p0.key()")
    public void evict(Changed event){}
}
class Reviews {
    private final ReviewStore store;
    Reviews(ReviewStore store){this.store=store;}
    // Single-instance fixture. Serialize local fills and edits across the commit boundary.
    @PreAuthorize("#p0.tenant() == authentication.name")
    public synchronized Review read(ReceiptKey key){return store.read(key);}
    @PreAuthorize("#p0.tenant() == authentication.name and hasAuthority('SCOPE_write')")
    public synchronized void edit(ReceiptKey key,int revision,String text){store.update(key,revision,text);}
}

@RestController
class ReviewApi {
    private final Reviews reviews;
    private final ReceiptService receipts;
    ReviewApi(Reviews reviews,ReceiptService receipts){this.reviews=reviews;this.receipts=receipts;}
    @GetMapping("/api/reviews/{tenant}/{ref}")
    ResponseEntity<Review> get(@PathVariable String tenant,@PathVariable String ref){
        var review=reviews.read(new ReceiptKey(tenant,ref));
        return ResponseEntity.ok().eTag("\""+review.revision()+"\"").body(review);
    }
    @PutMapping("/api/reviews/{tenant}/{ref}")
    ResponseEntity<Void> update(@PathVariable String tenant,@PathVariable String ref,
            @RequestHeader(value="If-Match",required=false) String tag,@RequestBody String text){
        if(tag==null || !tag.matches("\"[0-9]{1,9}\"") || text.length()>80) return ResponseEntity.badRequest().build();
        reviews.edit(new ReceiptKey(tenant,ref),Integer.parseInt(tag.substring(1,tag.length()-1)),text);
        return ResponseEntity.noContent().build();
    }
    @PostMapping("/desk/receipts")
    ReceiptView create(Principal principal,@jakarta.validation.Valid @RequestBody NewReceipt input){
        return receipts.create(principal.getName(),input).receipt();
    }
    @ExceptionHandler(ReceiptFailure.class)
    ResponseEntity<OrderErrors.ErrorBody> failed(ReceiptFailure e){
        return ResponseEntity.status(e.status).body(new OrderErrors.ErrorBody(e.getMessage()));
    }
}

class DeliveryWorker {
    @Async("dispatchExecutor")
    public CompletableFuture<String> process(CountDownLatch started, CountDownLatch release){
        started.countDown();
        try{if(!release.await(5,TimeUnit.SECONDS)) throw new IllegalStateException("worker deadline");}
        catch(InterruptedException e){Thread.currentThread().interrupt();throw new CancellationException();}
        return CompletableFuture.completedFuture(org.slf4j.MDC.get("requestId")+":"+TransactionSynchronizationManager.isActualTransactionActive());
    }
}
