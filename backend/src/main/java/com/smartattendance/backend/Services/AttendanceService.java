package com.smartattendance.backend.Services;

import com.smartattendance.backend.Dto.AttendanceRequestDto;
import com.smartattendance.backend.Dto.AttendanceResponseDto;
import com.smartattendance.backend.Entity.Attendance;
import com.smartattendance.backend.Entity.Enrollment;
import com.smartattendance.backend.Exception.AttendanceNotFoundException;
import com.smartattendance.backend.Exception.DuplicateResourceException;
import com.smartattendance.backend.Exception.EnrollmentNotFoundException;
import com.smartattendance.backend.Repositery.AttendanceRepository;
import com.smartattendance.backend.Repositery.EnrollmentRepo;
import com.smartattendance.backend.mapper.AttendanceMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final EnrollmentRepo enrollmentRepository;
    private final AttendanceMapper attendanceMapper;

    public AttendanceResponseDto createAttendance(AttendanceRequestDto dto) {
        Enrollment enrollment = enrollmentRepository.findById(dto.getEnrollmentId())
                .orElseThrow(() -> new EnrollmentNotFoundException("Enrollment not found with id: " + dto.getEnrollmentId()));

        if (attendanceRepository.existsByEnrollmentAndAttendanceDate(enrollment, dto.getAttendanceDate())) {
            throw new DuplicateResourceException("Attendance already marked for this enrollment on date: " + dto.getAttendanceDate());
        }

        Attendance attendance = attendanceMapper.toEntity(dto, enrollment);
        Attendance savedAttendance = attendanceRepository.save(attendance);

        return attendanceMapper.toDto(savedAttendance);
    }

    public List<AttendanceResponseDto> getAllAttendance() {
        return attendanceRepository.findAll()
                .stream()
                .map(attendanceMapper::toDto)
                .toList();
    }

    public AttendanceResponseDto getAttendanceById(Integer id) {
        Attendance attendance = attendanceRepository.findById(id)
                .orElseThrow(() -> new AttendanceNotFoundException("Attendance not found with id: " + id));
        return attendanceMapper.toDto(attendance);
    }

    public List<AttendanceResponseDto> getAttendanceByEnrollment(Integer enrollmentId) {
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new EnrollmentNotFoundException("Enrollment not found with id: " + enrollmentId));

        return attendanceRepository.findByEnrollment(enrollment)
                .stream()
                .map(attendanceMapper::toDto)
                .toList();
    }

    public AttendanceResponseDto updateAttendance(Integer id, AttendanceRequestDto dto) {
        Attendance attendance = attendanceRepository.findById(id)
                .orElseThrow(() -> new AttendanceNotFoundException("Attendance not found with id: " + id));

        attendance.setAttendanceDate(dto.getAttendanceDate());
        attendance.setStatus(dto.getStatus());

        Attendance updated = attendanceRepository.save(attendance);
        return attendanceMapper.toDto(updated);
    }

    public void deleteAttendance(Integer id) {
        Attendance attendance = attendanceRepository.findById(id)
                .orElseThrow(() -> new AttendanceNotFoundException("Attendance not found with id: " + id));
        attendanceRepository.delete(attendance);
    }
}