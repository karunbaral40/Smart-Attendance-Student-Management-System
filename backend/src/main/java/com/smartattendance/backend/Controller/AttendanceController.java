package com.smartattendance.backend.Controller;

import com.smartattendance.backend.Dto.AttendanceRequestDto;
import com.smartattendance.backend.Dto.AttendanceResponseDto;
import com.smartattendance.backend.Services.AttendanceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService attendanceService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<AttendanceResponseDto> createAttendance(@Valid @RequestBody AttendanceRequestDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(attendanceService.createAttendance(dto));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public List<AttendanceResponseDto> getAllAttendance() {
        return attendanceService.getAllAttendance();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'STUDENT')")
    public AttendanceResponseDto getAttendanceById(@PathVariable Integer id) {
        return attendanceService.getAttendanceById(id);
    }

    @GetMapping("/enrollment/{enrollmentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'STUDENT')")
    public List<AttendanceResponseDto> getAttendanceByEnrollment(@PathVariable Integer enrollmentId) {
        return attendanceService.getAttendanceByEnrollment(enrollmentId);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public AttendanceResponseDto updateAttendance(@PathVariable Integer id, @Valid @RequestBody AttendanceRequestDto dto) {
        return attendanceService.updateAttendance(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<Void> deleteAttendance(@PathVariable Integer id) {
        attendanceService.deleteAttendance(id);
        return ResponseEntity.noContent().build();
    }
}
