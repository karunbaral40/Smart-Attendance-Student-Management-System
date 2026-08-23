package com.smartattendance.backend.Dto;

import com.smartattendance.backend.Entity.UserRole;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserRequestDto {
    private Integer id;
    private String username;
    private String email;
    private String password;
    private UserRole role;
}
