package com.smartattendance.backend.Services;

import com.smartattendance.backend.Dto.AttendanceResponseDto;
import com.smartattendance.backend.Dto.CourseAttendanceSummaryDto;
import com.smartattendance.backend.Dto.StudentAttendanceReportDto;
import com.smartattendance.backend.Entity.Attendance;
import com.smartattendance.backend.Entity.AttendanceStatus;
import com.smartattendance.backend.Entity.Course;
import com.smartattendance.backend.Entity.Student;
import com.smartattendance.backend.Exception.CourseNotFoundException;
import com.smartattendance.backend.Exception.StudentNotFoundException;
import com.smartattendance.backend.Repositery.AttendanceRepository;
import com.smartattendance.backend.Repositery.CourseRepo;
import com.smartattendance.backend.Repositery.StudentRepo;
import com.smartattendance.backend.mapper.AttendanceMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AttendanceReportService {

    private final AttendanceRepository attendanceRepository;
    private final StudentRepo studentRepository;
    private final CourseRepo courseRepo;
    private final AttendanceMapper attendanceMapper;

    public List<AttendanceResponseDto> getStudentAttendanceHistory(Integer studentId) {
        studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException("Student not found with id: " + studentId));

        return attendanceRepository.findByEnrollmentStudentId(studentId)
                .stream()
                .map(attendanceMapper::toDto)
                .toList();
    }

    public StudentAttendanceReportDto getStudentAttendancePercentage(Integer studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new StudentNotFoundException("Student not found with id: " + studentId));

        List<Attendance> records = attendanceRepository.findByEnrollmentStudentId(studentId);
        long total = records.size();
        long present = records.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
        long absent = records.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
        long late = records.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
        double percentage = total == 0 ? 0.0 : ((present * 100.0) / total);

        return new StudentAttendanceReportDto(
                student.getId(),
                student.getName(),
                total,
                present,
                absent,
                late,
                percentage
        );
    }

    public CourseAttendanceSummaryDto getCourseAttendanceSummary(Integer courseId) {
        Course course = courseRepo.findById(courseId)
                .orElseThrow(() -> new CourseNotFoundException("Course not found with id: " + courseId));

        List<Attendance> records = attendanceRepository.findByEnrollmentCourseId(courseId);
        long total = records.size();
        long present = records.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
        long absent = records.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
        long late = records.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
        double averagePercentage = total == 0 ? 0.0 : ((present * 100.0) / total);

        return new CourseAttendanceSummaryDto(
                course.getId(),
                course.getName(),
                total,
                present,
                absent,
                late,
                averagePercentage
        );
    }

    public List<StudentAttendanceReportDto> getStudentsBelowThreshold(Double threshold) {
        List<StudentAttendanceReportDto> reports = new ArrayList<>();
        List<Student> students = studentRepository.findAll();

        for (Student student : students) {
            StudentAttendanceReportDto report = getStudentAttendancePercentage(student.getId());
            if (report.getPercentage() < threshold) {
                reports.add(report);
            }
        }

        return reports;
    }
}
