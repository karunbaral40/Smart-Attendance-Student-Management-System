package com.smartattendance.backend.mapper;

import com.smartattendance.backend.Dto.AttendanceRequestDto;
import com.smartattendance.backend.Dto.AttendanceResponseDto;
import com.smartattendance.backend.Entity.Attendance;
import com.smartattendance.backend.Entity.Enrollment;
import org.springframework.stereotype.Component;

@Component
public class AttendanceMapper {

    public Attendance toEntity(AttendanceRequestDto dto, Enrollment enrollment) {
        if (dto == null) {
            return null;
        }

        Attendance attendance = new Attendance();
        attendance.setId(dto.getId());
        attendance.setEnrollment(enrollment);
        attendance.setAttendanceDate(dto.getAttendanceDate());
        attendance.setStatus(dto.getStatus());
        return attendance;
    }

    public AttendanceResponseDto toDto(Attendance attendance) {
        if (attendance == null) {
            return null;
        }

        AttendanceResponseDto dto = new AttendanceResponseDto();
        dto.setId(attendance.getId());
        dto.setEnrollmentId(attendance.getEnrollment() != null ? attendance.getEnrollment().getId() : null);
        dto.setAttendanceDate(attendance.getAttendanceDate());
        dto.setStatus(attendance.getStatus());
        return dto;
    }
}
