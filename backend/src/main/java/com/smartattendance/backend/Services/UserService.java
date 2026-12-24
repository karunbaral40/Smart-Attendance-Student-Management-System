package com.smartattendance.backend.Services;

import com.smartattendance.backend.Dto.UserRequestDto;
import com.smartattendance.backend.Dto.UserResponseDto;
import com.smartattendance.backend.Entity.User;
import com.smartattendance.backend.Exception.DuplicateResourceException;
import com.smartattendance.backend.Exception.UserNotFoundException;
import com.smartattendance.backend.Repositery.UserRepository;
import com.smartattendance.backend.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    public UserResponseDto createUser(UserRequestDto dto) {
        if (dto.getPassword() == null || dto.getPassword().length() < 6) {
            throw new IllegalArgumentException("Password must contain at least 6 characters");
        }
        if (userRepository.existsByUsername(dto.getUsername())) {
            throw new DuplicateResourceException("Username already exists: " + dto.getUsername());
        }

        if (userRepository.existsByEmail(dto.getEmail())) {
            throw new DuplicateResourceException("Email already exists: " + dto.getEmail());
        }

        String employeeId = normalizeEmployeeId(dto.getEmployeeId());
        if (employeeId != null && userRepository.existsByEmployeeId(employeeId)) {
            throw new DuplicateResourceException("Employee ID already exists: " + employeeId);
        }

        User user = userMapper.toEntity(dto);
        user.setEmployeeId(employeeId);
        user.setPassword(passwordEncoder.encode(dto.getPassword()));

        User savedUser = userRepository.save(user);
        return userMapper.toDto(savedUser);
    }

    public List<UserResponseDto> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .map(userMapper::toDto)
                .toList();
    }

    public UserResponseDto getUserById(Integer id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found with id: " + id));
        return userMapper.toDto(user);
    }

    public UserResponseDto updateUser(Integer id, UserRequestDto dto) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found with id: " + id));

        if (!user.getUsername().equals(dto.getUsername()) && userRepository.existsByUsername(dto.getUsername())) {
            throw new DuplicateResourceException("Username already exists: " + dto.getUsername());
        }
        if (!user.getEmail().equalsIgnoreCase(dto.getEmail()) && userRepository.existsByEmail(dto.getEmail())) {
            throw new DuplicateResourceException("Email already exists: " + dto.getEmail());
        }

        user.setUsername(dto.getUsername());
        user.setEmail(dto.getEmail());
        user.setRole(dto.getRole());
        user.setFullName(dto.getFullName());
        user.setPhoneNumber(dto.getPhoneNumber());
        user.setAge(dto.getAge());
        user.setBio(dto.getBio());

        String employeeId = normalizeEmployeeId(dto.getEmployeeId());
        if (employeeId != null && !employeeId.equals(user.getEmployeeId())) {
            if (userRepository.existsByEmployeeId(employeeId)) {
                throw new DuplicateResourceException("Employee ID already exists: " + employeeId);
            }
            user.setEmployeeId(employeeId);
        }

        if (dto.getActivationRequired() != null) {
            user.setActivated(!dto.getActivationRequired());
        }

        if (dto.getPassword() != null && !dto.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(dto.getPassword()));
        }

        User updatedUser = userRepository.save(user);
        return userMapper.toDto(updatedUser);
    }

    public void deleteUser(Integer id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found with id: " + id));
        userRepository.delete(user);
    }

    private String normalizeEmployeeId(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
