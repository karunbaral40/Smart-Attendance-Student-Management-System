package com.smartattendance.backend.mapper;

import com.smartattendance.backend.Dto.StudentRequestDto;
import com.smartattendance.backend.Dto.StudentResponseDto;
import com.smartattendance.backend.Entity.Student;
import org.springframework.stereotype.Component;

@Component
public class StudentMapper {
    public Student toEntity(StudentRequestDto dto) {
        Student student = new Student();
        student.setId(dto.getId());
        student.setName(dto.getName());
        student.setEmail(dto.getEmail());
        student.setPhoneNumber(dto.getPhoneNumber());
        student.setAddress(dto.getAddress());
        student.setDateOfBirth(dto.getDateOfBirth());
        return student;
    }

    public StudentResponseDto toDto(Student student) {
        StudentResponseDto dto = new StudentResponseDto();
        dto.setId(student.getId());
        dto.setName(student.getName());
        dto.setEmail(student.getEmail());
        dto.setPhoneNumber(student.getPhoneNumber());
        dto.setAddress(student.getAddress());
        dto.setStudentCode(student.getStudentCode());
        dto.setDateOfBirth(student.getDateOfBirth());
        return dto;
    }
}
