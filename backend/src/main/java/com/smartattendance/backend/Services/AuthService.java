package com.smartattendance.backend.Services;

import com.smartattendance.backend.Dto.ActivateAccountRequestDto;
import com.smartattendance.backend.Dto.AuthResponseDto;
import com.smartattendance.backend.Dto.LoginRequestDto;
import com.smartattendance.backend.Dto.RegisterRequestDto;
import com.smartattendance.backend.Dto.UserResponseDto;
import com.smartattendance.backend.Entity.User;
import com.smartattendance.backend.Entity.UserRole;
import com.smartattendance.backend.Exception.AccountNotActivatedException;
import com.smartattendance.backend.Exception.DuplicateResourceException;
import com.smartattendance.backend.Exception.InvalidOperationException;
import com.smartattendance.backend.Exception.UserNotFoundException;
import com.smartattendance.backend.Repositery.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public UserResponseDto register(RegisterRequestDto request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new DuplicateResourceException("Username already exists: " + request.getUsername());
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email already exists: " + request.getEmail());
        }

        // Restrict public registration of ADMIN accounts - only ADMIN can create other admins via internal API
        if (request.getRole() == UserRole.ADMIN) {
            throw new InvalidOperationException("Public registration cannot create Administrator accounts. Contact the system administrator.");
        }

        User user = new User();
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        user.setActivated(false); // New users must complete first-time activation

        User savedUser = userRepository.save(user);
        return new UserResponseDto(
                savedUser.getId(),
                savedUser.getUsername(),
                savedUser.getEmail(),
                savedUser.getRole(),
                savedUser.getEmployeeId(),
                savedUser.isActivated()
        );
    }

    public AuthResponseDto login(LoginRequestDto request) {
        String identifier = request.getUsernameOrEmail().trim();

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(identifier, request.getPassword())
        );

        UserDetails userDetails = (UserDetails) authentication.getPrincipal();
        User user = userRepository.findByUsernameOrEmailOrEmployeeId(identifier, identifier, identifier)
                .orElseThrow(() -> new UserNotFoundException("User not found after authentication"));

        // Role check occurs only after password verification to prevent role enumeration.
        if (request.getRole() != null && user.getRole() != request.getRole()) {
            throw new InvalidOperationException(
                    "This account does not belong to the selected " + formatRole(request.getRole())
                            + " role. Please select the correct role tab."
            );
        }

        if (!user.isActivated()) {
            throw new AccountNotActivatedException(
                    "Your account requires first-time activation. Please set your permanent password to continue."
            );
        }

        String token = jwtService.generateToken(userDetails);
        return buildAuthResponse(token, user);
    }

    @Transactional
    public AuthResponseDto activateAccount(ActivateAccountRequestDto request) {
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new InvalidOperationException("New password and confirm password do not match");
        }

        String identifier = request.getIdentifier().trim();

        // Authenticate against the BCrypt-hashed temporary password before checking account state or role.
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(identifier, request.getTemporaryPassword())
        );

        UserDetails userDetails = (UserDetails) authentication.getPrincipal();
        User user = userRepository.findByUsernameOrEmailOrEmployeeId(identifier, identifier, identifier)
                .orElseThrow(() -> new UserNotFoundException("User not found after authentication"));

        if (user.getRole() != request.getRole()) {
            throw new InvalidOperationException(
                    "This account does not belong to the selected " + formatRole(request.getRole())
                            + " role. Please select the correct role tab."
            );
        }

        if (user.isActivated()) {
            throw new InvalidOperationException(
                    "This account has already been activated. Please sign in with your permanent password."
            );
        }

        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
            throw new InvalidOperationException(
                    "Your new permanent password must be different from your temporary password."
            );
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setActivated(true);
        user.setPrivacyPolicyAcceptedAt(Instant.now());
        userRepository.save(user);

        String token = jwtService.generateToken(userDetails);
        return buildAuthResponse(token, user);
    }

    private AuthResponseDto buildAuthResponse(String token, User user) {
        return new AuthResponseDto(
                token,
                "Bearer",
                user.getUsername(),
                user.getEmail(),
                user.getRole(),
                user.isActivated(),
                user.getEmployeeId(),
                user.getId()
        );
    }

    private String formatRole(Enum<?> role) {
        String name = role.name().toLowerCase();
        return Character.toUpperCase(name.charAt(0)) + name.substring(1);
    }
}
