package com.smartattendance.backend.Repositery;

import com.smartattendance.backend.Entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CourseRepo extends JpaRepository<Course, Integer> {
    boolean existsByCode(String code);
    List<Course> findByTeacher_Id(Integer teacherId);
}
