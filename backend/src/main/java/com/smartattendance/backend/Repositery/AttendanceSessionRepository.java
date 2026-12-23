package com.smartattendance.backend.Repositery;

import com.smartattendance.backend.Entity.AttendanceSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AttendanceSessionRepository extends JpaRepository<AttendanceSession, Integer> {
    Optional<AttendanceSession> findByQrTokenHash(String tokenHash);
    List<AttendanceSession> findByCreatedByUsernameAndActiveTrue(String username);
}
