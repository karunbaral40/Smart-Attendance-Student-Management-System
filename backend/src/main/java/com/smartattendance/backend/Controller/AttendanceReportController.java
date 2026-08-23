package com.smartattendance.backend.Controller;

import com.smartattendance.backend.Dto.AttendanceResponseDto;
import com.smartattendance.backend.Dto.CourseAttendanceSummaryDto;
import com.smartattendance.backend.Dto.StudentAttendanceReportDto;
import com.smartattendance.backend.Services.AttendanceReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
public class AttendanceReportController {

    private final AttendanceReportService attendanceReportService;

    @GetMapping("/student/{studentId}/history")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'STUDENT')")
    public ResponseEntity<List<AttendanceResponseDto>> getStudentAttendanceHistory(@PathVariable Integer studentId) {
        return ResponseEntity.ok(attendanceReportService.getStudentAttendanceHistory(studentId));
    }

    @GetMapping("/student/{studentId}/percentage")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'STUDENT')")
    public ResponseEntity<StudentAttendanceReportDto> getStudentAttendancePercentage(@PathVariable Integer studentId) {
        return ResponseEntity.ok(attendanceReportService.getStudentAttendancePercentage(studentId));
    }

    @GetMapping("/course/{courseId}/summary")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<CourseAttendanceSummaryDto> getCourseAttendanceSummary(@PathVariable Integer courseId) {
        return ResponseEntity.ok(attendanceReportService.getCourseAttendanceSummary(courseId));
    }

    @GetMapping("/students/below-threshold")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<List<StudentAttendanceReportDto>> getStudentsBelowThreshold(@RequestParam(defaultValue = "75.0") Double threshold) {
        return ResponseEntity.ok(attendanceReportService.getStudentsBelowThreshold(threshold));
    }
}
