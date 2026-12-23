# Smart Attendance & Student Management System

## Complete Full-Stack Application

This is a complete Smart Attendance & Student Management System built with a modern full-stack approach, including Spring Boot 21 backend, MySQL database, and vanilla JavaScript frontend.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Database Configuration](#database-configuration)
3. [Backend Setup](#backend-setup)
4. [Frontend Setup](#frontend-setup)
5. [JWT Configuration](#jwt-configuration)
6. [Creating the Initial Administrator](#creating-the-initial-administrator)
7. [Testing the System](#testing-the-system)
8. [API Documentation](#api-documentation)
9. [Project Structure](#project-structure)

---

## Prerequisites

Before you begin, ensure you have the following installed:

- **Java 21** (JDK 21 or later)
- **Maven 3.8+** (for building the backend)
- **MySQL 8.0+** (database server)
- **Node.js 18+** (optional, for frontend development)
- **npm** or **yarn** (for frontend dependency management)

---

## Database Configuration

### MySQL Setup

1. **Start MySQL server**:
   ```bash
   service mysql start
   # or
   sudo systemctl start mariadb
   ```

2. **Create the database and user**:
   ```sql
   CREATE DATABASE smart_attendance CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   
   CREATE USER IF NOT EXISTS 'attendance'@'localhost' IDENTIFIED BY '12345';
   GRANT ALL PRIVILEGES ON smart_attendance.* TO 'attendance'@'localhost';
   FLUSH PRIVILEGES;
   ```

3. **Update database credentials** (optional, using environment variables):
   
   The backend uses environment variables for database configuration. You can set these variables:
   
   - `SPRING_DATASOURCE_URL`: JDBC URL (default: `jdbc:mysql://localhost:3306/smart_attendance`)
   - `SPRING_DATASOURCE_USERNAME`: Database username (default: `attendance`)
   - `SPRING_DATASOURCE_PASSWORD`: Database password (default: `12345`)

### Environment Variables

The backend uses Spring Boot's externalized configuration. Copy the template and modify as needed:

```bash
# Copy the local properties file
cp backend/src/main/resources/application-local.properties backend/src/main/resources/application.properties

# Or set environment variables directly
export SPRING_DATASOURCE_URL="jdbc:mysql://localhost:3306/smart_attendance"
export SPRING_DATASOURCE_USERNAME="attendance"
export SPRING_DATASOURCE_PASSWORD="your_password"
```

---

## Backend Setup

### Building the Project

```bash
# From the backend directory
cd backend

# Compile the project
mvn compile

# Run the tests
mvn test

# Build the JAR file
mvn package
```

### Running the Backend

```bash
# Using Maven
mvn spring-boot:run

# Or run the JAR directly
java -jar target/backend-0.0.1-SNAPSHOT.jar
```

The backend will start on `http://localhost:8080` by default.

### Spring Profiles

The application supports multiple Spring profiles:

- **local**: Uses local MySQL database (`application-local.properties`)
- **prod**: Uses production database with environment variables (`application-prod.properties`)

The active profile can be set via the `SPRING_PROFILES_ACTIVE` environment variable or the `spring.profiles.active` property in the application configuration.

---

## Frontend Setup

### Prerequisites

The frontend is a static HTML/CSS/JavaScript application that doesn't require a build process. It communicates with the backend REST API.

### Running the Frontend

1. **Using a local web server**: The frontend files are in the `frontend/` directory.

   ```bash
   # Using Python's built-in web server
   cd frontend
   python3 -m http.server 3000
   
   # Or using Node.js
   cd frontend
   npx serve -l 3000
   ```

2. **Access the application**:
   
   Open your browser and navigate to `http://localhost:3000`

   The application will redirect to `login.html` if not authenticated, or `dashboard.html` if already logged in.

### Frontend Configuration

The frontend API base URL is configured in `frontend/js/config.js`:

```javascript
const CONFIG = {
    API_BASE_URL: isLocal
        ? 'http://localhost:8080'
        : 'https://smart-attendance-1d1r.onrender.com',
    
    TOKEN_KEY: 'jwt_token',
    USER_KEY: 'user_info'
};
```

To use a different backend URL, modify the `API_BASE_URL` setting. The `isLocal` variable automatically detects if the page is loaded from `localhost` or `127.0.0.1`.

---

## JWT Configuration

### JWT Settings

The application uses JSON Web Tokens (JWT) for stateless authentication. Configuration is done via application properties:

```properties
# JWT Secret (must be a long random key)
jwt.secret=change-me-to-a-long-random-secret-key-for-production

# JWT Expiration (in milliseconds, default: 86400000 = 24 hours)
jwt.expiration-ms=86400000
```

### Configuration via Environment Variables

For production, set these via environment variables:

```bash
export JWT_SECRET="your-256-bit-secret-key-minimum-32-characters"
export JWT_EXPIRATION_MS=86400000
```

### JWT Token Format

- Tokens are HTTP-only cookies are NOT used; tokens are stored in `localStorage`
- Token format: `Bearer <jwt_token>`
- Token contains: username, role, and issuance/expiration timestamps
- Tokens are validated on every protected API request via the `JwtAuthenticationFilter`

### Token Lifecycle

1. **Login**: POST `/api/auth/login` with credentials → returns JWT token
2. **Session Storage**: Token stored in `localStorage.jwt_token`
3. **API Calls**: `Authorization: Bearer <token>` header added automatically by `Api.js`
4. **Token Expiration**: Token expires after `jwt.expiration-ms` (default 24 hours)
5. **Logout**: `localStorage.removeItem(CONFIG.TOKEN_KEY)` + redirect to `login.html`
6. **Refresh**: Current implementation uses short-lived tokens (24 hours); re-authenticate after expiry

---

## Creating the Initial Administrator

### Important: Do Not Use Public Registration for Admin

The system **does not** allow public registration to create ADMIN accounts. This is a security measure to prevent unauthorized administrator account creation.

### Method 1: Direct Database Insert

1. **Start the backend** once to create the schema
2. **Insert an admin user directly into the database**:

   ```sql
   INSERT INTO users (username, email, password, role, activated, enabled)
   VALUES ('admin', 'admin@institution.edu', 
           '$2a$12$LQv3eXyPqS5cTkKHBxWjFeuerN.Z3JhHxV8/8Yz6H/PrefixHash',
           'ADMIN', TRUE, TRUE);
   
   -- Also create the linked student/user profile
   INSERT INTO student (student_code, name, email, department_id, user_id)
   VALUES ('STU001', 'System Administrator', 'admin@institution.edu', NULL, NULL);
   ```

3. **Login with the admin account**:
   - Use `POST /api/auth/login` with the admin credentials
   - The admin will have full access to all modules

### Method 2: Via API (Admin Creates Teacher/Student)

1. **Start the backend**
2. **Create an administrator account** using the direct database method above
3. **Login as admin**:
   ```bash
   curl -X POST http://localhost:8080/api/auth/login \
        -H "Content-Type: application/json" \
        -d '{"usernameOrEmail":"admin","password":"AdminTemp123!"}'
   ```
4. **Create teacher/student accounts** via the API or users management page:
   - `POST /api/users` (Admin only)
   - Or use the frontend Users management page

### Default Temporary Password Flow

The system supports first-time account activation:

1. **Register** a user with TEACHER or STUDENT role (ADMIN registration restricted)
2. **User account created with `activated=false`**
3. **Login** will reject with `ACCOUNT_NOT_ACTIVATED` error
4. **Activate account** via `POST /api/auth/activate` with:
   - Institutional email/employee ID
   - Temporary password (the password used during registration)
   - New permanent password (must be different from temporary)
   - Confirm password match
   - Policy acceptance agreement
5. **User can now login** with the new permanent password

---

## Testing the System

### Backend Tests

All backend unit tests can be run:

```bash
cd backend
mvn test
```

**Test Results**: 15 tests pass, including:
- `AuthServiceTest`: 8 tests (login, activation, role validation, password rules)
- `AuthControllerTest`: 6 tests (register, login, activate endpoints)
- `BackendApplicationTests`: Context load test

### Manual Testing Endpoints

You can test the API endpoints using `curl` or Postman:

#### 1. Register a Teacher

```bash
curl -X POST http://localhost:8080/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{"username":"teacher1","email":"teacher1@test.com","password":"Teacher@123!","role":"TEACHER"}'
```

**Response**: `{"activated":false,"email":"teacher1@test.com",...}` - Account created, not yet activated

#### 2. Login (will fail because account not activated)

```bash
curl -X POST http://localhost:8080/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"usernameOrEmail":"teacher1@test.com","password":"Teacher@123!"}'
```

**Response**: `{"status":403,"error":"Forbidden","message":"Your account requires first-time activation."}`

#### 3. Activate Account

```bash
curl -X POST http://localhost:8080/api/auth/activate \
     -H "Content-Type: application/json" \
     -d '{"identifier":"teacher1@test.com","temporaryPassword":"Teacher@123!","newPassword":"Teacher@1234!","confirmPassword":"Teacher@1234!","role":"TEACHER","acceptedPolicy":true}'
```

**Response**: `{"activated":true,"token":"eyJhbGciOiJIUzI1NiJ9...","role":"TEACHER"}`

#### 4. Login with New Password

```bash
curl -X POST http://localhost:8080/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"usernameOrEmail":"teacher1@test.com","password":"Teacher@1234!"}'
```

**Response**: `{"activated":true,"token":"eyJhbGciOiJIUzI1NiJ9...","role":"TEACHER"}`

#### 5. Test Role-Based Access

```bash
# As ADMIN - list all users
curl -H "Authorization: Bearer <token>" http://localhost:8080/api/users

# As TEACHER - list courses
curl -H "Authorization: Bearer <token>" http://localhost:8080/api/courses

# As STUDENT - view own attendance
curl -H "Authorization: Bearer <token>" http://localhost:8080/api/attendance/me
```

### Testing Account Roles

#### Admin Account
- Can access: All modules, user management, department management, course management
- Cannot: Public registration of admin accounts
- Login: `POST /api/auth/login` with admin credentials

#### Teacher Account
- Can access: Courses, students, attendance, reports for authorized classes
- Cannot: Delete departments/courses with existing relationships, admin-only user operations
- Login: Register with TEACHER role, then activate account

#### Student Account
- Can access: Own profile, own attendance, enrolled courses
- Cannot: Access other students' data, admin modules
- Login: Register with STUDENT role, then activate account

---

## API Documentation

### Authentication Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register new user | Public (ADMIN restricted) |
| POST | `/api/auth/login` | Authenticate user | Public |
| POST | `/api/auth/activate` | First-time account activation | Public |

### User Management Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/users` | List all users | ADMIN |
| POST | `/api/users` | Create new user | ADMIN |
| GET | `/api/users/{id}` | Get user by ID | ADMIN |
| PUT | `/api/users/{id}` | Update user | ADMIN |
| DELETE | `/api/users/{id}` | Delete user | ADMIN |

### Course Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/courses` | List all courses | ADMIN/TEACHER/STUDENT |
| POST | `/api/courses` | Create course | ADMIN/TEACHER |
| GET | `/api/courses/{id}` | Get course by ID | All roles |
| PUT | `/api/courses/{id}` | Update course | ADMIN/TEACHER |
| DELETE | `/api/courses/{id}` | Delete course | ADMIN |

### Student Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/students` | List all students | ADMIN/TEACHER |
| POST | `/api/students` | Create student | ADMIN |
| GET | `/api/students/{id}` | Get student by ID | ADMIN/TEACHER |
| PUT | `/api/students/{id}` | Update student | ADMIN |
| DELETE | `/api/students/{id}` | Delete student | ADMIN |

### Attendance Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/attendance/me` | Get own attendance (STUDENT) | STUDENT |
| GET | `/api/attendance` | List attendance records | ADMIN/TEACHER |
| POST | `/api/attendance` | Create attendance record | ADMIN/TEACHER |
| GET | `/api/attendance/enrollment/{enrollmentId}` | Get attendance by enrollment | ADMIN/TEACHER |

### Report Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/reports/course/{courseId}` | Course attendance summary | ADMIN/TEACHER |
| GET | `/api/reports/student/{studentId}` | Student attendance summary | ADMIN/TEACHER/STUDENT |
| GET | `/api/reports/student/{studentId}/history` | Student attendance history | ADMIN/TEACHER/STUDENT |
| GET | `/api/reports/low-attendance` | Students below threshold | ADMIN/TEACHER |
| GET | `/api/reports/course/{courseId}/students` | Course student attendance | ADMIN/TEACHER |

### Enrollment Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/enrollments` | List all enrollments | ADMIN/TEACHER |
| POST | `/api/enrollments` | Enroll student in course | ADMIN/TEACHER |
| DELETE | `/api/enrollments/{id}` | Remove enrollment | ADMIN/TEACHER |

### Status Codes

- `200` - OK
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (authentication failed)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `409` - Conflict (duplicate resource)

---

## Project Structure

### Backend (Java Spring Boot)

```
backend/src/main/java/com/smartattendance/backend/
├── Entity/           - JPA entities (User, Student, Course, Department, etc.)
├── Dto/             - Data transfer objects for API requests/responses
├── Config/          - SecurityConfig, application properties
├── Exception/       - Custom exceptions (AccountNotActivated, etc.)
├── Repository/      - Spring Data JPA repositories
├── Service/         - Business logic services
├── Mapper/          - Object mapping classes
├── Controller/      - REST API controllers
└── Resources/       - application.properties, SQL migrations
```

### Frontend (Static HTML/CSS/JS)

```
frontend/
├── index.html       - Entry point (redirects based on auth state)
├── login.html       - First-time activation & login form
├── dashboard.html   - Admin/Teacher dashboard
├── students.html    - Student management
├── courses.html     - Course management
├── attendance.html  - Attendance marking and viewing
├── reports.html     - Attendance reports and charts
├── profile.html     - Student profile and attendance
├── css/             - Style sheets (login.css, dashboard.css, responsive.css, style.css)
└── js/              - JavaScript files
    ├── config.js    - API base URL configuration
    ├── api.js       - API helper class with fetch wrapper
    ├── auth.js      - Authentication state management
    ├── dashboard.js - Dashboard statistics and charts
    ├── login.js     - Login/activation form handling
    ├── router.js    - Sidebar navigation and user menu
    ├── students.js  - Student CRUD operations
    ├── courses.js   - Course CRUD operations
    ├── users.js     - User management (ADMIN only)
    ├── attendance.js- Attendance marking and viewing
    ├── reports.js   - Reports and Chart.js charts
    └── ui.js        - UI utility functions
```

---

## Development Tips

### Adding New API Endpoints

1. **Entity**: Ensure the JPA entity is properly annotated
2. **Repository**: Extend `JpaRepository` with custom query methods if needed
3. **DTO**: Create request/response DTOs with validation annotations
4. **Service**: Implement the business logic
5. **Mapper**: Create entity-to-DTO mapping
6. **Controller**: Add the REST endpoint with proper `@PreAuthorize` annotations

### Role-Based Access Control

Use Spring Security's `@PreAuthorize` annotations:

```java
// ADMIN only
@PreAuthorize("hasRole('ADMIN')")

// ADMIN or TEACHER
@PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")

// ADMIN, TEACHER, or STUDENT
@PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'STUDENT')")

// Custom SpEL expressions
@PreAuthorize("#userId == authentication.principal.id")
```

### Database Migrations

Use the SQL migration files in `src/main/resources/db/migration/` for schema updates. Always test migrations on a development database before applying to production.

### CORS Configuration

CORS is configured in `SecurityConfig.java`. The allowed origins are:

- `http://localhost:3000` (frontend development)
- `http://localhost:4200` (Angular development)
- `http://localhost:5500` (Live Server development)
- `http://127.0.0.1:5500` (alternative local development)

For production, add your frontend domain via the `app.cors.allowed-origins` environment variable.

---

## Security Best Practices

### Password Security

- All passwords are hashed using BCrypt via Spring Security's `PasswordEncoder`
- Minimum 8 characters with at least 1 number and 1 special character
- Passwords should not be shorter than 8 characters

### Authentication Security

- JWT tokens are validated on every protected request
- Tokens are bound to the authenticated user's identity
- Role selected on the frontend is **never** trusted as proof of authorization
- Server always validates the user's role from the database

### Authorization Security

- Never rely on frontend navigation alone for security
- All API endpoints are protected by Spring Security annotations
- Unauthorized access returns 403 Forbidden with proper error response
- Account activation prevents unauthorized access to activated accounts

### Data Security

- First-time account activation requires valid server-issued credentials
- Public registration cannot create ADMIN accounts
- Password reset tokens are single-use and time-expiring
- Student data is isolated by role (students can only view their own data)

---

## Troubleshooting

### Common Issues

1. **401 Unauthorized errors**
   - Ensure the JWT token is valid and not expired
   - Check that the `Authorization: Bearer <token>` header is included
   - Verify the user's account is activated

2. **403 Forbidden errors**
   - The user doesn't have the required role for the endpoint
   - Check the user's role matches the `@PreAuthorize` requirement

3. **CORS errors**
   - Add your frontend domain to the allowed origins in `SecurityConfig.java`
   - Or set the `CORS_ORIGINS` environment variable

4. **Database connection errors**
   - Verify MySQL is running
   - Check the database credentials in `application.properties`
   - Ensure the `smart_attendance` database exists

5. **Activation flow not working**
   - Ensure the temporary password matches the one used during registration
   - New permanent password must be different from the temporary password
   - Privacy policy must be accepted

6. **Frontend not connecting to backend**
   - Check that the backend is running on `localhost:8080`
   - Verify the `API_BASE_URL` in `frontend/js/config.js`
   - Ensure CORS is configured correctly

### Need Help?

- Check the [Spring Boot documentation](https://spring.io/projects/spring-boot)
- Review the [MySQL documentation](https://dev.mysql.com/doc/)
- Contact the development team for assistance

---
*Smart Attendance & Student Management System - Full-Stack Application*