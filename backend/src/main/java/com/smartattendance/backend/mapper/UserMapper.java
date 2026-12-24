package com.smartattendance.backend.mapper;

import com.smartattendance.backend.Dto.UserRequestDto;
import com.smartattendance.backend.Dto.UserResponseDto;
import com.smartattendance.backend.Entity.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public User toEntity(UserRequestDto dto) {
        if (dto == null) {
            return null;
        }

        User user = new User();
        user.setId(dto.getId());
        user.setUsername(dto.getUsername());
        user.setEmail(dto.getEmail());
        user.setEmployeeId(normalizeBlankToNull(dto.getEmployeeId()));
        user.setFullName(dto.getFullName());
        user.setPhoneNumber(dto.getPhoneNumber());
        user.setAge(dto.getAge());
        user.setBio(dto.getBio());
        user.setPassword(dto.getPassword());
        user.setRole(dto.getRole());
        user.setActivated(!Boolean.TRUE.equals(dto.getActivationRequired()));
        return user;
    }

    public UserResponseDto toDto(User user) {
        if (user == null) {
            return null;
        }

        UserResponseDto dto = new UserResponseDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setRole(user.getRole());
        dto.setEmployeeId(user.getEmployeeId());
        dto.setActivated(user.isActivated());
        dto.setFullName(user.getFullName());
        dto.setPhoneNumber(user.getPhoneNumber());
        dto.setAge(user.getAge());
        dto.setBio(user.getBio());
        return dto;
    }

    private String normalizeBlankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
