package com.smartattendance.backend.Repositery;

import com.smartattendance.backend.Entity.Attendance;
import com.smartattendance.backend.Entity.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface AttendanceRepository extends JpaRepository<Attendance, Integer> {
    boolean existsByEnrollmentAndAttendanceDate(Enrollment enrollment, LocalDate attendanceDate);

    default List<Attendance> findByEnrollment(Enrollment enrollment) {
        return null;
    }
}
