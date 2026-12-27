package com.smartattendance.backend.Controller;

import com.smartattendance.backend.Dto.*;
import com.smartattendance.backend.Entity.*;
import com.smartattendance.backend.Exception.UserNotFoundException;
import com.smartattendance.backend.Repositery.*;
import com.smartattendance.backend.Services.AttendanceService;
import com.smartattendance.backend.Services.SemesterEnrollmentService;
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
import java.util.Set;
import java.util.HashSet;

@RestController
@RequestMapping("/api/teacher-portal/me")
@RequiredArgsConstructor
@PreAuthorize("hasRole('TEACHER')")
public class TeacherPortalController {
    private static final Map<String, List<String>> TU_BCA_2074 = Map.ofEntries(
            Map.entry("1st Semester", List.of("Computer Fundamentals & Applications", "Society and Technology", "English I", "Mathematics I", "Digital Logic")),
            Map.entry("2nd Semester", List.of("C Programming", "Financial Accounting", "English II", "Mathematics II", "Microprocessor and Computer Architecture")),
            Map.entry("3rd Semester", List.of("Data Structures and Algorithms", "Probability and Statistics", "System Analysis and Design", "OOP in Java", "Web Technology")),
            Map.entry("4th Semester", List.of("Operating System", "Numerical Methods", "Software Engineering", "Scripting Language", "Database Management System", "Project I")),
            Map.entry("5th Semester", List.of("MIS and E-Business", "DotNet Technology", "Computer Networking", "Introduction to Management", "Computer Graphics and Animation")),
            Map.entry("6th Semester", List.of("Mobile Programming", "Distributed System", "Applied Economics", "Advanced Java Programming", "Network Programming", "Project II")),
            Map.entry("7th Semester", List.of("Cyber Law and Professional Ethics", "Cloud Computing", "Internship", "Elective I (Image Processing / Database Admin / etc.)", "Elective II (Network Admin / E-Governance / etc.)")),
            Map.entry("8th Semester", List.of("Operations Research", "Project III", "Elective III (GIS / Multimedia / etc.)", "Elective IV (IT in Banking / etc.)"))
    );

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
    private final SemesterEnrollmentService semesterEnrollment;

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

    @PutMapping("/assignments")
    @Transactional
    public List<CourseResponseDto> saveInitialAssignments(
            @Valid @RequestBody TeacherAssignmentsRequest request,
            Authentication authentication) {
        User teacher = currentTeacher(authentication);
        Set<String> uniqueSelections = new HashSet<>();
        List<Course> savedCourses = new java.util.ArrayList<>();

        for (TeacherAssignmentsRequest.Selection selection : request.courses()) {
            String semester = selection.semester().trim();
            String courseName = selection.courseName().trim();
            if (!TU_BCA_2074.getOrDefault(semester, List.of()).contains(courseName))
                throw new org.springframework.security.access.AccessDeniedException("Course selection is not in the TU BCA 2074 curriculum");
            if (!uniqueSelections.add(semester + "|" + courseName)) continue;

            Course course = courses.findAll().stream()
                    .filter(item -> item.getName().equalsIgnoreCase(courseName)
                            && semesterLabel(item.getSemester()).equals(semester))
                    .findFirst().orElse(null);
            if (course != null && course.getTeacher() != null && !course.getTeacher().getId().equals(teacher.getId()))
                throw new AccessDeniedException("This course is already assigned to another teacher");

            if (course == null) {
                int semesterNumber = Integer.parseInt(semester.replaceAll("[^0-9]", ""));
                String code;
                int index = 1;
                do { code = "BCA-S" + semesterNumber + "-" + String.format("%02d", index++); }
                while (courses.existsByCode(code));
                course = new Course();
                course.setCode(code);
                course.setName(courseName);
                course.setDescription("TU BCA 2074 curriculum course");
                course.setDuration(15);
                course.setSemester(semester);
            }
            course.setTeacher(teacher);
            Course savedCourse = courses.save(course);
            semesterEnrollment.enrollCourse(savedCourse);
            savedCourses.add(savedCourse);
        }
        return savedCourses.stream().map(courseMapper::toDto).toList();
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

    private String semesterLabel(String value) {
        if (value == null || value.isBlank()) return "";
        if (value.contains("Semester")) return value;
        int number;
        try { number = Integer.parseInt(value.replaceAll("[^0-9]", "")); }
        catch (NumberFormatException exception) { return value; }
        return number + (number == 1 ? "st" : number == 2 ? "nd" : number == 3 ? "rd" : "th") + " Semester";
    }
}