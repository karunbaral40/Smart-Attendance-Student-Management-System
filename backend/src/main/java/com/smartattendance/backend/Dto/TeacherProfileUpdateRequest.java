package com.smartattendance.backend.Dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TeacherProfileUpdateRequest(
        @NotBlank @Size(max = 100) String fullName,
        @Size(max = 20) String phoneNumber,
        Integer age,
        @Size(max = 2000) String bio) {
}
