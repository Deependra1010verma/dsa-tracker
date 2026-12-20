package careeros;

import jakarta.annotation.PostConstruct;
import jakarta.persistence.*;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.io.IOException;
import java.net.URI;
import java.util.Optional;
import java.util.concurrent.*;
import java.util.regex.Pattern;
import org.springframework.beans.factory.config.ConfigurableBeanFactory;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.context.annotation.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.transaction.annotation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

@SpringBootConfiguration
@EnableAutoConfiguration
@EntityScan(basePackageClasses = OrderFixture.class)
@EnableJpaRepositories(basePackageClasses = OrderFixture.class)
@Import({OrdersController.class, OrderService.class, OrderErrors.class, AuditService.class})
class OrderFixture {
    @Bean ClaimGate claimGate() { return new ClaimGate(); }
    @Bean LifecycleMarker marker() { return new LifecycleMarker(); }
    @Bean @Scope(ConfigurableBeanFactory.SCOPE_PROTOTYPE) Object probe() { return new Object(); }

    @Bean InMemoryUserDetailsManager users() {
        return new InMemoryUserDetailsManager(
            User.withUsername("buyer").password("{noop}demo-fixture").roles("BUYER").build(),
            User.withUsername("other").password("{noop}demo-fixture").roles("BUYER").build(),
            User.withUsername("viewer").password("{noop}demo-fixture").roles("VIEWER").build());
    }

    @Bean SecurityFilterChain api(HttpSecurity http) throws Exception {
        // Test-only, non-browser API clients with explicit Authorization and no session cookies.
        return http.csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(registry -> registry
                .requestMatchers(HttpMethod.POST, "/orders", "/receipts").hasRole("BUYER")
                .anyRequest().authenticated())
            .httpBasic(Customizer.withDefaults())
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint((request, response, failure) -> {
                    response.setHeader("WWW-Authenticate", "Basic realm=\"order-fixture\"");
                    jsonError(response, 401, "authentication_required");
                })
                .accessDeniedHandler((request, response, failure) -> jsonError(response, 403, "access_denied")))
            .build();
    }

    private static void jsonError(HttpServletResponse res, int status, String code) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json");
        res.getWriter().write("{\"code\":\"" + code + "\"}");
    }
}

class LifecycleMarker {
    boolean initialized;
    @PostConstruct void init() { initialized = true; }
}

@Entity @Table(name = "orders")
class Purchase {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;
    String owner;
    String sku;
    int quantity;

    protected Purchase() {}
    Purchase(String owner, CreateOrder request) {
        this.owner = owner; sku = request.sku(); quantity = request.quantity();
    }
}

interface OrdersRepository extends JpaRepository<Purchase, Long> {
    Optional<Purchase> findByIdAndOwner(long id, String owner);
}
record CreateOrder(@NotBlank @Size(max = 32) String sku, @Min(1) @Max(50) int quantity) {}
record OrderResponse(long id, String sku, int quantity) {
    static OrderResponse from(Purchase row) { return new OrderResponse(row.id, row.sku, row.quantity); }
}
class MissingOrder extends RuntimeException {}
class Conflict extends RuntimeException {
    final String code;
    Conflict(String code) { this.code = code; }
}

@RestController @RequestMapping("/orders")
class OrdersController {
    private static final Pattern KEY = Pattern.compile("[a-zA-Z0-9_-]{1,64}");
    private final OrderService service;
    OrdersController(OrderService service) { this.service = service; }

    @PostMapping
    ResponseEntity<OrderResponse> create(
        @Valid @RequestBody CreateOrder input,
        @RequestHeader(name = "Idempotency-Key", required = false) String key,
        java.security.Principal caller
    ) {
        if (key != null && !KEY.matcher(key).matches()) throw new IllegalArgumentException("invalid key");
        OrderResponse result = service.place(caller.getName(), input, key);
        return ResponseEntity.created(URI.create("/orders/" + result.id())).body(result);
    }

    @GetMapping("/{id}") OrderResponse get(@PathVariable("id") long id, java.security.Principal caller) {
        return service.find(caller.getName(), id);
    }
}

@RestControllerAdvice
class OrderErrors {
    record ErrorBody(String code) {}
    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ErrorBody> malformed() { return error(400, "malformed_json"); }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ErrorBody> invalid() { return error(400, "invalid_request"); }
    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<ErrorBody> badKey() { return error(400, "invalid_key"); }
    @ExceptionHandler(MissingOrder.class)
    ResponseEntity<ErrorBody> missing() { return error(404, "order_not_found"); }
    @ExceptionHandler(Conflict.class)
    ResponseEntity<ErrorBody> conflict(Conflict ex) { return error(409, ex.code); }
    private ResponseEntity<ErrorBody> error(int status, String code) {
        return ResponseEntity.status(status).body(new ErrorBody(code));
    }
}

class AuditService {
    private final JdbcTemplate jdbc;
    AuditService(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    @Transactional void required() { write(); }
    @Transactional(propagation = Propagation.REQUIRES_NEW) void requiresNew() { write(); }
    private void write() { jdbc.update("INSERT INTO audit_events VALUES ('attempt')"); }
}

class OrderService {
    private final JdbcTemplate jdbc;
    private final OrdersRepository orders;
    private final AuditService audit;
    private final ClaimGate gate;
    OrderService(JdbcTemplate jdbc, OrdersRepository orders, AuditService audit, ClaimGate gate) {
        this.jdbc = jdbc; this.orders = orders; this.audit = audit; this.gate = gate;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    OrderResponse place(String owner, CreateOrder request, String key) {
        if (key != null) {
            int reserved = jdbc.update("""
                INSERT INTO request_receipts(owner, request_key, sku, quantity)
                VALUES (?, ?, ?, ?) ON CONFLICT (owner, request_key) DO NOTHING
                """, owner, key, request.sku(), request.quantity());
            if (reserved == 0) {
                return jdbc.queryForObject("""
                    SELECT r.sku, r.quantity, o.id
                      FROM request_receipts r JOIN orders o ON r.order_id = o.id
                     WHERE r.owner = ? AND r.request_key = ?
                    """, (row, ignored) -> {
                        if (!request.sku().equals(row.getString("sku")) || request.quantity() != row.getInt("quantity"))
                            throw new Conflict("idempotency_mismatch");
                        return new OrderResponse(row.getLong("id"), row.getString("sku"), row.getInt("quantity"));
                    }, owner, key);
            }
            gate.afterReservation(key);
        }
        reserve(request);
        var row = orders.save(new Purchase(owner, request));
        if (key != null) jdbc.update("UPDATE request_receipts SET order_id=? WHERE owner=? AND request_key=?", row.id, owner, key);
        return OrderResponse.from(row);
    }

    private void reserve(CreateOrder request) {
        int writes = jdbc.update("UPDATE inventory SET available=available-? WHERE sku=? AND available>=?",
            request.quantity(), request.sku(), request.quantity());
        if (writes != 1) throw new Conflict("insufficient_stock");
    }
    @Transactional(readOnly = true)
    OrderResponse find(String owner, long id) {
        return orders.findByIdAndOwner(id, owner).map(OrderResponse::from).orElseThrow(MissingOrder::new);
    }

    private void reserveAndSave() {
        var input = new CreateOrder("PEN", 2);
        reserve(input);
        orders.save(new Purchase("buyer", input));
    }

    @Transactional void succeed() { reserveAndSave(); }
    @Transactional void unchecked() { reserveAndSave(); throw new IllegalStateException("fixture"); }
    @Transactional void checked() throws IOException { reserveAndSave(); throw new IOException("fixture"); }
    @Transactional(rollbackFor = IOException.class) void checkedRollback() throws IOException {
        reserveAndSave(); throw new IOException("fixture");
    }
    @Transactional void withAudit(boolean separate) {
        reserveAndSave();
        if (separate) audit.requiresNew(); else audit.required();
        throw new IllegalStateException("outer fails");
    }
    // Isolated demonstration of the boundary: JDBC autocommits if no container transaction is active.
    void internalCall() { this.reserveThenFail(); }
    @Transactional void reserveThenFail() {
        reserve(new CreateOrder("PEN", 2));
        throw new IllegalStateException("fail before order insert");
    }
}

class ClaimGate {
    volatile Hold active;
    record Hold(String key, CountDownLatch reserved, CountDownLatch release) {}
    void afterReservation(String key) {
        var hold = active;
        if (hold == null || !hold.key().equals(key)) return;
        hold.reserved().countDown();
        try {
            if (!hold.release().await(10, TimeUnit.SECONDS)) throw new IllegalStateException("fixture deadline");
        } catch (InterruptedException cause) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(cause);
        }
    }
}
