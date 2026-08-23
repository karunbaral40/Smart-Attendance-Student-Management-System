package com.smartattendance.backend.Dto;

import com.smartattendance.backend.Entity.AttendanceStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StudentAttendanceHistoryDto {
    private LocalDate attendanceDate;
    private String courseName;
    private AttendanceStatus status;
}
