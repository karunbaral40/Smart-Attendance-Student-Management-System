package com.smartattendance.backend.Controller;

import com.smartattendance.backend.Dto.*;
import com.smartattendance.backend.Entity.*;
import com.smartattendance.backend.Exception.UserNotFoundException;
import com.smartattendance.backend.Repositery.*;
import com.smartattendance.backend.Services.AttendanceService;
import com.smartattendance.backend.mapper.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/teacher-portal/me")
@RequiredArgsConstructor
@PreAuthorize("hasRole('TEACHER')")
public class TeacherPortalController {
    private final UserRepository users;
    private final CourseRepo courses;
    private final EnrollmentRepo enrollments;
    private final AttendanceRepository attendance;
    private final AttendanceSessionRepository sessions;
    private final CourseMapper courseMapper;
    private final StudentMapper studentMapper;
    private final EnrollmentMapper enrollmentMapper;
    private final AttendanceMapper attendanceMapper;
    private final UserMapper userMapper;
    private final AttendanceService attendanceService;

    @GetMapping
    @Transactional(readOnly = true)
    public TeacherPortalResponse dashboard(Authentication authentication) {
        User teacher = currentTeacher(authentication);
        List<Course> assignedCourses = courses.findByTeacher_Id(teacher.getId());
        List<Enrollment> assignedEnrollments = assignedCourses.stream()
                .flatMap(course -> enrollments.findByCourseId(course.getId()).stream())
                .toList();
        Map<Integer, Student> assignedStudents = assignedEnrollments.stream()
                .map(Enrollment::getStudent)
                .collect(java.util.stream.Collectors.toMap(Student::getId, student -> student, (first, ignored) -> first));
        List<Attendance> assignedAttendance = assignedEnrollments.stream()
                .flatMap(enrollment -> attendance.findByEnrollment(enrollment).stream())
                .toList();
        List<AttendanceSessionResponse> activeSessions = sessions.findByCreatedByUsernameAndActiveTrue(teacher.getUsername()).stream()
                .filter(session -> !session.isExpired())
                .map(session -> new AttendanceSessionResponse(session.getId(), session.getCourse().getId(),
                        session.getCourse().getName(), session.getCourse().getSection(), session.getTitle(),
                        session.getSessionDate(), null, session.getExpiresAt(), true))
                .toList();
        return new TeacherPortalResponse(
                userMapper.toDto(teacher),
                assignedCourses.stream().map(courseMapper::toDto).toList(),
                assignedStudents.values().stream().map(studentMapper::toDto).toList(),
                assignedEnrollments.stream().map(enrollmentMapper::toDto).toList(),
                assignedAttendance.stream().map(attendanceMapper::toDto).toList(),
                activeSessions);
    }

    @PutMapping("/profile")
    @Transactional
    public UserResponseDto updateProfile(@Valid @RequestBody TeacherProfileUpdateRequest request, Authentication authentication) {
        User teacher = currentTeacher(authentication);
        teacher.setFullName(request.fullName().trim());
        teacher.setPhoneNumber(request.phoneNumber() == null ? null : request.phoneNumber().trim());
        teacher.setAge(request.age());
        teacher.setBio(request.bio() == null ? null : request.bio().trim());
        return userMapper.toDto(users.save(teacher));
    }

    @PostMapping("/attendance")
    @Transactional
    public AttendanceResponseDto createAttendance(@Valid @RequestBody AttendanceRequestDto request, Authentication authentication) {
        requireOwnedEnrollment(request.getEnrollmentId(), currentTeacher(authentication).getId());
        return attendanceService.createAttendance(request);
    }

    @PutMapping("/attendance/{id}")
    @Transactional
    public AttendanceResponseDto updateAttendance(@PathVariable Integer id, @Valid @RequestBody AttendanceRequestDto request, Authentication authentication) {
        Attendance record = attendance.findById(id).orElseThrow();
        if (!record.getEnrollment().getId().equals(request.getEnrollmentId()))
            throw new AccessDeniedException("Attendance enrollment cannot be changed");
        requireOwnedEnrollment(record.getEnrollment().getId(), currentTeacher(authentication).getId());
        return attendanceService.updateAttendance(id, request);
    }

    private User currentTeacher(Authentication authentication) {
        User teacher = users.findByUsername(authentication.getName())
                .orElseThrow(() -> new UserNotFoundException("Teacher account not found"));
        if (teacher.getRole() != UserRole.TEACHER) throw new AccessDeniedException("Teacher access required");
        return teacher;
    }

    private Enrollment requireOwnedEnrollment(Integer enrollmentId, Integer teacherId) {
        Enrollment enrollment = enrollments.findById(enrollmentId).orElseThrow();
        if (enrollment.getCourse().getTeacher() == null || !enrollment.getCourse().getTeacher().getId().equals(teacherId))
            throw new AccessDeniedException("This class is not assigned to you");
        return enrollment;
    }
}
