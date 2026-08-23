package com.smartattendance.backend.Dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CourseStudentAttendanceDto {
    private Integer studentId;
    private String studentName;
    private long totalClasses;
    private long present;
    private long absent;
    private long late;
    private double attendancePercentage;
}
