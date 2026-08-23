package com.smartattendance.backend.Exception;

public class EnrollmentNotFoundException extends ResourceNotFoundException {
    public EnrollmentNotFoundException(String message) {
        super(message);
    }
}
