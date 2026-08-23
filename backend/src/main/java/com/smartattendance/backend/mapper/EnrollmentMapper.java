package com.smartattendance.backend.mapper;

import com.smartattendance.backend.Dto.EnrollmentRequestDto;
import com.smartattendance.backend.Dto.EnrollmentResponseDto;
import com.smartattendance.backend.Entity.Course;
import com.smartattendance.backend.Entity.Enrollment;
import com.smartattendance.backend.Entity.Student;
import org.springframework.stereotype.Component;

@Component
public class EnrollmentMapper {

    public Enrollment toEntity(EnrollmentRequestDto dto, Student student, Course course) {
        if (dto == null) {
            return null;
        }

        Enrollment enrollment = new Enrollment();
        enrollment.setId(dto.getId());
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        enrollment.setEnrollmentDate(dto.getEnrollmentDate());
        return enrollment;
    }

    public EnrollmentResponseDto toDto(Enrollment enrollment) {
        if (enrollment == null) {
            return null;
        }

        EnrollmentResponseDto dto = new EnrollmentResponseDto();
        dto.setId(enrollment.getId());
        dto.setStudentId(enrollment.getStudent() != null ? enrollment.getStudent().getId() : null);
        dto.setCourseId(enrollment.getCourse() != null ? enrollment.getCourse().getId() : null);
        dto.setEnrollmentDate(enrollment.getEnrollmentDate());
        return dto;
    }
}
