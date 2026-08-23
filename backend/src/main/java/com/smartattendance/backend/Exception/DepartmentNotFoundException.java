package com.smartattendance.backend.Exception;

public class DepartmentNotFoundException extends ResourceNotFoundException {
    public DepartmentNotFoundException(String message) {
        super(message);
    }
}
