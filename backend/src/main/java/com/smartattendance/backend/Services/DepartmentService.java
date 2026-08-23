package com.smartattendance.backend.Services;


import com.smartattendance.backend.Dto.DepartmentRequestDto;
import com.smartattendance.backend.Dto.DepartmentResponseDto;
import com.smartattendance.backend.Entity.Department;
import com.smartattendance.backend.Repositery.DepartmentRepository;
import com.smartattendance.backend.mapper.DepartmentMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final DepartmentMapper departmentMapper;

    public DepartmentResponseDto createDepartment(
            DepartmentRequestDto dto) {

        if (departmentRepository.existsByName(dto.getName())) {
            throw new RuntimeException("Department already exists");
        }

        Department department = departmentMapper.toEntity(dto);

        Department savedDepartment =
                departmentRepository.save(department);

        return departmentMapper.toDto(savedDepartment);
    }

    public List<DepartmentResponseDto> getAllDepartments() {

        return departmentRepository.findAll()
                .stream()
                .map(departmentMapper::toDto)
                .toList();
    }

    public DepartmentResponseDto getDepartmentById(Integer id) {

        return departmentRepository.findById(id)
                .map(departmentMapper::toDto)
                .orElse(null);
    }

    public DepartmentResponseDto updateDepartment(
            Integer id,
            DepartmentRequestDto dto) {

        Department department = departmentRepository
                .findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Department not found"));

        department.setName(dto.getName());
        department.setDescription(dto.getDescription());

        Department updatedDepartment =
                departmentRepository.save(department);

        return departmentMapper.toDto(updatedDepartment);
    }

    public void deleteDepartment(Integer id) {

        if (!departmentRepository.existsById(id)) {
            throw new RuntimeException("Department not found");
        }

        departmentRepository.deleteById(id);
    }
}
