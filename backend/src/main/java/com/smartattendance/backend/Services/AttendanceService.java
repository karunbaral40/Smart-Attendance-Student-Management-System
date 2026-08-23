package com.smartattendance.backend.Services;

import com.smartattendance.backend.Dto.AttendanceRequestDto;
import com.smartattendance.backend.Dto.AttendanceResponseDto;
import com.smartattendance.backend.Entity.Attendance;
import com.smartattendance.backend.Entity.Enrollment;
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

    public AttendanceResponseDto createAttendance(
            AttendanceRequestDto dto) {

        Enrollment enrollment = enrollmentRepository
                .findById(dto.getEnrollmentId())
                .orElseThrow(() ->
                        new RuntimeException("Enrollment not found"));

        if (attendanceRepository.existsByEnrollmentAndAttendanceDate(
                enrollment,
                dto.getAttendanceDate())) {

            throw new RuntimeException(
                    "Attendance already marked for this date");
        }

        Attendance attendance = new Attendance();
        attendance.setEnrollment(enrollment);
        attendance.setAttendanceDate(dto.getAttendanceDate());
        attendance.setStatus(dto.getStatus());

        Attendance savedAttendance =
                attendanceRepository.save(attendance);

        return attendanceMapper.toDto(savedAttendance);
    }

    public List<AttendanceResponseDto> getAllAttendance() {

        return attendanceRepository.findAll()
                .stream()
                .map(attendanceMapper::toDto)
                .toList();
    }

    public AttendanceResponseDto getAttendanceById(Integer id) {

        return attendanceRepository.findById(id)
                .map(attendanceMapper::toDto)
                .orElse(null);
    }

    public List<AttendanceResponseDto> getAttendanceByEnrollment(
            Integer enrollmentId) {

        Enrollment enrollment = enrollmentRepository
                .findById(enrollmentId)
                .orElseThrow(() ->
                        new RuntimeException("Enrollment not found"));

        return attendanceRepository
                .findByEnrollment(enrollment)
                .stream()
                .map(attendanceMapper::toDto)
                .toList();
    }

    public AttendanceResponseDto updateAttendance(
            Integer id,
            AttendanceRequestDto dto) {

        Attendance attendance = attendanceRepository
                .findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Attendance not found"));

        attendance.setAttendanceDate(dto.getAttendanceDate());
        attendance.setStatus(dto.getStatus());

        Attendance updated =
                attendanceRepository.save(attendance);

        return attendanceMapper.toDto(updated);
    }

    public void deleteAttendance(Integer id) {

        if (!attendanceRepository.existsById(id)) {
            throw new RuntimeException("Attendance not found");
        }

        attendanceRepository.deleteById(id);
    }
}
