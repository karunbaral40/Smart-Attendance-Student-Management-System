package com.smartattendance.backend.Controller;


import com.smartattendance.backend.Dto.EnrollmentRequestDto;
import com.smartattendance.backend.Dto.EnrollmentResponseDto;
import com.smartattendance.backend.Services.EnrollmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/enrollments")
@RequiredArgsConstructor
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    @PostMapping
    public EnrollmentResponseDto createEnrollment(
            @RequestBody EnrollmentRequestDto dto) {

        return enrollmentService.createEnrollment(dto);
    }

    @GetMapping
    public List<EnrollmentResponseDto> getAllEnrollments() {

        return enrollmentService.getAllEnrollments();
    }

    @GetMapping("/{id}")
    public EnrollmentResponseDto getEnrollmentById(
            @PathVariable Integer id) {

        return enrollmentService.getEnrollmentById(id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEnrollment(
            @PathVariable Integer id) {

        enrollmentService.deleteEnrollment(id);

        return ResponseEntity.noContent().build();
    }
}
