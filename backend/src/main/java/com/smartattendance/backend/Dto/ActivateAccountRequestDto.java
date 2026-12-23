package com.smartattendance.backend.Dto;

import com.smartattendance.backend.Entity.UserRole;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ActivateAccountRequestDto {

    @NotBlank(message = "Institutional email or employee ID is required")
    @Size(max = 120, message = "Identifier must not exceed 120 characters")
    private String identifier;

    @NotBlank(message = "Temporary password or activation key is required")
    private String temporaryPassword;

    @NotBlank(message = "New permanent password is required")
    @Size(min = 8, max = 100, message = "Password must be at least 8 characters long")
    @Pattern(
            regexp = "^(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$",
            message = "Password must contain at least 8 characters, 1 number, and 1 special character"
    )
    private String newPassword;

    @NotBlank(message = "Confirm password is required")
    private String confirmPassword;

    @NotNull(message = "User role is required")
    private UserRole role;

    @AssertTrue(message = "You must agree to the Institutional Acceptable Use & Privacy Policy")
    private boolean acceptedPolicy;
}
