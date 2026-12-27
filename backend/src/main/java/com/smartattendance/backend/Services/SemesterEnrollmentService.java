package com.smartattendance.backend.Services;

import com.smartattendance.backend.Entity.Course;
import com.smartattendance.backend.Entity.Enrollment;
import com.smartattendance.backend.Entity.Student;
import com.smartattendance.backend.Repositery.CourseRepo;
import com.smartattendance.backend.Repositery.EnrollmentRepo;
import com.smartattendance.backend.Repositery.StudentRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/** Enrolls students in every course that belongs to their semester. */
@Service
@RequiredArgsConstructor
public class SemesterEnrollmentService {

    private final StudentRepo students;
    private final CourseRepo courses;
    private final EnrollmentRepo enrollments;

    /** Fills in missing enrollments for existing data when the app starts. */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void enrollExistingStudents() {
        courses.findAll().forEach(this::enrollCourse);
    }

    @Transactional
    public void enrollStudent(Student student) {
        courses.findAll().forEach(course -> enrollIfSameSemester(student, course));
    }

    @Transactional
    public void enrollCourse(Course course) {
        students.findAll().forEach(student -> enrollIfSameSemester(student, course));
    }

    private void enrollIfSameSemester(Student student, Course course) {
        if (student.getSemester() == null || course.getSemester() == null) return;
        // Course semester is text ("3rd Semester" or "3"), student semester is a number.
        String courseSemester = course.getSemester().replaceAll("[^0-9]", "");
        if (!courseSemester.equals(String.valueOf(student.getSemester()))) return;
        if (enrollments.existsByStudentIdAndCourseId(student.getId(), course.getId())) return;

        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        enrollment.setEnrollmentDate(LocalDate.now());
        enrollments.save(enrollment);
    }
}
