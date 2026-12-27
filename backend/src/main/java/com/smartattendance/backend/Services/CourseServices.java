package com.smartattendance.backend.Services;

import com.smartattendance.backend.Dto.CourseRequestDto;
import com.smartattendance.backend.Dto.CourseResponseDto;
import com.smartattendance.backend.Entity.Course;
import com.smartattendance.backend.Entity.User;
import com.smartattendance.backend.Exception.CourseNotFoundException;
import com.smartattendance.backend.Exception.DuplicateResourceException;
import com.smartattendance.backend.Repositery.CourseRepo;
import com.smartattendance.backend.Repositery.UserRepository;
import com.smartattendance.backend.mapper.CourseMapper;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CourseServices {
    private final CourseRepo courseRepo;
    private final CourseMapper courseMapper;
    private final UserRepository userRepository;

    private final SemesterEnrollmentService semesterEnrollment;
    public CourseServices(CourseRepo courseRepo, CourseMapper courseMapper, UserRepository userRepository, SemesterEnrollmentService semesterEnrollment) {
        this.semesterEnrollment = semesterEnrollment;
        this.courseRepo = courseRepo;
        this.courseMapper = courseMapper;
        this.userRepository = userRepository;
    }

    public CourseResponseDto getCourseById(Integer id) {
        Course course = courseRepo.findById(id)
                .orElseThrow(() -> new CourseNotFoundException("Course not found with id: " + id));
        return courseMapper.toDto(course);
    }

    public List<CourseResponseDto> getAllCourses() {
        return courseRepo.findAll().stream()
                .map(courseMapper::toDto)
                .toList();
    }

    public CourseResponseDto createCourse(CourseRequestDto courseRequestDto) {
        if (courseRepo.existsByCode(courseRequestDto.getCode())) {
            throw new DuplicateResourceException("Course code already exists: " + courseRequestDto.getCode());
        }

        Course course = courseMapper.toEntity(courseRequestDto);
        assign(course, courseRequestDto.getTeacherId());
        Course savedCourse = courseRepo.save(course);
        semesterEnrollment.enrollCourse(savedCourse);
        return courseMapper.toDto(savedCourse);
    }

    public CourseResponseDto updateCourse(Integer id, CourseRequestDto courseRequestDto) {
        Course existingCourse = courseRepo.findById(id)
                .orElseThrow(() -> new CourseNotFoundException("Course not found with id: " + id));

        existingCourse.setCode(courseRequestDto.getCode());
        existingCourse.setName(courseRequestDto.getName());
        existingCourse.setDescription(courseRequestDto.getDescription());
        existingCourse.setDuration(courseRequestDto.getDuration());
        existingCourse.setSemester(courseRequestDto.getSemester());
        existingCourse.setSection(courseRequestDto.getSection());
        assign(existingCourse, courseRequestDto.getTeacherId());

        Course updatedCourse = courseRepo.save(existingCourse);
        semesterEnrollment.enrollCourse(updatedCourse);
        return courseMapper.toDto(updatedCourse);
    }

    public void deleteCourse(Integer id) {
        Course course = courseRepo.findById(id)
                .orElseThrow(() -> new CourseNotFoundException("Course not found with id: " + id));
        courseRepo.delete(course);
    }

    private void assign(Course course, Integer teacherId) {
        if (teacherId == null) { course.setTeacher(null); return; }
        User teacher = userRepository.findById(teacherId)
                .orElseThrow(() -> new CourseNotFoundException("Teacher not found with id: " + teacherId));
        if (teacher.getRole() != com.smartattendance.backend.Entity.UserRole.TEACHER)
            throw new com.smartattendance.backend.Exception.InvalidOperationException("Assigned user must have the TEACHER role");
        course.setTeacher(teacher);
    }
}
