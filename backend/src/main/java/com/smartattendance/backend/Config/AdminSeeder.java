package com.smartattendance.backend.Config;
 
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
 
import com.smartattendance.backend.Entity.User;
import com.smartattendance.backend.Entity.UserRole;
import com.smartattendance.backend.Repositery.UserRepository;
 
@Configuration
public class AdminSeeder {
 
    @Bean
    CommandLineRunner seedAdmin(UserRepository users,
                                PasswordEncoder encoder,
                                @Value("${app.admin.password:admin123}") String password) {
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
            } else if (admin.getRole() != UserRole.ADMIN || admin.isActivated()) {
                return; // healthy admin, or not an admin account: leave it alone
            }
 
            // New admin, or one stuck as "not activated": set password and activate
            admin.setPassword(encoder.encode(password));
            admin.setActivated(true);
            users.save(admin);
        };
    }
}
 