package com.smartattendance.backend.Exception;

public class AttendanceNotFoundException extends ResourceNotFoundException {
    public AttendanceNotFoundException(String message) {
        super(message);
    }
}
