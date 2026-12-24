package com.smartattendance.backend.Dto;

import java.util.List;

public record TeacherPortalResponse(
        UserResponseDto teacher,
        List<CourseResponseDto> courses,
        List<StudentResponseDto> students,
        List<EnrollmentResponseDto> enrollments,
        List<AttendanceResponseDto> attendance,
        List<AttendanceSessionResponse> activeSessions) {
}
