package com.smartattendance.backend.Services;

import com.smartattendance.backend.Dto.EnrollmentRequestDto;
import com.smartattendance.backend.Dto.EnrollmentResponseDto;
import com.smartattendance.backend.Entity.Course;
import com.smartattendance.backend.Entity.Enrollment;
import com.smartattendance.backend.Entity.Student;
import com.smartattendance.backend.Exception.CourseNotFoundException;
import com.smartattendance.backend.Exception.DuplicateResourceException;
import com.smartattendance.backend.Exception.EnrollmentNotFoundException;
import com.smartattendance.backend.Exception.StudentNotFoundException;
import com.smartattendance.backend.Repositery.CourseRepo;
import com.smartattendance.backend.Repositery.EnrollmentRepo;
import com.smartattendance.backend.Repositery.StudentRepo;
import com.smartattendance.backend.mapper.EnrollmentMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class EnrollmentService {

    private final EnrollmentRepo enrollmentRepository;
    private final StudentRepo studentRepository;
    private final CourseRepo courseRepository;
    private final EnrollmentMapper enrollmentMapper;

    public EnrollmentResponseDto createEnrollment(EnrollmentRequestDto dto) {
        Student student = studentRepository.findById(dto.getStudentId())
                .orElseThrow(() -> new StudentNotFoundException("Student not found with id: " + dto.getStudentId()));

        Course course = courseRepository.findById(dto.getCourseId())
                .orElseThrow(() -> new CourseNotFoundException("Course not found with id: " + dto.getCourseId()));

        if (enrollmentRepository.existsByStudentIdAndCourseId(student.getId(), course.getId())) {
            throw new DuplicateResourceException("Student is already enrolled in this course");
        }

        Enrollment enrollment = enrollmentMapper.toEntity(dto, student, course);
        Enrollment savedEnrollment = enrollmentRepository.save(enrollment);

        return enrollmentMapper.toDto(savedEnrollment);
    }

    public List<EnrollmentResponseDto> getAllEnrollments() {
        return enrollmentRepository.findAll()
                .stream()
                .map(enrollmentMapper::toDto)
                .toList();
    }

    public EnrollmentResponseDto getEnrollmentById(Integer id) {
        Enrollment enrollment = enrollmentRepository.findById(id)
                .orElseThrow(() -> new EnrollmentNotFoundException("Enrollment not found with id: " + id));
        return enrollmentMapper.toDto(enrollment);
    }

    public void deleteEnrollment(Integer id) {
        Enrollment enrollment = enrollmentRepository.findById(id)
                .orElseThrow(() -> new EnrollmentNotFoundException("Enrollment not found with id: " + id));
        enrollmentRepository.delete(enrollment);
    }
}
