package com.smartattendance.backend.Controller;

import com.smartattendance.backend.Dto.StudentRequestDto;
import com.smartattendance.backend.Dto.StudentResponseDto;
import com.smartattendance.backend.Dto.StudentProfileUpdateRequest;
import com.smartattendance.backend.Services.StudentServices;
import com.smartattendance.backend.Entity.User;
import com.smartattendance.backend.Entity.UserRole;
import com.smartattendance.backend.Repositery.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;

@RestController
@RequestMapping("/api/students")
public class StudentController {
    private final StudentServices studentServices;
    private final UserRepository userRepository;

    public StudentController(StudentServices studentServices, UserRepository userRepository) {
        this.studentServices = studentServices;
        this.userRepository = userRepository;
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<StudentResponseDto> getStudentById(@PathVariable Integer id) {
        return ResponseEntity.ok(studentServices.getStudentById(id));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<List<StudentResponseDto>> getAllStudents() {
        return ResponseEntity.ok(studentServices.getAllStudents());
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<StudentResponseDto> getOwnProfile(Authentication authentication) {
        User account = userRepository.findByUsername(authentication.getName()).orElseThrow();
        return ResponseEntity.ok(studentServices.getStudentByEmail(account.getEmail()));
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<StudentResponseDto> updateOwnProfile(
            @Valid @RequestBody StudentProfileUpdateRequest request,
            Authentication authentication) {
        User account = userRepository.findByUsername(authentication.getName()).orElseThrow();
        return ResponseEntity.ok(studentServices.updateOwnProfile(account.getEmail(), request));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDENT')")
    public ResponseEntity<StudentResponseDto> createStudent(@Valid @RequestBody StudentRequestDto studentRequestDto, Authentication authentication) {
        if (authentication.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_STUDENT"))) {
            User account = userRepository.findByUsername(authentication.getName()).orElseThrow();
            if (account.getRole() != UserRole.STUDENT
                    || !account.getEmail().equalsIgnoreCase(studentRequestDto.getEmail())
                    || !account.getUsername().equals(studentRequestDto.getUsername())) {
                throw new AccessDeniedException("Students can create only their own profile");
            }
        }
        StudentResponseDto createdStudent = studentServices.createStudent(studentRequestDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdStudent);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<StudentResponseDto> updateStudent(
            @PathVariable Integer id,
            @Valid @RequestBody StudentRequestDto studentRequestDto) {
        return ResponseEntity.ok(studentServices.updateStudent(id, studentRequestDto));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteStudent(@PathVariable Integer id) {
        studentServices.deleteStudent(id);
        return ResponseEntity.noContent().build();
    }
}
