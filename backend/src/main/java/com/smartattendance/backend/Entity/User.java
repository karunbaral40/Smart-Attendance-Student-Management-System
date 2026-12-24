package com.smartattendance.backend.Entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    private Integer id;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Integer getId() {
        return id;
    }

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "employee_id", unique = true, length = 50)
    private String employeeId;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserRole role;

    @Column(name = "full_name", length = 100)
    private String fullName;

    @Column(name = "phone_number", length = 20)
    private String phoneNumber;

    @Column(name = "age")
    private Integer age;

    @Column(name = "bio", columnDefinition = "TEXT")
    private String bio;

    @Builder.Default
    @Column(name = "activated", columnDefinition = "tinyint(1) default 0")
    private Boolean activated = false;

    @Builder.Default
    @Column(name = "enabled", columnDefinition = "tinyint(1) default 1")
    private Boolean enabled = true;

    @Column(name = "privacy_policy_accepted_at")
    private Instant privacyPolicyAcceptedAt;

    public @Transient boolean isActivated() {
        return !Boolean.FALSE.equals(this.activated);
    }

    public @Transient boolean isEnabled() {
        return !Boolean.FALSE.equals(this.enabled);
    }

}
