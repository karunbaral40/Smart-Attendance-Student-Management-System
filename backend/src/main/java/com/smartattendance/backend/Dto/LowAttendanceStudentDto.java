package com.smartattendance.backend.Dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LowAttendanceStudentDto {
    private Integer studentId;
    private String studentName;
    private long totalClasses;
    private long present;
    private double attendancePercentage;
}
