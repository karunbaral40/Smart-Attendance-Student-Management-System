class Dashboard {
    static students = [];
    static coursesById = new Map();
    static enrollmentsByStudent = new Map();
    static selectedStudent = null;
    static teachers = [];
    static selectedTeacher = null;
    static attendanceRecords = [];
    static directoryMode = 'students';

    static async init() {
        const user = Auth.getUser();
        if (user?.role === 'STUDENT') { window.location.replace('profile.html'); return; }
        if (!['ADMIN', 'TEACHER'].includes(user?.role)) { Auth.logout(); return; }
        if (user.role === 'ADMIN') {
            await this.initAdminDirectory(user);
            return;
        }
        const name = user.username || 'there';
        document.getElementById('welcome-title').textContent = `Welcome back, ${name}`;
        document.getElementById('today-label').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase();
        document.getElementById('welcome-copy').textContent = user.role === 'ADMIN' ? 'Here’s a clear view of your institution today.' : 'Your teaching workspace, attendance and classes at a glance.';
        document.getElementById('primary-action').href = user.role === 'ADMIN' ? 'students.html' : 'attendance.html';
        document.querySelector('#primary-action span').textContent = user.role === 'ADMIN' ? 'Manage students' : 'Take attendance';
        document.getElementById('user-avatar').textContent = name.slice(0, 1).toUpperCase();
        this.renderQuickLinks(user.role);
        await this.load();
    }

    static async initAdminDirectory(user) {
        document.body.classList.add('admin-dashboard');
        document.title = 'Student Directory · Smart Attendance';
        document.querySelector('.sidebar-header strong').textContent = 'SmartAttendance™';
        document.querySelector('.sidebar-header small').textContent = 'ACADEMIC SESSION: 2026-2027';
        document.querySelector('.brand-mark').innerHTML = '<i data-lucide="activity"></i>';
        document.querySelector('.sidebar-label').textContent = 'ADMINISTRATION';
        document.querySelector('.sidebar-foot').innerHTML = '<span class="status-dot"></span><span>QR System Active</span>';
        const nav = document.getElementById('sidebar-menu');
        nav.innerHTML = '<button type="button" class="menu-item active" data-directory-mode="students"><i data-lucide="users"></i>Students</button><button type="button" class="menu-item" data-directory-mode="teachers"><i data-lucide="user-round"></i>Teachers</button>';
        document.getElementById('dashboard-breadcrumb').hidden = true;
        document.getElementById('admin-header-title').hidden = false;
        document.getElementById('admin-header-tools').hidden = false;
        document.querySelectorAll('.menu-item').forEach(item => item.classList.toggle('active', item.dataset.directoryMode === 'students'));
        document.getElementById('header-user-name').textContent = user.username || 'Administrator';
        document.getElementById('header-user-role').textContent = 'Admin';
        document.getElementById('user-avatar').textContent = (user.username || 'A').split(/[\s._-]+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
        document.querySelector('.welcome-row').hidden = true;
        document.querySelector('.dashboard-cards').hidden = true;
        document.querySelector('.dashboard-grid').hidden = true;
        document.getElementById('low-attendance-section').hidden = true;
        document.getElementById('loading-indicator').hidden = true;
        const directory = document.getElementById('admin-directory');
        directory.hidden = false;

        const results = await Promise.allSettled([
            Api.get('/api/students'),
            Api.get('/api/courses'),
            Api.get('/api/enrollments'),
            Api.get('/api/users'),
            Api.get('/api/attendance')
        ]);
        const labels = ['students', 'courses', 'enrollments', 'users', 'attendance'];
        const values = {};
        results.forEach((r, index) => { if (r.status === 'fulfilled' && Array.isArray(r.value)) values[labels[index]] = r.value; });
        if (!values.students) {
            UI.showError(`Could not load the student directory: ${results[0].reason?.message || 'unexpected response'}`);
            document.getElementById('directory-count').textContent = 'Student records are unavailable.';
            return;
        }
        this.students = values.students;
        this.teachers = (values.users || []).filter(item => item.role === 'TEACHER');
        this.attendanceRecords = values.attendance || [];
        (values.courses || []).forEach(course => this.coursesById.set(course.id, course));
        (values.enrollments || []).forEach(enrollment => {
            const list = this.enrollmentsByStudent.get(enrollment.studentId) || [];
            list.push(enrollment);
            this.enrollmentsByStudent.set(enrollment.studentId, list);
        });
        if (!values.courses || !values.enrollments) {
            UI.showToast('Student records loaded; some course details are unavailable.', 'warning');
        }
        this.renderDirectory();
        this.bindDirectoryControls();
        nav.querySelectorAll('[data-directory-mode]').forEach(button => button.addEventListener('click', () => this.switchDirectory(button.dataset.directoryMode)));
        if (this.students.length) this.selectStudent(this.students[0].id);
        if (window.lucide) lucide.createIcons();
    }

    static renderDirectory(filter = '') {
        if (this.directoryMode === 'teachers') return this.renderTeachers(filter);
        const term = filter.trim().toLocaleLowerCase();
        const filtered = this.students.filter(student => `${student.name} ${student.email} ${student.phoneNumber}`.toLocaleLowerCase().includes(term));
        const list = document.getElementById('directory-students');
        list.innerHTML = filtered.map(student => {
            const enrollment = this.enrollmentsByStudent.get(student.id)?.[0];
            const course = enrollment ? this.coursesById.get(enrollment.courseId) : null;
            const subtitle = course ? `${course.code} ${course.name}` : (student.email || 'No linked course');
            return `<button type="button" class="directory-student${this.selectedStudent?.id === student.id ? ' selected' : ''}" data-student-id="${student.id}"><span><strong>${UI.escapeHtml(student.name)}</strong><small>${UI.escapeHtml(subtitle)}</small></span><span class="directory-row-actions"><span class="directory-row-delete" role="button" tabindex="0" aria-label="Delete ${UI.escapeHtml(student.name)}" data-delete-student="${student.id}"><i data-lucide="trash-2"></i></span><i data-lucide="chevron-right"></i></span></button>`;
        }).join('');
        document.getElementById('directory-empty').hidden = filtered.length > 0;
        document.getElementById('directory-count').textContent = `${this.students.length} registered ${this.students.length === 1 ? 'student' : 'students'} · Select to view profile`;
        if (window.lucide) lucide.createIcons();
    }

    static switchDirectory(mode) {
        this.directoryMode = mode === 'teachers' ? 'teachers' : 'students';
        const teacherMode = this.directoryMode === 'teachers';
        document.querySelectorAll('[data-directory-mode]').forEach(button => button.classList.toggle('active', button.dataset.directoryMode === this.directoryMode));
        document.querySelector('#admin-header-title h1').textContent = teacherMode ? 'Teacher Directory' : 'Student Directory';
        document.querySelector('#admin-header-title p').innerHTML = teacherMode ? 'Admin Panel <span>•</span> Teacher &amp; Course Profile' : 'Admin Panel <span>•</span> Student &amp; Attendance Profile';
        document.getElementById('directory-list-title').textContent = teacherMode ? 'Teachers' : 'Students';
        document.getElementById('directory-search').placeholder = teacherMode ? 'Search teachers…' : 'Search students…';
        document.getElementById('directory-search').setAttribute('aria-label', teacherMode ? 'Search teachers' : 'Search students');
        const add = document.getElementById('add-directory-student');
        add.innerHTML = `<i data-lucide="plus"></i> Add ${teacherMode ? 'Teacher' : 'Student'}`;
        add.setAttribute('aria-label', `Add ${teacherMode ? 'teacher' : 'student'}`);
        this.selectedTeacher = null;
        this.selectedStudent = null;
        this.renderDirectory(document.getElementById('directory-search').value);
        if (teacherMode && this.teachers.length) this.selectTeacher(this.teachers[0].id);
        if (!teacherMode && this.students.length) this.selectStudent(this.students[0].id);
        if (teacherMode && !this.teachers.length) this.showEmptyProfile('No teachers registered', 'Create a teacher account to see the teacher profile here.');
        if (!teacherMode && !this.students.length) this.showEmptyProfile('No students registered', 'Add a student to see their profile here.');
        if (window.lucide) lucide.createIcons();
    }

    static showEmptyProfile(title, message) {
        document.getElementById('selected-profile').innerHTML = `<div class="profile-placeholder"><span><i data-lucide="contact-round"></i></span><h2>${UI.escapeHtml(title)}</h2><p>${UI.escapeHtml(message)}</p></div>`;
        if (window.lucide) lucide.createIcons();
    }

    static renderTeachers(filter = '') {
        const term = filter.trim().toLocaleLowerCase();
        const filtered = this.teachers.filter(teacher => `${teacher.fullName || ''} ${teacher.username} ${teacher.email} ${teacher.employeeId || ''}`.toLocaleLowerCase().includes(term));
        document.getElementById('directory-students').innerHTML = filtered.map(teacher => {
            const courses = [...this.coursesById.values()].filter(course => course.teacherId === teacher.id);
            const label = courses.length ? `${courses[0].code} ${courses[0].name}` : (teacher.email || 'No assigned courses');
            return `<button type="button" class="directory-student${this.selectedTeacher?.id === teacher.id ? ' selected' : ''}" data-teacher-id="${teacher.id}"><span><strong>${UI.escapeHtml(teacher.fullName || teacher.username)}</strong><small>${UI.escapeHtml(label)}</small></span><span class="directory-row-actions"><span class="directory-row-delete" role="button" tabindex="0" aria-label="Delete ${UI.escapeHtml(teacher.fullName || teacher.username)}" data-delete-teacher="${teacher.id}"><i data-lucide="trash-2"></i></span><i data-lucide="chevron-right"></i></span></button>`;
        }).join('');
        document.getElementById('directory-empty').hidden = filtered.length > 0;
        document.getElementById('directory-count').textContent = `${this.teachers.length} registered ${this.teachers.length === 1 ? 'teacher' : 'teachers'} · Select to view profile`;
        if (window.lucide) lucide.createIcons();
    }

    static async selectTeacher(id) {
        const teacher = this.teachers.find(item => item.id === Number(id));
        if (!teacher) return;
        this.selectedTeacher = teacher;
        this.renderTeachers(document.getElementById('directory-search').value);
        const panel = document.getElementById('selected-profile');
        panel.classList.remove('student-profile-panel');
        const assigned = [...this.coursesById.values()].filter(course => course.teacherId === teacher.id);
        const courseIds = new Set(assigned.map(course => course.id));
        const allEnrollments = [...this.enrollmentsByStudent.values()].flat();
        const students = new Set(allEnrollments.filter(row => courseIds.has(row.courseId)).map(row => row.studentId));
        const records = this.attendanceRecords.filter(row => {
            const enrollment = allEnrollments.find(item => item.id === row.enrollmentId);
            return enrollment && courseIds.has(enrollment.courseId);
        });
        const present = records.filter(row => row.status === 'PRESENT').length;
        const initials = (teacher.fullName || teacher.username).split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
        panel.innerHTML = `<div class="profile-title"><h2>Teacher Profile</h2></div><div class="profile-identity"><div class="profile-avatar">${UI.escapeHtml(initials)}</div><div><h3>${UI.escapeHtml(teacher.fullName || teacher.username)}</h3><p>Teacher ID: <strong>${UI.escapeHtml(teacher.employeeId || `T-${teacher.id}`)}</strong></p><p>${UI.escapeHtml(teacher.email)}</p></div></div><div class="profile-details"><div><span>Full Name</span><strong>${UI.escapeHtml(teacher.fullName || teacher.username)}</strong></div><div><span>Username</span><strong>${UI.escapeHtml(teacher.username)}</strong></div><div><span>Department</span><strong>${UI.escapeHtml([...new Set(assigned.map(course => course.departmentName).filter(Boolean))].join(', ') || 'Not assigned')}</strong></div><div><span>Office / Qualification</span><strong>Not recorded in account data</strong></div><div><span>Assigned Courses &amp; Classes</span><strong>${assigned.length ? assigned.map(course => `${UI.escapeHtml(course.code)} ${UI.escapeHtml(course.name)} · Section ${UI.escapeHtml(course.section || '—')}${course.semester ? ` · Semester ${UI.escapeHtml(course.semester)}` : ''}`).join('<br>') : 'No courses assigned'}</strong></div><div><span>Joined</span><strong>Not recorded in account data</strong></div></div><div class="profile-attendance"><div><span>Assigned Courses</span><strong>${assigned.length}</strong><small>Current teaching assignments</small></div><div><span>Total Students</span><strong>${students.size}</strong><small>Across assigned courses</small></div><div><span>Present Records</span><strong>${present}</strong><small>${records.length} attendance records</small></div></div><div class="profile-actions"><button class="btn btn-secondary" type="button" id="edit-directory-teacher">Edit Profile</button><button class="btn btn-danger-outline" type="button" id="delete-directory-teacher">Delete Teacher</button><button class="btn btn-primary" type="button" id="manage-teacher-courses">Assign Courses</button></div>`;
        document.getElementById('edit-directory-teacher').addEventListener('click', () => this.openTeacherEditor(teacher));
        document.getElementById('manage-teacher-courses').addEventListener('click', () => window.location.href = 'courses.html');
        if (window.lucide) lucide.createIcons();
    }

    static async selectStudent(id) {
        const student = this.students.find(item => item.id === Number(id));
        if (!student) return;
        this.selectedStudent = student;
        this.renderDirectory(document.getElementById('directory-search').value);
        const panel = document.getElementById('selected-profile');
        panel.classList.add('student-profile-panel');
        panel.classList.remove('student-profile-panel');
        panel.innerHTML = '<div class="profile-loading"><span class="loader"></span> Loading profile and attendance…</div>';
        try {
            const summary = await Api.get(`/api/attendance/student/${student.id}`);
            const enrollments = this.enrollmentsByStudent.get(student.id) || [];
            const courseNames = enrollments.map(e => this.coursesById.get(e.courseId)).filter(Boolean).map(course => `${course.code} ${course.name}`);
            const dateOfBirth = student.dateOfBirth ? new Date(`${student.dateOfBirth}T00:00:00`) : null;
            const age = dateOfBirth ? Math.max(0, new Date().getFullYear() - dateOfBirth.getFullYear() - ((new Date().getMonth() < dateOfBirth.getMonth() || (new Date().getMonth() === dateOfBirth.getMonth() && new Date().getDate() < dateOfBirth.getDate())) ? 1 : 0)) : null;
            const dobText = dateOfBirth ? new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'long', day: 'numeric' }).format(dateOfBirth) : 'Not recorded';
            const initials = student.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
            panel.innerHTML = `<div class="profile-title"><h2>Student Profile</h2></div><div class="profile-identity"><div class="profile-avatar">${UI.escapeHtml(initials || 'S')}</div><div><h3>${UI.escapeHtml(student.name)}</h3><p>Student ID: <strong>${UI.escapeHtml(student.studentCode || `STU-${student.id}`)}</strong></p><p class="student-active-status"><span></span>Status: Active Student</p></div></div><div class="profile-details"><div><span>Full Name</span><strong>${UI.escapeHtml(student.name)}</strong></div><div><span>Age</span><strong>${age === null ? 'Not recorded' : `${age} years`}</strong></div><div><span>Course</span><strong>${courseNames.length ? courseNames.map(UI.escapeHtml).join('<br>') : 'No course enrollment'}</strong></div><div><span>Date of Birth</span><strong>${UI.escapeHtml(dobText)}</strong></div><div><span>Class / Semester</span><strong>${enrollments.map(e => this.coursesById.get(e.courseId)).filter(Boolean).map(course => `Section ${UI.escapeHtml(course.section || '—')}${course.semester ? ` · Semester ${UI.escapeHtml(course.semester)}` : ''}`).join('<br>') || 'Not assigned'}</strong></div><div><span>Email / Phone</span><strong>${UI.escapeHtml(student.email || 'Not provided')} · ${UI.escapeHtml(student.phoneNumber || 'Phone not provided')}</strong></div></div><div class="profile-attendance"><div><span>Present</span><strong class="metric-present">${summary.present}</strong><small>${summary.totalClasses} recorded classes</small></div><div><span>Absent</span><strong class="metric-absent">${summary.absent}</strong><small>Recorded absences</small></div><div><span>Attendance Rate</span><strong class="metric-rate">${Number(summary.percentage).toFixed(1)}%</strong><small>Overall</small></div></div><div class="profile-actions"><button class="btn btn-secondary" type="button" id="edit-directory-student">Edit Profile</button><button class="btn btn-danger-outline" type="button" id="delete-directory-student">Delete Student</button><button class="btn btn-primary" type="button" id="view-directory-history">View Detailed History</button></div>`;
            document.getElementById('edit-directory-student').addEventListener('click', () => this.openStudentEditor(student));
            document.getElementById('delete-directory-student').addEventListener('click', () => this.deleteStudent(student));
            document.getElementById('view-directory-history').addEventListener('click', () => this.showAttendanceHistory(student));
        } catch (error) {
            panel.innerHTML = `<div class="profile-title"><h2>Student Profile</h2></div><div class="profile-identity"><div class="profile-avatar">${UI.escapeHtml(student.name.slice(0, 2).toUpperCase())}</div><div><h3>${UI.escapeHtml(student.name)}</h3><p>Student ID: <strong>${student.id}</strong></p></div></div><div class="profile-details"><div><span>Email</span><strong>${UI.escapeHtml(student.email || 'Not provided')}</strong></div><div><span>Phone</span><strong>${UI.escapeHtml(student.phoneNumber || 'Not provided')}</strong></div><div><span>Address</span><strong>${UI.escapeHtml(student.address || 'Not provided')}</strong></div></div><div class="profile-data-error">Attendance summary unavailable: ${UI.escapeHtml(error.message)}</div><div class="profile-actions"><button class="btn btn-secondary" type="button" id="edit-directory-student">Edit Profile</button></div>`;
            document.getElementById('edit-directory-student').addEventListener('click', () => this.openStudentEditor(student));
        }
    }

    static bindDirectoryControls() {
        document.getElementById('directory-search').addEventListener('input', event => this.renderDirectory(event.target.value));
        document.getElementById('directory-students').addEventListener('click', event => {
            const deleteStudentButton = event.target.closest('[data-delete-student]');
            if (deleteStudentButton) {
                event.stopPropagation();
                const student = this.students.find(item => item.id === Number(deleteStudentButton.dataset.deleteStudent));
                if (student) this.deleteStudent(student);
                return;
            }
            const deleteTeacherButton = event.target.closest('[data-delete-teacher]');
            if (deleteTeacherButton) {
                event.stopPropagation();
                const teacher = this.teachers.find(item => item.id === Number(deleteTeacherButton.dataset.deleteTeacher));
                if (teacher) this.deleteTeacher(teacher);
                return;
            }
            const button = event.target.closest('[data-student-id]');
            if (button) this.selectStudent(button.dataset.studentId);
            const teacherButton = event.target.closest('[data-teacher-id]');
            if (teacherButton) this.selectTeacher(teacherButton.dataset.teacherId);
        });
        const modal = document.getElementById('directory-student-modal');
        const close = () => modal.classList.remove('show');
        document.getElementById('add-directory-student').addEventListener('click', () => this.directoryMode === 'teachers' ? this.openTeacherEditor(null) : this.openStudentEditor(null));
        document.getElementById('directory-modal-close').addEventListener('click', close);
        document.getElementById('directory-modal-cancel').addEventListener('click', close);
        document.getElementById('directory-student-form').addEventListener('submit', async event => {
            event.preventDefault();
            UI.clearError('directory-modal-error');
            const id = document.getElementById('directory-student-id').value;
            const isNew = !id;
            const payload = { name: document.getElementById('directory-name').value.trim(), username: document.getElementById('directory-username').value.trim(), email: document.getElementById('directory-email').value.trim(), phoneNumber: document.getElementById('directory-phone').value.trim(), address: document.getElementById('directory-address').value.trim(), dateOfBirth: document.getElementById('directory-dob').value || null, tempPassword: document.getElementById('directory-temp-password').value || null, activationRequired: isNew && !!document.getElementById('directory-temp-password').value };
            UI.showLoading('directory-student-save');
            try {
                const saved = id ? await Api.put(`/api/students/${id}`, payload) : await Api.post('/api/students', payload);
                UI.showToast(id ? 'Student profile updated.' : 'Student added.');
                close();
                const response = await Api.get('/api/students');
                this.students = response;
                this.renderDirectory(document.getElementById('directory-search').value);
                await this.selectStudent(saved.id);
            } catch (error) { UI.showError(error.message, 'directory-modal-error'); }
            finally { UI.hideLoading('directory-student-save'); }
        });
        const historyModal = document.getElementById('directory-history-modal');
        const closeHistory = () => historyModal.classList.remove('show');
        document.getElementById('directory-history-close').addEventListener('click', closeHistory);
        document.getElementById('directory-history-dismiss').addEventListener('click', closeHistory);
        document.getElementById('directory-history-delete')?.addEventListener('click', async () => {
            if (confirm('Are you sure you want to delete this student\'s attendance history?')) {
                UI.showLoading('directory-history-delete');
                try {
                    await Api.delete(`/api/attendance/student/${student.id}/history`);
                    UI.showToast('Attendance history deleted successfully');
                    historyModal.classList.remove('show');
                } catch (error) {
                    UI.showToast(error.message, 'error');
                } finally {
                    UI.hideLoading('directory-history-delete');
                }
            }
        });
        const teacherModal = document.getElementById('directory-teacher-modal');
        const closeTeacher = () => teacherModal.classList.remove('show');
        document.getElementById('directory-teacher-close').addEventListener('click', closeTeacher);
        document.getElementById('directory-teacher-cancel').addEventListener('click', closeTeacher);
        document.getElementById('directory-teacher-form').addEventListener('submit', event => this.saveTeacher(event, closeTeacher));
        [modal, historyModal, teacherModal].forEach(layer => layer.addEventListener('click', event => { if (event.target === layer) layer.classList.remove('show'); }));
    }

    static async deleteStudent(student) {
        if (!window.confirm(`Delete ${student.name}? This cannot be undone.`)) return;
        try {
            await Api.delete(`/api/students/${student.id}`);
            this.students = this.students.filter(item => item.id !== student.id);
            this.selectedStudent = null;
            this.renderDirectory(document.getElementById('directory-search').value);
            document.getElementById('selected-profile').innerHTML = '<div class="profile-placeholder"><span><i data-lucide="contact-round"></i></span><h2>Student deleted</h2><p>Select another student to view their profile.</p></div>';
            UI.showToast('Student deleted.');
            if (window.lucide) lucide.createIcons();
        } catch (error) { UI.showToast(`Could not delete student: ${error.message}`, 'error'); }
    }

    static openTeacherEditor(teacher) {
        const form = document.getElementById('directory-teacher-form');
        form.reset();
        document.getElementById('directory-teacher-id')?.remove();
        const idField = document.createElement('input'); idField.type = 'hidden'; idField.id = 'directory-teacher-id'; idField.value = teacher?.id || ''; form.append(idField);
        document.getElementById('directory-teacher-modal-title').textContent = teacher ? 'Edit teacher' : 'Add teacher';
        document.getElementById('teacher-full-name').value = teacher?.fullName || '';
        document.getElementById('teacher-username').value = teacher?.username || '';
        document.getElementById('teacher-email').value = teacher?.email || '';
        document.getElementById('teacher-employee-id').value = teacher?.employeeId || '';
        const password = document.getElementById('teacher-temp-password');
        password.required = !teacher;
        password.value = '';
        password.closest('.form-group').hidden = !!teacher;
        document.getElementById('directory-teacher-modal').classList.add('show');
    }

    static async saveTeacher(event, closeModal) {
        event.preventDefault();
        const id = document.getElementById('directory-teacher-id').value;
        const payload = { fullName: document.getElementById('teacher-full-name').value.trim(), username: document.getElementById('teacher-username').value.trim(), email: document.getElementById('teacher-email').value.trim(), employeeId: document.getElementById('teacher-employee-id').value.trim(), role: 'TEACHER' };
        if (!id) { payload.password = document.getElementById('teacher-temp-password').value; payload.activationRequired = true; }
        UI.clearError('directory-teacher-error');
        try {
            const saved = id ? await Api.put(`/api/users/${id}`, payload) : await Api.post('/api/users', payload);
            this.teachers = this.teachers.filter(item => item.id !== saved.id).concat(saved).sort((a, b) => (a.fullName || a.username).localeCompare(b.fullName || b.username));
            closeModal();
            this.renderTeachers(document.getElementById('directory-search').value);
            await this.selectTeacher(saved.id);
            UI.showToast(id ? 'Teacher profile updated.' : 'Teacher account created.');
        } catch (error) { UI.showError(error.message, 'directory-teacher-error'); }
    }

    static async deleteTeacher(teacher) {
        if (!window.confirm(`Delete ${teacher.fullName || teacher.username}? This cannot be undone.`)) return;
        try {
            await Api.delete(`/api/users/${teacher.id}`);
            this.teachers = this.teachers.filter(item => item.id !== teacher.id);
            this.selectedTeacher = null;
            this.renderTeachers(document.getElementById('directory-search').value);
            document.getElementById('selected-profile').innerHTML = '<div class="profile-placeholder"><span><i data-lucide="user-round"></i></span><h2>Teacher deleted</h2><p>Select another teacher to view their profile.</p></div>';
            UI.showToast('Teacher deleted.');
            if (window.lucide) lucide.createIcons();
        } catch (error) { UI.showToast(`Could not delete teacher: ${error.message}`, 'error'); }
    }

    static openStudentEditor(student) {
        const form = document.getElementById('directory-student-form');
        form.reset();
        document.getElementById('directory-student-id').value = student?.id || '';
        document.getElementById('directory-modal-title').textContent = student ? 'Edit student profile' : 'Add student';
        document.getElementById('directory-name').value = student?.name || '';
        document.getElementById('directory-username').value = student?.username || '';
        document.getElementById('directory-email').value = student?.email || '';
        document.getElementById('directory-phone').value = student?.phoneNumber || '';
        document.getElementById('directory-address').value = student?.address || '';
        document.getElementById('directory-dob').value = student?.dateOfBirth || '';
        document.getElementById('directory-temp-password').value = student?.tempPassword || '';
        const isNew = !student?.id;
        document.getElementById('directory-temp-password').disabled = !isNew;
        document.getElementById('directory-temp-password').required = isNew;
        UI.clearError('directory-modal-error');
        document.getElementById('directory-student-modal').classList.add('show');
    }

    static async showAttendanceHistory(student) {
        const modal = document.getElementById('directory-history-modal');
        const content = document.getElementById('directory-history-content');
        document.getElementById('directory-history-title').textContent = `${student.name} · Attendance History`;
        content.innerHTML = '<div class="profile-loading"><span class="loader"></span> Loading history…</div>';
        modal.classList.add('show');
        try {
            const rows = await Api.get(`/api/attendance/student/${student.id}/history`);
            const hasRows = rows.length;
            content.innerHTML = hasRows ? `<div class="table-container history-table"><table><thead><tr><th>Date</th><th>Course</th><th>Status</th></tr></thead><tbody>${rows.map(row => `<tr><td>${UI.escapeHtml(row.attendanceDate)}</td><td>${UI.escapeHtml(row.courseName || 'Course')}</td><td><span class="attendance-pill ${String(row.status).toLowerCase()}">${UI.escapeHtml(row.status)}</span></td></tr>`).join('')}</tbody></table></div>` : '<div class="directory-empty">No attendance records have been recorded for this student.</div>';
            const footer = modal.querySelector('.modal-footer');
            if (footer) {
                const existingDismiss = footer.querySelector('#directory-history-dismiss');
                if (existingDismiss && !document.getElementById('directory-history-delete')) {
                    const deleteBtn = document.createElement('button');
                    deleteBtn.id = 'directory-history-delete';
                    deleteBtn.className = 'btn btn-secondary';
                    deleteBtn.type = 'button';
                    deleteBtn.style.marginLeft = '8px';
                    deleteBtn.textContent = 'Delete History';
                    existingDismiss.parentNode.insertBefore(deleteBtn, existingDismiss.nextSibling);
                }
            }
        } catch (error) { content.innerHTML = `<div class="profile-data-error">Could not load attendance history: ${UI.escapeHtml(error.message)}</div>`; }
    }

    static async load() {
        const role = Auth.getUser()?.role;
        const requests = role === 'ADMIN'
            ? [['students', '/api/students'], ['departments', '/api/departments'], ['courses', '/api/courses'], ['users', '/api/users'], ['enrollments', '/api/enrollments'], ['attendance', '/api/attendance']]
            : [['courses', '/api/courses'], ['students', '/api/students'], ['enrollments', '/api/enrollments'], ['attendance', '/api/attendance']];
        const results = await Promise.allSettled(requests.map(([, endpoint]) => Api.get(endpoint)));
        const data = {};
        const failed = [];
        results.forEach((result, index) => {
            const key = requests[index][0];
            if (result.status === 'fulfilled' && Array.isArray(result.value)) data[key] = result.value;
            else { failed.push(key); data[key] = null; }
        });
        const cards = role === 'ADMIN'
            ? [['Students', 'students', 'users', 'blue'], ['Departments', 'departments', 'building-2', 'green'], ['Courses', 'courses', 'book-open', 'purple'], ['User accounts', 'users', 'shield-check', 'orange']]
            : [['Your courses', 'courses', 'book-open', 'blue'], ['Students', 'students', 'users', 'green'], ['Enrollments', 'enrollments', 'user-round-check', 'purple'], ['Attendance records', 'attendance', 'clipboard-check', 'orange']];
        document.getElementById('dashboard-stats').innerHTML = cards.map(([label, key, icon, color]) => this.statCard(label, data[key]?.length, icon, color)).join('');
        document.getElementById('loading-indicator').hidden = true;
        document.getElementById('dashboard-stats').hidden = false;
        document.getElementById('error-container').hidden = false;
        if (failed.length) UI.showError(`Some live data could not be loaded (${failed.join(', ')}). Counts are shown as unavailable until access or connection is restored.`);
        this.renderAttendance(data.attendance);
        await this.loadLowAttendance();
        if (window.lucide) lucide.createIcons();
    }

    static statCard(label, value, icon, color) {
        return `<article class="stat-card"><span class="stat-icon ${color}"><i data-lucide="${icon}"></i></span><div class="stat-info"><span class="stat-label">${label}</span><strong class="stat-value">${value == null ? '—' : value}</strong><span class="stat-caption">${value == null ? 'Unavailable' : 'Current records'}</span></div></article>`;
    }

    static renderAttendance(rows) {
        const canvas = document.getElementById('attendanceChart');
        const empty = document.getElementById('chart-empty');
        if (!Array.isArray(rows) || rows.length === 0) { canvas.hidden = true; empty.hidden = false; return; }
        const count = status => rows.filter(row => String(row.status).toUpperCase() === status).length;
        if (!window.Chart) { empty.hidden = false; empty.textContent = 'Chart library could not be loaded.'; canvas.hidden = true; return; }
        new Chart(canvas, { type: 'doughnut', data: { labels: ['Present', 'Absent', 'Late'], datasets: [{ data: [count('PRESENT'), count('ABSENT'), count('LATE')], backgroundColor: ['#1b9b79', '#e66b70', '#e5a43b'], borderWidth: 0, hoverOffset: 5 }] }, options: { responsive: true, maintainAspectRatio: false, cutout: '72%', plugins: { legend: { display: false }, tooltip: { padding: 12 } } } });
    }

    static async loadLowAttendance() {
        const section = document.getElementById('low-attendance-section');
        if (Auth.getUser()?.role !== 'ADMIN') { section.hidden = true; return; }
        try {
            const rows = await Api.get('/api/attendance/students/below-threshold?threshold=75');
            const body = document.getElementById('low-attendance-tbody');
            if (!rows.length) { document.getElementById('low-attendance-empty').hidden = false; return; }
            body.innerHTML = rows.map(row => `<tr><td><strong>${UI.escapeHtml(row.studentName || `Student ${row.studentId}`)}</strong><small class="cell-subtitle">ID ${UI.escapeHtml(row.studentId)}</small></td><td>${row.totalClasses} classes</td><td><span class="attendance-pill">${Number(row.attendancePercentage).toFixed(1)}%</span></td></tr>`).join('');
        } catch (error) {
            document.getElementById('low-attendance-empty').hidden = false;
            document.getElementById('low-attendance-empty').textContent = `Attendance follow-up is unavailable: ${error.message}`;
        }
    }

    static renderQuickLinks(role) {
        const links = role === 'ADMIN'
            ? [['Add student', 'students.html', 'user-round-plus'], ['Create course', 'courses.html', 'book-plus'], ['Manage departments', 'departments.html', 'landmark'], ['Review reports', 'reports.html', 'chart-no-axes-column-increasing']]
            : [['Take attendance', 'attendance.html', 'clipboard-check'], ['View courses', 'courses.html', 'book-open'], ['Student directory', 'students.html', 'users'], ['Review reports', 'reports.html', 'chart-no-axes-column-increasing']];
        document.getElementById('quick-links').innerHTML = links.map(([label, href, icon]) => `<a class="quick-link" href="${href}"><span><i data-lucide="${icon}"></i></span><strong>${label}</strong><i class="quick-arrow" data-lucide="arrow-up-right"></i></a>`).join('');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    Router.init();
    const toggle = document.getElementById('mobile-toggle');
    toggle?.addEventListener('click', () => document.getElementById('sidebar')?.classList.toggle('open'));
    Dashboard.init();
});
