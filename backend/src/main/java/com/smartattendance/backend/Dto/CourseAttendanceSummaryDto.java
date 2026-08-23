package com.smartattendance.backend.Dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CourseAttendanceSummaryDto {
    private Integer courseId;
    private String courseName;
    private long totalClasses;
    private long present;
    private long absent;
    private long late;
    private double averagePercentage;
}
