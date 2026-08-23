package com.smartattendance.backend.Services;

import com.smartattendance.backend.Dto.StudentRequestDto;
import com.smartattendance.backend.Dto.StudentResponseDto;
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

    public StudentServices(StudentMapper studentMapper, StudentRepo studentRepository) {
        this.studentMapper = studentMapper;
        this.studentRepository = studentRepository;
    }

    public StudentResponseDto getStudentById(Integer id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new StudentNotFoundException("Student not found with id: " + id));
        return studentMapper.toDto(student);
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
        Student savedStudent = studentRepository.save(student);
        return studentMapper.toDto(savedStudent);
    }

    public StudentResponseDto updateStudent(Integer id, StudentRequestDto studentRequestDto) {
        Student existingStudent = studentRepository.findById(id)
                .orElseThrow(() -> new StudentNotFoundException("Student not found with id: " + id));

        existingStudent.setName(studentRequestDto.getName());
        existingStudent.setEmail(studentRequestDto.getEmail());
        existingStudent.setPhoneNumber(studentRequestDto.getPhoneNumber());
        existingStudent.setAddress(studentRequestDto.getAddress());

        Student updatedStudent = studentRepository.save(existingStudent);
        return studentMapper.toDto(updatedStudent);
    }

    public void deleteStudent(Integer id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new StudentNotFoundException("Student not found with id: " + id));
        studentRepository.delete(student);
    }
}
