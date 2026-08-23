package com.smartattendance.backend.Dto;

import com.smartattendance.backend.Entity.AttendanceStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceResponseDto {
    private Integer id;
    private Integer enrollmentId;
    private LocalDate attendanceDate;
    private AttendanceStatus status;
}
