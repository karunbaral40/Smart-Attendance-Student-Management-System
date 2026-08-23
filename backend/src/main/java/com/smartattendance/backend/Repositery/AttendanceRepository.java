package com.smartattendance.backend.Repositery;

import com.smartattendance.backend.Entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttendanceRepository extends JpaRepository<Attendance, Integer> {
}
