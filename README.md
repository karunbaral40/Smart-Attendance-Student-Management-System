# Smart Attendance & Student Management System

A smart attendance and student management system developed as a 4th semester BCA project.

## Run the project

The three HTML files in `~/Downloads` are visual references. Run the integrated application from this repository instead of opening those reference files directly.

1. Start the local MySQL database configured in `backend/src/main/resources/application-local.properties`.
2. Start the API:

   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```

3. In another terminal, serve the frontend:

   ```bash
   cd frontend
   python3 -m http.server 3000
   ```

4. Open `http://localhost:3000/login.html`, sign in with an admin account, and the admin directory opens at `dashboard.html`.

The admin directory loads students, teachers, courses, enrollments, and attendance from the backend. The `dashboard.html` asset URL includes a version query so browsers fetch the current admin stylesheet and dashboard script after this update.
