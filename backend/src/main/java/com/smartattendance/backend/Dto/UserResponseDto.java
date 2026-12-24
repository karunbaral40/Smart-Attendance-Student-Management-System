package com.smartattendance.backend.Dto;

import com.smartattendance.backend.Entity.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserResponseDto {
    private Integer id;

    @NotBlank(message = "Username is required")
    @Size(min = 3, max = 50, message = "Username must be between 3 and 50 characters")
    private String username;

    @NotBlank(message = "Email is required")
    @Email(message = "Email should be valid")
    @Size(max = 120, message = "Email must not exceed 120 characters")
    private String email;

    @NotNull(message = "User role is required")
    private UserRole role;

    private String employeeId;

    private Boolean activated;
    private String fullName;
    private String phoneNumber;
    private Integer age;
    private String bio;

    public UserResponseDto(Integer id, String username, String email, UserRole role) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.role = role;
        this.activated = true;
    }

    public UserResponseDto(Integer id, String username, String email, UserRole role, String employeeId, Boolean activated) {
        this(id, username, email, role, employeeId, activated, null, null, null, null);
    }
}
