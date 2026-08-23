package com.smartattendance.backend.Services;

import com.smartattendance.backend.Dto.*;
import com.smartattendance.backend.Entity.*;
import com.smartattendance.backend.Exception.*;
import com.smartattendance.backend.Repositery.*;
import com.smartattendance.backend.mapper.AttendanceMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AttendanceReportService {

    private final AttendanceRepository attendanceRepository;
    private final StudentRepo studentRepository;
    private final CourseRepo courseRepo;
    private final EnrollmentRepo enrollmentRepository;
    private final UserRepository userRepository;
    private final AttendanceMapper attendanceMapper;

    public List<StudentAttendanceHistoryDto> getStudentAttendanceHistory(Integer studentId, LocalDate startDate, LocalDate endDate) {
        ensureStudentExists(studentId);
        ensureStudentAccess(studentId);

        List<Attendance> records = filterByDate(attendanceRepository.findByEnrollmentStudentId(studentId), startDate, endDate);
        return records.stream()
                .sorted(Comparator.comparing(Attendance::getAttendanceDate).reversed())
                .map(attendance -> new StudentAttendanceHistoryDto(
                        attendance.getAttendanceDate(),
                        attendance.getEnrollment().getCourse().getName(),
                        attendance.getStatus()))
                .toList();
    }

    public StudentAttendanceReportDto getStudentAttendancePercentage(Integer studentId, LocalDate startDate, LocalDate endDate) {
        Student student = ensureStudentExists(studentId);
        ensureStudentAccess(studentId);

        List<Attendance> records = filterByDate(attendanceRepository.findByEnrollmentStudentId(studentId), startDate, endDate);
        long total = records.size();
        long present = records.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
        long absent = records.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
        long late = records.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
        double percentage = total == 0 ? 0.0 : (present * 100.0) / total;

        return new StudentAttendanceReportDto(
                student.getId(),
                student.getName(),
                total,
                present,
                absent,
                late,
                percentage
        );
    }

    public CourseAttendanceSummaryDto getCourseAttendanceSummary(Integer courseId, LocalDate startDate, LocalDate endDate) {
        Course course = courseRepo.findById(courseId)
                .orElseThrow(() -> new CourseNotFoundException("Course not found with id: " + courseId));

        List<Attendance> records = filterByDate(attendanceRepository.findByEnrollmentCourseId(courseId), startDate, endDate);
        long total = records.size();
        long present = records.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
        long absent = records.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
        long late = records.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
        double percentage = total == 0 ? 0.0 : (present * 100.0) / total;

        return new CourseAttendanceSummaryDto(
                course.getId(),
                course.getName(),
                total,
                present,
                absent,
                late,
                percentage
        );
    }

    public List<CourseStudentAttendanceDto> getCourseStudentAttendance(Integer courseId, LocalDate startDate, LocalDate endDate) {
        Course course = courseRepo.findById(courseId)
                .orElseThrow(() -> new CourseNotFoundException("Course not found with id: " + courseId));

        List<Enrollment> enrollments = enrollmentRepository.findByCourseId(courseId);
        if (enrollments.isEmpty()) {
            return List.of();
        }

        List<Attendance> records = filterByDate(attendanceRepository.findByEnrollmentCourseId(courseId), startDate, endDate);
        Map<Integer, List<Attendance>> recordsByStudent = records.stream()
                .collect(Collectors.groupingBy(a -> a.getEnrollment().getStudent().getId()));

        return enrollments.stream()
                .map(enrollment -> {
                    Student student = enrollment.getStudent();
                    List<Attendance> studentRecords = recordsByStudent.getOrDefault(student.getId(), List.of());
                    long total = studentRecords.size();
                    long present = studentRecords.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
                    long absent = studentRecords.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
                    long late = studentRecords.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
                    double percentage = total == 0 ? 0.0 : (present * 100.0) / total;
                    return new CourseStudentAttendanceDto(student.getId(), student.getName(), total, present, absent, late, percentage);
                })
                .sorted(Comparator.comparing(CourseStudentAttendanceDto::getStudentName))
                .toList();
    }

    public List<LowAttendanceStudentDto> getStudentsBelowThreshold(Double threshold, LocalDate startDate, LocalDate endDate) {
        validateThreshold(threshold);

        List<Student> students = studentRepository.findAll();
        return students.stream()
                .map(student -> getStudentAttendancePercentage(student.getId(), startDate, endDate))
                .filter(report -> report.getPercentage() < threshold)
                .map(report -> new LowAttendanceStudentDto(
                        report.getStudentId(),
                        report.getStudentName(),
                        report.getTotalClasses(),
                        report.getPresent(),
                        report.getPercentage()))
                .toList();
    }

    public List<AttendanceResponseDto> getStudentAttendanceHistory(Integer studentId) {
        return getStudentAttendanceHistory(studentId, null, null).stream()
                .map(history -> new AttendanceResponseDto(null, null, history.getAttendanceDate(), history.getStatus()))
                .toList();
    }

    public StudentAttendanceReportDto getStudentAttendancePercentage(Integer studentId) {
        return getStudentAttendancePercentage(studentId, null, null);
    }

    public CourseAttendanceSummaryDto getCourseAttendanceSummary(Integer courseId) {
        return getCourseAttendanceSummary(courseId, null, null);
    }

    public List<StudentAttendanceReportDto> getStudentsBelowThreshold(Double threshold) {
        return getStudentsBelowThreshold(threshold, null, null).stream()
                .map(student -> new StudentAttendanceReportDto(
                        student.getStudentId(),
                        student.getStudentName(),
                        student.getTotalClasses(),
                        student.getPresent(),
                        0,
                        0,
                        student.getAttendancePercentage()))
                .toList();
    }

    private Student ensureStudentExists(Integer studentId) {
        return studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException("Student not found with id: " + studentId));
    }

    private void ensureStudentAccess(Integer studentId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || "anonymousUser".equals(authentication.getPrincipal().toString())) {
            throw new AccessDeniedException("Authentication is required to view attendance reports");
        }

        String currentUsername = authentication.getName();
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseGet(() -> userRepository.findByEmail(currentUsername).orElse(null));

        if (currentUser == null) {
            throw new AccessDeniedException("User is not authorized to access attendance reports");
        }

        Student targetStudent = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException("Student not found with id: " + studentId));

        if (currentUser.getRole() == UserRole.STUDENT && !currentUser.getEmail().equalsIgnoreCase(targetStudent.getEmail())) {
            throw new AccessDeniedException("Students can only view their own attendance information");
        }
    }

    private List<Attendance> filterByDate(List<Attendance> records, LocalDate startDate, LocalDate endDate) {
        if (startDate == null && endDate == null) {
            return records;
        }
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new InvalidOperationException("Start date must be before or equal to end date");
        }

        LocalDate effectiveStart = startDate == null ? LocalDate.MIN : startDate;
        LocalDate effectiveEnd = endDate == null ? LocalDate.MAX : endDate;
        return records.stream()
                .filter(record -> !record.getAttendanceDate().isBefore(effectiveStart) && !record.getAttendanceDate().isAfter(effectiveEnd))
                .toList();
    }

    private void validateThreshold(Double threshold) {
        if (threshold == null || threshold < 0 || threshold > 100) {
            throw new InvalidOperationException("Threshold must be between 0 and 100");
        }
    }
}
