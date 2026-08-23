package com.smartattendance.backend.Repositery;

import com.smartattendance.backend.Entity.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.net.InterfaceAddress;

public interface EnrollmentRepo extends JpaRepository<Enrollment, Integer> {
}
