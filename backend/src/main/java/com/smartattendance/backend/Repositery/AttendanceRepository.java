package com.smartattendance.backend.Repositery;

import com.smartattendance.backend.Entity.Attendance;
import com.smartattendance.backend.Entity.AttendanceStatus;
import com.smartattendance.backend.Entity.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Integer> {
    boolean existsByEnrollmentAndAttendanceDate(Enrollment enrollment, LocalDate attendanceDate);

    List<Attendance> findByEnrollment(Enrollment enrollment);

    List<Attendance> findByEnrollmentStudentId(Integer studentId);

    List<Attendance> findByEnrollmentStudentIdOrderByAttendanceDateDesc(Integer studentId);

    List<Attendance> findByEnrollmentStudentIdAndAttendanceDateBetween(Integer studentId, LocalDate startDate, LocalDate endDate);

    List<Attendance> findByEnrollmentCourseId(Integer courseId);

    List<Attendance> findByEnrollmentCourseIdAndAttendanceDateBetween(Integer courseId, LocalDate startDate, LocalDate endDate);

    long countByEnrollmentStudentIdAndStatus(Integer studentId, AttendanceStatus status);

    long countByEnrollmentCourseIdAndStatus(Integer courseId, AttendanceStatus status);

    Optional<Attendance> findByEnrollmentAndAttendanceDate(Enrollment enrollment, LocalDate attendanceDate);
}
