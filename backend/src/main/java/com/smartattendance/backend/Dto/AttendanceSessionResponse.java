package com.smartattendance.backend.Dto;

import java.time.Instant;
import java.time.LocalDate;

public record AttendanceSessionResponse(Integer id, Integer courseId, String courseName,
                                        String section, String title, LocalDate sessionDate,
                                        String token, Instant expiresAt, boolean active) { }
