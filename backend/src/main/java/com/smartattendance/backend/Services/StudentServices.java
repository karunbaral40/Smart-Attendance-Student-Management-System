package com.smartattendance.backend.Services;

import com.smartattendance.backend.Repositery.AttendanceRepository;
import com.smartattendance.backend.Repositery.EnrollmentRepo;
import org.springframework.transaction.annotation.Transactional;
import com.smartattendance.backend.Dto.StudentRequestDto;
import com.smartattendance.backend.Dto.StudentResponseDto;
import com.smartattendance.backend.Dto.StudentProfileUpdateRequest;
import com.smartattendance.backend.Entity.Student;
import com.smartattendance.backend.Exception.DuplicateResourceException;
import com.smartattendance.backend.Exception.StudentNotFoundException;
import com.smartattendance.backend.Repositery.StudentRepo;
import com.smartattendance.backend.mapper.StudentMapper;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class StudentServices {
    private final StudentMapper studentMapper;
    private final StudentRepo studentRepository;
    private final EnrollmentRepo enrollmentRepository;
    private final AttendanceRepository attendanceRepository;

    private final SemesterEnrollmentService semesterEnrollment;
    public StudentServices(StudentMapper studentMapper, StudentRepo studentRepository,
                           EnrollmentRepo enrollmentRepository, AttendanceRepository attendanceRepository, SemesterEnrollmentService semesterEnrollment) {
        this.semesterEnrollment = semesterEnrollment;
        this.studentMapper = studentMapper;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attendanceRepository = attendanceRepository;
    }

    public StudentResponseDto getStudentById(Integer id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new StudentNotFoundException("Student not found with id: " + id));
        return studentMapper.toDto(student);
    }

    public StudentResponseDto getStudentByEmail(String email) {
        Student student = studentRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new StudentNotFoundException("Student profile was not found for this account"));
        return studentMapper.toDto(student);
    }

    public StudentResponseDto updateOwnProfile(String email, StudentProfileUpdateRequest request) {
        Student student = studentRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new StudentNotFoundException("Student profile was not found for this account"));
        String phone = request.phoneNumber().trim();
        if (!phone.equals(student.getPhoneNumber()) && studentRepository.existsByPhoneNumber(phone)) {
            throw new DuplicateResourceException("Phone number is already in use");
        }
        student.setName(request.name().trim());
        student.setPhoneNumber(phone);
        student.setAddress(request.address() == null ? null : request.address().trim());
        student.setAge(request.age());
        return studentMapper.toDto(studentRepository.save(student));
    }

    public List<StudentResponseDto> getAllStudents() {
        List<Student> students = studentRepository.findAll();
        return students.stream()
                .map(studentMapper::toDto)
                .toList();
    }

    public StudentResponseDto createStudent(StudentRequestDto studentRequestDto) {
        if (studentRepository.existsByEmail(studentRequestDto.getEmail())) {
            throw new DuplicateResourceException("Email already exists: " + studentRequestDto.getEmail());
        }
        if (studentRepository.existsByPhoneNumber(studentRequestDto.getPhoneNumber())) {
            throw new DuplicateResourceException("Phone number already exists: " + studentRequestDto.getPhoneNumber());
        }

        Student student = studentMapper.toEntity(studentRequestDto);
        student.setStudentCode("STU-" + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        Student savedStudent = studentRepository.save(student);
        semesterEnrollment.enrollStudent(savedStudent);
        return studentMapper.toDto(savedStudent);
    }

    public StudentResponseDto updateStudent(Integer id, StudentRequestDto studentRequestDto) {
        Student existingStudent = studentRepository.findById(id)
                .orElseThrow(() -> new StudentNotFoundException("Student not found with id: " + id));

        existingStudent.setName(studentRequestDto.getName());
        existingStudent.setEmail(studentRequestDto.getEmail());
        existingStudent.setPhoneNumber(studentRequestDto.getPhoneNumber());
        existingStudent.setAddress(studentRequestDto.getAddress());
        existingStudent.setDateOfBirth(studentRequestDto.getDateOfBirth());
        existingStudent.setSemester(studentRequestDto.getSemester());
        existingStudent.setAge(studentRequestDto.getAge());
        if (!existingStudent.getEmail().equalsIgnoreCase(studentRequestDto.getEmail())
                && studentRepository.existsByEmail(studentRequestDto.getEmail())) {
            throw new DuplicateResourceException("Email already exists: " + studentRequestDto.getEmail());
        }
        if (studentRequestDto.getPhoneNumber() != null && !studentRequestDto.getPhoneNumber().equals(existingStudent.getPhoneNumber())
                && studentRepository.existsByPhoneNumber(studentRequestDto.getPhoneNumber())) {
            throw new DuplicateResourceException("Phone number already exists: " + studentRequestDto.getPhoneNumber());
        }

        Student updatedStudent = studentRepository.save(existingStudent);
        semesterEnrollment.enrollStudent(updatedStudent);
        return studentMapper.toDto(updatedStudent);
    }

    @Transactional
    public void deleteStudent(Integer id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new StudentNotFoundException("Student not found with id: " + id));
        // Remove dependent rows first, otherwise the database blocks the delete
        attendanceRepository.deleteAll(attendanceRepository.findByEnrollmentStudentId(id));
        enrollmentRepository.deleteAll(enrollmentRepository.findByStudentId(id));
        studentRepository.delete(student);
    }
}