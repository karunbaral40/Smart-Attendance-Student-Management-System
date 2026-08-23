package com.smartattendance.backend.mapper;

import com.smartattendance.backend.Dto.DepartmentRequestDto;
import com.smartattendance.backend.Dto.DepartmentResponseDto;
import com.smartattendance.backend.Entity.Department;
import org.springframework.stereotype.Component;

@Component
public class DepartmentMapper {

    public Department toEntity(DepartmentRequestDto dto) {
        if (dto == null) {
            return null;
        }

        Department department = new Department();
        department.setId(dto.getId());
        department.setName(dto.getName());
        department.setDescription(dto.getDescription());
        return department;
    }

    public DepartmentResponseDto toDto(Department department) {
        if (department == null) {
            return null;
        }

        DepartmentResponseDto dto = new DepartmentResponseDto();
        dto.setId(department.getId());
        dto.setName(department.getName());
        dto.setDescription(department.getDescription());
        return dto;
    }
}
