package com.smartattendance.backend.Controller;

import com.smartattendance.backend.Dto.AttendanceRequestDto;
import com.smartattendance.backend.Dto.AttendanceResponseDto;
import com.smartattendance.backend.Services.AttendanceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/attendance")
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService attendanceService;

    @PostMapping
    public AttendanceResponseDto createAttendance(
            @RequestBody AttendanceRequestDto dto) {

        return attendanceService.createAttendance(dto);
    }

    @GetMapping
    public List<AttendanceResponseDto> getAllAttendance() {

        return attendanceService.getAllAttendance();
    }

    @GetMapping("/{id}")
    public AttendanceResponseDto getAttendanceById(
            @PathVariable Integer id) {

        return attendanceService.getAttendanceById(id);
    }

    @GetMapping("/enrollment/{enrollmentId}")
    public List<AttendanceResponseDto> getAttendanceByEnrollment(
            @PathVariable Integer enrollmentId) {

        return attendanceService
                .getAttendanceByEnrollment(enrollmentId);
    }

    @PutMapping("/{id}")
    public AttendanceResponseDto updateAttendance(
            @PathVariable Integer id,
            @RequestBody AttendanceRequestDto dto) {

        return attendanceService.updateAttendance(id, dto);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAttendance(
            @PathVariable Integer id) {

        attendanceService.deleteAttendance(id);

        return ResponseEntity.noContent().build();
    }
}
