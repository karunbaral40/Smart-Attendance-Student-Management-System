package com.smartattendance.backend.Controller;

import com.smartattendance.backend.Entity.User;
import com.smartattendance.backend.Exception.InvalidOperationException;
import com.smartattendance.backend.Repositery.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/account")
@RequiredArgsConstructor
public class AccountController {
    private final UserRepository users;
    private final PasswordEncoder encoder;

    // The admin password comes from ADMIN_PASSWORD, so admins are not included
    @PutMapping("/password")
    @PreAuthorize("hasAnyRole('STUDENT', 'TEACHER')")
    public Map<String, String> changePassword(@RequestBody Map<String, String> body, Authentication auth) {
        String current = body.getOrDefault("currentPassword", "");
        String next = body.getOrDefault("newPassword", "");
        User user = users.findByUsername(auth.getName()).orElseThrow();
        if (!encoder.matches(current, user.getPassword()))
            throw new InvalidOperationException("Current password is wrong");
        if (next.length() < 8 || next.length() > 72)
            throw new InvalidOperationException("New password must be 8 to 72 characters");
        if (next.equals(current))
            throw new InvalidOperationException("New password must be different");
        user.setPassword(encoder.encode(next));
        users.save(user);
        return Map.of("message", "Password changed");
    }
}
