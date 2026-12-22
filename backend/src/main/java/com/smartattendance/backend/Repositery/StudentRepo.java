package com.smartattendance.backend.Repositery;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.smartattendance.backend.Entity.Student;

public interface StudentRepo extends JpaRepository<Student, Integer> {

    boolean existsByEmail(String email);

    boolean existsByPhoneNumber(String phoneNumber);

    Optional<Student> findByEmailIgnoreCase(String email);
}
