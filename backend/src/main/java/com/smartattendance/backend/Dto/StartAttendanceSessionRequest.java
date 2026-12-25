package com.smartattendance.backend.Dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record StartAttendanceSessionRequest(@NotNull Integer courseId, String title,
                                             @Min(1) @Max(120) Integer durationMinutes,
                                             Double latitude, Double longitude, Double accuracy) { }
