package com.smartattendance.backend.mapper;

import java.util.Optional;

import com.smartattendance.backend.Dto.StudentRequestDto;
import com.smartattendance.backend.Dto.StudentResponseDto;
import com.smartattendance.backend.Entity.Student;
import com.smartattendance.backend.Entity.User;
import com.smartattendance.backend.Exception.DuplicateResourceException;
import com.smartattendance.backend.Repositery.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class StudentMapper {
    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public Student toEntity(StudentRequestDto dto) {
        Student student = new Student();
        student.setId(dto.getId());
        student.setName(dto.getName());
        student.setEmail(dto.getEmail());
        student.setPhoneNumber(dto.getPhoneNumber());
        student.setAddress(dto.getAddress());
        student.setDateOfBirth(dto.getDateOfBirth());
        student.setStudentCode("STU-" + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase());

        if (dto.getUsername() != null && dto.getTempPassword() != null) {
            Optional<User> existingUser = userRepository.findByUsername(dto.getUsername());
            if (existingUser.isPresent()) {
                throw new DuplicateResourceException("Username already exists: " + dto.getUsername());
            }
            User user = new User();
            user.setUsername(dto.getUsername());
            user.setPassword(passwordEncoder.encode(dto.getTempPassword()));
            user.setRole(com.smartattendance.backend.Entity.UserRole.STUDENT);
            user.setActivated(false);
            user.setEmail(dto.getEmail());
            user = userRepository.save(user);
            student.setUser(user);
        }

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
        if (student.getUser() != null) {
            dto.setUsername(student.getUser().getUsername());
        }
        return dto;
    }
}
