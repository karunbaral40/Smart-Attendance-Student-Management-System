package com.smartattendance.backend.Controller;

import com.smartattendance.backend.Dto.ActivateAccountRequestDto;
import com.smartattendance.backend.Dto.AuthResponseDto;
import com.smartattendance.backend.Dto.LoginRequestDto;
import com.smartattendance.backend.Dto.RegisterRequestDto;
import com.smartattendance.backend.Dto.UserResponseDto;
import com.smartattendance.backend.Services.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<UserResponseDto> register(@Valid @RequestBody RegisterRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponseDto> login(@Valid @RequestBody LoginRequestDto request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/activate")
    public ResponseEntity<AuthResponseDto> activateAccount(@Valid @RequestBody ActivateAccountRequestDto request) {
        return ResponseEntity.ok(authService.activateAccount(request));
    }
}
