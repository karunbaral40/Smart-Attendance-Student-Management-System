package com.smartattendance.backend.Controller;

import com.smartattendance.backend.Dto.AuthResponseDto;
import com.smartattendance.backend.Entity.UserRole;
import com.smartattendance.backend.Exception.AccountNotActivatedException;
import com.smartattendance.backend.Exception.GlobalExceptionHandler;
import com.smartattendance.backend.Services.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthService authService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        AuthController controller = new AuthController(authService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void login_validPayloadWithoutRole_returnsOkWithToken() throws Exception {
        when(authService.login(any()))
                .thenReturn(new AuthResponseDto("tok123", "Bearer", "admin", "admin@example.com", UserRole.ADMIN, true, null));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "usernameOrEmail": "admin",
                                  "password": "admin123"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("tok123"))
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.activated").value(true));
    }

    @Test
    void login_unactivatedAccount_returnsForbiddenWithCode() throws Exception {
        when(authService.login(any()))
                .thenThrow(new AccountNotActivatedException("Activation required"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "usernameOrEmail": "FAC-201",
                                  "password": "TempPassword1!",
                                  "role": "TEACHER"
                                }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_NOT_ACTIVATED"));
    }

    @Test
    void login_badCredentials_returnsUnauthorized() throws Exception {
        when(authService.login(any()))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "usernameOrEmail": "admin",
                                  "password": "wrong"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid institutional email, employee ID, or password"));
    }

    @Test
    void activate_weakPassword_returnsBadRequestValidationDetails() throws Exception {
        mockMvc.perform(post("/api/auth/activate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "FAC-201",
                                  "temporaryPassword": "TempPassword1!",
                                  "newPassword": "weakpassword",
                                  "confirmPassword": "weakpassword",
                                  "role": "TEACHER",
                                  "acceptedPolicy": true
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details.newPassword").exists());
    }

    @Test
    void activate_policyNotAccepted_returnsBadRequest() throws Exception {
        mockMvc.perform(post("/api/auth/activate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "FAC-201",
                                  "temporaryPassword": "TempPassword1!",
                                  "newPassword": "StrongPassword1!",
                                  "confirmPassword": "StrongPassword1!",
                                  "role": "TEACHER",
                                  "acceptedPolicy": false
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details.acceptedPolicy").exists());
    }

    @Test
    void activate_validPayload_returnsOkWithToken() throws Exception {
        when(authService.activateAccount(any()))
                .thenReturn(new AuthResponseDto("act-tok", "Bearer", "teacher1", "teacher1@institution.edu", UserRole.TEACHER, true, "FAC-201"));

        mockMvc.perform(post("/api/auth/activate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "FAC-201",
                                  "temporaryPassword": "TempPassword1!",
                                  "newPassword": "StrongPassword1!",
                                  "confirmPassword": "StrongPassword1!",
                                  "role": "TEACHER",
                                  "acceptedPolicy": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("act-tok"))
                .andExpect(jsonPath("$.employeeId").value("FAC-201"))
                .andExpect(jsonPath("$.activated").value(true));
    }
}
