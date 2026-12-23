package com.smartattendance.backend.Services;

import com.smartattendance.backend.Dto.ActivateAccountRequestDto;
import com.smartattendance.backend.Dto.AuthResponseDto;
import com.smartattendance.backend.Dto.LoginRequestDto;
import com.smartattendance.backend.Entity.User;
import com.smartattendance.backend.Entity.UserRole;
import com.smartattendance.backend.Exception.AccountNotActivatedException;
import com.smartattendance.backend.Exception.InvalidOperationException;
import com.smartattendance.backend.Repositery.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtService jwtService;

    private PasswordEncoder passwordEncoder;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        authService = new AuthService(userRepository, passwordEncoder, authenticationManager, jwtService);
    }

    private User buildUser(String username, String email, String employeeId, String rawPassword, UserRole role, boolean activated) {
        User user = new User();
        user.setId(1);
        user.setUsername(username);
        user.setEmail(email);
        user.setEmployeeId(employeeId);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setActivated(activated);
        return user;
    }

    private Authentication buildAuth(User user) {
        UserDetails details = new org.springframework.security.core.userdetails.User(
                user.getUsername(),
                user.getPassword(),
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
        );
        return new UsernamePasswordAuthenticationToken(details, null, details.getAuthorities());
    }

    @Test
    void login_existingActivatedUser_succeedsWithJwt() {
        User user = buildUser("admin", "admin@institution.edu", "EMP-001", "Admin@2026", UserRole.ADMIN, true);
        when(authenticationManager.authenticate(any())).thenReturn(buildAuth(user));
        when(userRepository.findByUsernameOrEmailOrEmployeeId("EMP-001", "EMP-001", "EMP-001"))
                .thenReturn(Optional.of(user));
        when(jwtService.generateToken(any(UserDetails.class))).thenReturn("jwt-token");

        AuthResponseDto response = authService.login(new LoginRequestDto("EMP-001", "Admin@2026", UserRole.ADMIN));

        assertEquals("jwt-token", response.getToken());
        assertEquals("Bearer", response.getTokenType());
        assertEquals(UserRole.ADMIN, response.getRole());
        assertTrue(response.getActivated());
        assertEquals("EMP-001", response.getEmployeeId());
    }

    @Test
    void login_roleMismatch_throwsInvalidOperationException() {
        User user = buildUser("student1", "student1@institution.edu", "STU-101", "Strong@123", UserRole.STUDENT, true);
        when(authenticationManager.authenticate(any())).thenReturn(buildAuth(user));
        when(userRepository.findByUsernameOrEmailOrEmployeeId("student1@institution.edu", "student1@institution.edu", "student1@institution.edu"))
                .thenReturn(Optional.of(user));

        assertThrows(
                InvalidOperationException.class,
                () -> authService.login(new LoginRequestDto("student1@institution.edu", "Strong@123", UserRole.ADMIN))
        );
        verify(jwtService, never()).generateToken(any());
    }

    @Test
    void login_unactivatedUser_throwsAccountNotActivatedException() {
        User user = buildUser("teacher1", "teacher1@institution.edu", "FAC-201", "Temp@123", UserRole.TEACHER, false);
        when(authenticationManager.authenticate(any())).thenReturn(buildAuth(user));
        when(userRepository.findByUsernameOrEmailOrEmployeeId("FAC-201", "FAC-201", "FAC-201"))
                .thenReturn(Optional.of(user));

        assertThrows(
                AccountNotActivatedException.class,
                () -> authService.login(new LoginRequestDto("FAC-201", "Temp@123", UserRole.TEACHER))
        );
        verify(jwtService, never()).generateToken(any());
    }

    @Test
    void activateAccount_validRequest_hashesPasswordMarksActivatedAndReturnsJwt() {
        User user = buildUser("teacher1", "teacher1@institution.edu", "FAC-201", "TempKey#1", UserRole.TEACHER, false);
        when(authenticationManager.authenticate(any())).thenReturn(buildAuth(user));
        when(userRepository.findByUsernameOrEmailOrEmployeeId("teacher1@institution.edu", "teacher1@institution.edu", "teacher1@institution.edu"))
                .thenReturn(Optional.of(user));
        when(jwtService.generateToken(any(UserDetails.class))).thenReturn("activated-jwt");

        ActivateAccountRequestDto req = new ActivateAccountRequestDto(
                "teacher1@institution.edu",
                "TempKey#1",
                "Permanent@2026",
                "Permanent@2026",
                UserRole.TEACHER,
                true
        );

        AuthResponseDto response = authService.activateAccount(req);

        assertEquals("activated-jwt", response.getToken());
        assertTrue(response.getActivated());

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertTrue(saved.isActivated());
        assertNotNull(saved.getPrivacyPolicyAcceptedAt());
        assertTrue(passwordEncoder.matches("Permanent@2026", saved.getPassword()));
        assertFalse(passwordEncoder.matches("TempKey#1", saved.getPassword()));
    }

    @Test
    void activateAccount_mismatchedConfirmPassword_rejectsBeforeAuth() {
        ActivateAccountRequestDto req = new ActivateAccountRequestDto(
                "teacher1@institution.edu",
                "TempKey#1",
                "Permanent@2026",
                "Different@2026",
                UserRole.TEACHER,
                true
        );

        assertThrows(InvalidOperationException.class, () -> authService.activateAccount(req));
        verifyNoInteractions(authenticationManager, userRepository, jwtService);
    }

    @Test
    void activateAccount_alreadyActivated_rejects() {
        User user = buildUser("student1", "student1@institution.edu", "STU-101", "Permanent@2026", UserRole.STUDENT, true);
        when(authenticationManager.authenticate(any())).thenReturn(buildAuth(user));
        when(userRepository.findByUsernameOrEmailOrEmployeeId("student1@institution.edu", "student1@institution.edu", "student1@institution.edu"))
                .thenReturn(Optional.of(user));

        ActivateAccountRequestDto req = new ActivateAccountRequestDto(
                "student1@institution.edu",
                "Permanent@2026",
                "NewPass@2026",
                "NewPass@2026",
                UserRole.STUDENT,
                true
        );

        assertThrows(InvalidOperationException.class, () -> authService.activateAccount(req));
        verify(userRepository, never()).save(any());
    }

    @Test
    void activateAccount_reusingTemporaryPassword_rejects() {
        User user = buildUser("student1", "student1@institution.edu", "STU-101", "Temp@2026", UserRole.STUDENT, false);
        when(authenticationManager.authenticate(any())).thenReturn(buildAuth(user));
        when(userRepository.findByUsernameOrEmailOrEmployeeId("STU-101", "STU-101", "STU-101"))
                .thenReturn(Optional.of(user));

        ActivateAccountRequestDto req = new ActivateAccountRequestDto(
                "STU-101",
                "Temp@2026",
                "Temp@2026",
                "Temp@2026",
                UserRole.STUDENT,
                true
        );

        assertThrows(InvalidOperationException.class, () -> authService.activateAccount(req));
        verify(userRepository, never()).save(any());
    }

    @Test
    void activateAccount_wrongTempPassword_throwsBadCredentials() {
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("Bad credentials"));

        ActivateAccountRequestDto req = new ActivateAccountRequestDto(
                "STU-101",
                "WrongKey!",
                "Permanent@2026",
                "Permanent@2026",
                UserRole.STUDENT,
                true
        );

        assertThrows(BadCredentialsException.class, () -> authService.activateAccount(req));
        verify(userRepository, never()).save(any());
    }
}
