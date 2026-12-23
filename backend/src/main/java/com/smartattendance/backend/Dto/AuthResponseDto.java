package com.smartattendance.backend.Dto;

import com.smartattendance.backend.Entity.UserRole;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponseDto {
    private String token;
    private String tokenType;
    private String username;
    private String email;
    private UserRole role;
    private Boolean activated;
    private String employeeId;
    private Integer id;

    public AuthResponseDto(String token, String tokenType, String username, String email, UserRole role) {
        this.token = token;
        this.tokenType = tokenType;
        this.username = username;
        this.email = email;
        this.role = role;
        this.activated = true;
    }

    public AuthResponseDto(String token, String tokenType, String username, String email, UserRole role,
                           Boolean activated, String employeeId) {
        this(token, tokenType, username, email, role, activated, employeeId, null);
    }

}
