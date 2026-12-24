package com.smartattendance.backend.Dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record TeacherAssignmentsRequest(
        @NotEmpty @Valid List<Selection> courses) {
    public record Selection(
            @NotBlank @Size(max = 30) String semester,
            @NotBlank @Size(max = 100) String courseName) {
    }
}
