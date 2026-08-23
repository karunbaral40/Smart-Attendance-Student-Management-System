package com.smartattendance.backend.Services;


import com.smartattendance.backend.Dto.EnrollmentRequestDto;
import com.smartattendance.backend.Dto.EnrollmentResponseDto;
import com.smartattendance.backend.Entity.Course;
import com.smartattendance.backend.Entity.Enrollment;
import com.smartattendance.backend.Entity.Student;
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
                .orElseThrow(() -> new RuntimeException("Student not found"));

        Course course = courseRepository.findById(dto.getCourseId())
                .orElseThrow(() -> new RuntimeException("Course not found"));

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
                .orElseThrow(() -> new RuntimeException("Enrollment not found"));
        return enrollmentMapper.toDto(enrollment);
    }

    public void deleteEnrollment(Integer id) {
        Enrollment enrollment = enrollmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Enrollment not found"));
        enrollmentRepository.delete(enrollment);
    }
}
