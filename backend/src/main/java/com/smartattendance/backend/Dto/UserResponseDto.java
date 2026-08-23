package com.smartattendance.backend.Dto;

import com.smartattendance.backend.Entity.UserRole;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserResponseDto {
    private Integer id;
    private String username;
    private String email;
    private UserRole role;
}
