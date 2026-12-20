package careeros;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.*;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.jdbc.core.JdbcTemplate;

// Synthetic local lab. Only ReceiptApi.java and the receipt schema are staged here.
@SpringBootApplication
public class ReceiptDeliveryApp {
    public static void main(String[] args) {
        if (System.getenv("SPRING_DATASOURCE_URL") == null)
            throw new IllegalStateException("Missing SPRING_DATASOURCE_URL");
        SpringApplication.run(ReceiptDeliveryApp.class, args);
    }

    @Bean ReceiptService service(ReceiptRepository repo, JdbcTemplate jdbc) {
        return new ReceiptService(repo, jdbc);
    }

    @Bean SecurityFilterChain chain(HttpSecurity http) throws Exception {
        return http.sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(a -> a.requestMatchers("/actuator/health/**").permitAll()
                .anyRequest().authenticated())
            .httpBasic(Customizer.withDefaults()).build();
    }
}

// The fixture references this transport type from the wider order application.
class OrderErrors { record ErrorBody(String code) {} }
