package com.smartattendance.backend.Services;

import com.smartattendance.backend.Dto.CourseRequestDto;
import com.smartattendance.backend.Dto.CourseResponseDto;
import com.smartattendance.backend.Entity.Course;
import com.smartattendance.backend.Exception.CourseNotFoundException;
import com.smartattendance.backend.Exception.DuplicateResourceException;
import com.smartattendance.backend.Repositery.CourseRepo;
import com.smartattendance.backend.mapper.CourseMapper;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CourseServices {
    private final CourseRepo courseRepo;
    private final CourseMapper courseMapper;

    public CourseServices(CourseRepo courseRepo, CourseMapper courseMapper) {
        this.courseRepo = courseRepo;
        this.courseMapper = courseMapper;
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
        Course savedCourse = courseRepo.save(course);
        return courseMapper.toDto(savedCourse);
    }

    public CourseResponseDto updateCourse(Integer id, CourseRequestDto courseRequestDto) {
        Course existingCourse = courseRepo.findById(id)
                .orElseThrow(() -> new CourseNotFoundException("Course not found with id: " + id));

        existingCourse.setCode(courseRequestDto.getCode());
        existingCourse.setName(courseRequestDto.getName());
        existingCourse.setDescription(courseRequestDto.getDescription());
        existingCourse.setDuration(courseRequestDto.getDuration());

        Course updatedCourse = courseRepo.save(existingCourse);
        return courseMapper.toDto(updatedCourse);
    }

    public void deleteCourse(Integer id) {
        Course course = courseRepo.findById(id)
                .orElseThrow(() -> new CourseNotFoundException("Course not found with id: " + id));
        courseRepo.delete(course);
    }
}
