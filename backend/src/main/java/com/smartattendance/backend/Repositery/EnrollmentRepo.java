package com.smartattendance.backend.Repositery;

import com.smartattendance.backend.Entity.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EnrollmentRepo extends JpaRepository<Enrollment, Integer> {
    boolean existsByStudentIdAndCourseId(Integer studentId, Integer courseId);

    List<Enrollment> findByStudentId(Integer studentId);

    List<Enrollment> findByCourseId(Integer courseId);
}
