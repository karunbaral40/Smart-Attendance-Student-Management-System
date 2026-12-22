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
            if (users.existsByUsername("admin") || users.existsByEmail("admin@example.com")) {
                return;
            }
            User admin = new User();
            admin.setUsername("admin");
            admin.setEmail("admin@example.com");
            admin.setPassword(encoder.encode(password));
            admin.setRole(UserRole.ADMIN);
            users.save(admin);
        };
    }
}
