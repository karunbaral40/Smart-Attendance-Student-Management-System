package com.smartattendance.backend.Config;
 
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
 
import com.smartattendance.backend.Entity.User;
import com.smartattendance.backend.Entity.UserRole;
import com.smartattendance.backend.Repositery.UserRepository;
 
@Configuration
@Profile({"local", "prod"})
public class AdminSeeder {
 
    @Bean
    CommandLineRunner seedAdmin(UserRepository users,
                                PasswordEncoder encoder,
                                @Value("${app.admin.password:Admin123}") String password) {
        return args -> {
            User admin = users.findByUsername("admin").orElse(null);
 
            if (admin == null) {
                if (users.existsByEmail("admin@example.com")) {
                    return;
                }
                admin = new User();
                admin.setUsername("admin");
                admin.setEmail("admin@example.com");
                admin.setRole(UserRole.ADMIN);
            } else if (admin.getRole() != UserRole.ADMIN) {
                return; // Do not convert an existing non-admin account.
            }
 
            // Keep the local development account usable when its database row predates
            // the current configured password. Production does not load this seeder.
            admin.setPassword(encoder.encode(password));
            admin.setActivated(true);
            users.save(admin);
        };
    }
}
 
