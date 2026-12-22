package com.smartattendance.backend.Controller;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.smartattendance.backend.Dto.StudentAttendanceHistoryDto;
import com.smartattendance.backend.Dto.StudentAttendanceReportDto;
import com.smartattendance.backend.Entity.Student;
import com.smartattendance.backend.Entity.User;
import com.smartattendance.backend.Exception.StudentNotFoundException;
import com.smartattendance.backend.Repositery.StudentRepo;
import com.smartattendance.backend.Repositery.UserRepository;
import com.smartattendance.backend.Services.AttendanceReportService;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
public class MyAttendanceController {

    private final UserRepository users;
    private final StudentRepo students;
    private final AttendanceReportService reports;

    public record MyAttendance(StudentAttendanceReportDto summary,
                               List<StudentAttendanceHistoryDto> history) {
    }

    @GetMapping("/api/attendance/me")
    @PreAuthorize("hasRole('STUDENT')")
    public MyAttendance myAttendance(Authentication authentication) {
        User user = users.findByUsername(authentication.getName()).orElseThrow();
        Student student = students.findByEmailIgnoreCase(user.getEmail())
                .orElseThrow(() -> new StudentNotFoundException(
                        "No student record uses your email. Ask the admin to add one."));

        return new MyAttendance(
                reports.getStudentAttendancePercentage(student.getId(), null, null),
                reports.getStudentAttendanceHistory(student.getId(), null, null));
    }
}
