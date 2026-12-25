package com.smartattendance.backend.Controller;

import com.smartattendance.backend.Dto.AttendanceSessionResponse;
import com.smartattendance.backend.Dto.StartAttendanceSessionRequest;
import com.smartattendance.backend.Entity.*;
import com.smartattendance.backend.Exception.InvalidOperationException;
import com.smartattendance.backend.Repositery.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/attendance/sessions")
@RequiredArgsConstructor
public class QrAttendanceController {
    private final AttendanceSessionRepository sessions;
    private final CourseRepo courses;
    private final EnrollmentRepo enrollments;
    private final AttendanceRepository attendance;
    private final StudentRepo students;
    private final UserRepository users;
    private final SecureRandom random = new SecureRandom();

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    @Transactional
    public AttendanceSessionResponse start(@Valid @RequestBody StartAttendanceSessionRequest request, Authentication auth) {
        Course course = courses.findById(request.courseId()).orElseThrow(() -> new InvalidOperationException("Course not found"));
        User teacher = users.findByUsername(auth.getName()).orElseThrow();
        if (!isAdmin(auth) && (course.getTeacher() == null || !course.getTeacher().getId().equals(teacher.getId())))
            throw new org.springframework.security.access.AccessDeniedException("This course is not assigned to you");
        String raw = randomToken();
        int duration = request.durationMinutes() == null ? 10 : request.durationMinutes();
        AttendanceSession session = AttendanceSession.builder().course(course).createdBy(teacher)
                .title(request.title() == null || request.title().isBlank() ? "Class attendance" : request.title().trim())
                .sessionDate(LocalDate.now()).qrTokenHash(hash(raw)).expiresAt(Instant.now().plusSeconds(duration * 60L))
                .active(true).createdAt(Instant.now())
                .latitude(request.latitude()).longitude(request.longitude()).accuracy(request.accuracy()).build();
        sessions.save(session);
        return response(session, raw);
    }

    @PostMapping("/verify")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional
    public Map<String, Object> verify(@RequestBody Map<String, String> body, Authentication auth) {
        String token = body.getOrDefault("token", "").trim();
        AttendanceSession session = sessions.findByQrTokenHash(hash(token)).orElseThrow(() -> new InvalidOperationException("Invalid attendance QR code"));
        if (!session.isActive() || session.isExpired()) throw new InvalidOperationException("This attendance session has expired or ended");
        checkLocation(session, body);
        User studentUser = users.findByUsername(auth.getName()).orElseThrow();
        Student student = students.findByEmailIgnoreCase(studentUser.getEmail()).orElseThrow(() -> new InvalidOperationException("Student profile not found"));
        Enrollment enrollment = enrollments.findByStudentId(student.getId()).stream()
                .filter(item -> item.getCourse().getId().equals(session.getCourse().getId())).findFirst()
                .orElseThrow(() -> new org.springframework.security.access.AccessDeniedException("You are not enrolled in this course"));
        Attendance record = attendance.findByEnrollmentAndAttendanceDate(enrollment, session.getSessionDate()).orElse(null);
        if (record == null) {
            record = Attendance.builder().enrollment(enrollment).attendanceDate(session.getSessionDate()).build();
        } else if (record.getStatus() != AttendanceStatus.ABSENT) {
            throw new InvalidOperationException("Attendance has already been recorded for this class today");
        }
        // An Absent record can become Present if the teacher starts another session the same day
        record.setSession(session);
        record.setStatus(AttendanceStatus.PRESENT);
        attendance.save(record);
        return Map.of("success", true, "message", "Attendance marked present", "course", session.getCourse().getName(), "date", session.getSessionDate());
    }

    @PutMapping("/{id}/end")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    @Transactional
    public AttendanceSessionResponse end(@PathVariable Integer id, Authentication auth) {
        AttendanceSession session = sessions.findById(id).orElseThrow(() -> new InvalidOperationException("Session not found"));
        if (!isAdmin(auth) && !session.getCreatedBy().getUsername().equals(auth.getName())) throw new org.springframework.security.access.AccessDeniedException("Not your attendance session");
        if (session.isActive()) {
            markAbsentStudents(session);
            session.setActive(false);
        }
        return response(session, null);
    }

    @PostMapping("/{id}/refresh")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    @Transactional
    public AttendanceSessionResponse refresh(@PathVariable Integer id, Authentication auth) {
        AttendanceSession session = sessions.findById(id).orElseThrow(() -> new InvalidOperationException("Session not found"));
        if (!isAdmin(auth) && !session.getCreatedBy().getUsername().equals(auth.getName()))
            throw new org.springframework.security.access.AccessDeniedException("Not your attendance session");
        if (!session.isActive() || session.isExpired()) throw new InvalidOperationException("This attendance session has expired or ended");
        String raw = randomToken();
        session.setQrTokenHash(hash(raw));
        return response(session, raw);
    }

    @GetMapping("/{id}/summary")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public Map<String, Object> summary(@PathVariable Integer id, Authentication auth) {
        AttendanceSession session = sessions.findById(id).orElseThrow(() -> new InvalidOperationException("Session not found"));
        if (!isAdmin(auth) && !session.getCreatedBy().getUsername().equals(auth.getName()))
            throw new org.springframework.security.access.AccessDeniedException("Not your attendance session");
        List<Enrollment> roster = enrollments.findByCourseId(session.getCourse().getId());
        long present = roster.stream().filter(e -> attendance.existsByEnrollmentAndAttendanceDate(e, session.getSessionDate())).count();
        return Map.of("sessionId", id, "present", present, "roster", roster.size(), "active", session.isActive() && !session.isExpired());
    }

    private void checkLocation(AttendanceSession session, Map<String, String> body) {
        if (session.getLatitude() == null || session.getLongitude() == null) return;
        double lat, lng, acc;
        try {
            lat = Double.parseDouble(body.get("latitude"));
            lng = Double.parseDouble(body.get("longitude"));
            acc = Double.parseDouble(body.get("accuracy"));
        } catch (NullPointerException | NumberFormatException ex) {
            throw new InvalidOperationException("Allow location access to mark your attendance");
        }
        double dLat = Math.toRadians(lat - session.getLatitude());
        double dLng = Math.toRadians(lng - session.getLongitude());
        double a = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(Math.toRadians(lat))
                * Math.cos(Math.toRadians(session.getLatitude())) * Math.pow(Math.sin(dLng / 2), 2);
        double metres = 2 * 6371000 * Math.asin(Math.sqrt(a));
        // 100 m, plus some allowance for weak GPS indoors
        double teacherError = session.getAccuracy() == null ? 0 : Math.min(session.getAccuracy(), 100);
        double allowed = 100 + teacherError + Math.max(0, Math.min(acc, 100));
        if (!(metres <= allowed))
            throw new InvalidOperationException("You are too far from the classroom");
    }

    private void markAbsentStudents(AttendanceSession session) {
        for (Enrollment enrollment : enrollments.findByCourseId(session.getCourse().getId())) {
            if (attendance.existsByEnrollmentAndAttendanceDate(enrollment, session.getSessionDate())) continue;
            attendance.save(Attendance.builder().enrollment(enrollment).session(session)
                    .attendanceDate(session.getSessionDate()).status(AttendanceStatus.ABSENT).build());
        }
    }

    private AttendanceSessionResponse response(AttendanceSession s, String token) {
        return new AttendanceSessionResponse(s.getId(), s.getCourse().getId(), s.getCourse().getName(), s.getCourse().getSection(), s.getTitle(), s.getSessionDate(), token, s.getExpiresAt(), s.isActive());
    }
    private boolean isAdmin(Authentication auth) {
        return auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }
    private String randomToken() { byte[] value = new byte[32]; random.nextBytes(value); return HexFormat.of().formatHex(value); }
    private String hash(String value) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); }
        catch (Exception ex) { throw new IllegalStateException(ex); }
    }
}