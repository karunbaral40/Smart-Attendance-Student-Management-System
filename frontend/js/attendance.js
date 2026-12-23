class Attendance {
    static enrollments = [];
    static students = [];
    static courses = [];
    static activeSession = null;
    static scanner = null;

    static async init() {
        if (!Auth.isAuthenticated()) { window.location.href = 'login.html'; return; }
        const privileged = Auth.hasRole('ADMIN') || Auth.hasRole('TEACHER');
        if (privileged) {
            document.querySelectorAll('.admin-teacher-only').forEach(el => el.style.display = '');
            this.setupEventListeners();
            await this.loadDependencies();
        } else if (!Auth.hasRole('STUDENT')) { window.location.replace('dashboard.html'); return; }
        this.setupQrWorkflow();
        document.getElementById('btn-filter').addEventListener('click', () => this.loadAttendance());
        await this.loadAttendance();
    }

    static async loadDependencies() {
        try {
            [this.students, this.courses, this.enrollments] = await Promise.all([Api.get('/api/students'), Api.get('/api/courses'), Api.get('/api/enrollments')]);
            const students = new Map(this.students.map(s => [s.id, `${s.firstName} ${s.lastName}`.trim()]));
            const courses = new Map(this.courses.map(c => [c.id, c.title]));
            const enrollmentSelect = document.getElementById('att-enrollment');
            this.enrollments.forEach(e => enrollmentSelect.insertAdjacentHTML('beforeend', `<option value="${e.id}">${UI.escapeHtml(students.get(e.studentId) || `Student ${e.studentId}`)} · ${UI.escapeHtml(courses.get(e.courseId) || `Course ${e.courseId}`)}</option>`));
            const filter = document.getElementById('filter-course');
            this.courses.forEach(c => filter.insertAdjacentHTML('beforeend', `<option value="${c.id}">${UI.escapeHtml(c.title)}</option>`));
            const qrCourse = document.getElementById('qr-course');
            const me = Auth.getUser();
            this.courses.filter(c => !c.teacherId || c.teacherId === me?.id || Auth.hasRole('ADMIN')).forEach(c => qrCourse?.insertAdjacentHTML('beforeend', `<option value="${c.id}">${UI.escapeHtml(c.code || '')} ${UI.escapeHtml(c.name || c.title || '')} · ${UI.escapeHtml(c.section || '')}</option>`));
            document.getElementById('att-date').valueAsDate = new Date();
        } catch (error) { UI.showError(`Could not load attendance form options: ${error.message}`); }
    }

    static setupQrWorkflow() {
        const panel = document.getElementById('qr-attendance-panel');
        if (!panel) return;
        panel.style.display = 'block';
        if (Auth.hasRole('TEACHER')) {
            document.getElementById('qr-teacher-controls').style.display = 'block';
            document.getElementById('qr-start').addEventListener('click', async () => {
                const courseId = Number(document.getElementById('qr-course').value);
                if (!courseId) return UI.showToast('Choose an assigned course first.', 'error');
                try {
                    const session = await Api.post('/api/attendance/sessions', { courseId, title: 'Class attendance', durationMinutes: Number(document.getElementById('qr-duration').value) });
                    this.activeSession = session;
                    document.getElementById('qr-session-info').hidden = false;
                    document.getElementById('qr-session-description').textContent = `${session.courseName} · Section ${session.section || '—'} · ${session.sessionDate} · Expires ${new Date(session.expiresAt).toLocaleTimeString()}`;
                    const target = document.getElementById('qr-code'); target.replaceChildren();
                    new QRCode(target, { text: session.token, width: 190, height: 190, correctLevel: QRCode.CorrectLevel.H });
                    this.pollSession();
                } catch (error) { UI.showToast(error.message, 'error'); }
            });
            document.getElementById('qr-end').addEventListener('click', async () => {
                if (!this.activeSession) return;
                try { await Api.put(`/api/attendance/sessions/${this.activeSession.id}/end`, {}); this.activeSession = null; document.getElementById('qr-session-description').textContent = 'Session ended.'; }
                catch (error) { UI.showToast(error.message, 'error'); }
            });
        } else if (Auth.hasRole('STUDENT')) {
            document.getElementById('qr-student-controls').style.display = 'block';
            const mark = async raw => {
                let token = raw.trim();
                try { if (token.startsWith('{')) token = JSON.parse(token).token; } catch (_) { }
                try { const result = await Api.post('/api/attendance/sessions/verify', { token }); document.getElementById('qr-result').textContent = `${result.message} · ${result.course}`; if (this.scanner) await this.scanner.stop(); }
                catch (error) { document.getElementById('qr-result').textContent = error.message; }
            };
            document.getElementById('qr-token-submit').addEventListener('click', () => mark(document.getElementById('qr-token-input').value));
            document.getElementById('qr-scan-start').addEventListener('click', async () => {
                if (!window.Html5Qrcode) return UI.showToast('Camera scanner is unavailable. Paste the QR token instead.', 'error');
                try { this.scanner = new Html5Qrcode('qr-reader'); await this.scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: 220 }, mark, () => {}); document.getElementById('qr-scan-stop').style.display = ''; }
                catch (error) { document.getElementById('qr-result').textContent = `Camera unavailable: ${error}`; }
            });
            document.getElementById('qr-scan-stop').addEventListener('click', async () => { if (this.scanner) await this.scanner.stop(); });
        }
    }

    static pollSession() {
        const current = this.activeSession;
        if (!current) return;
        Api.get(`/api/attendance/sessions/${current.id}/summary`).then(data => {
            if (this.activeSession?.id !== current.id) return;
            document.getElementById('qr-live-count').textContent = `Live attendance: ${data.present} of ${data.roster} students present`;
            if (!data.active) { document.getElementById('qr-session-description').textContent += ' · Expired'; this.activeSession = null; return; }
            setTimeout(() => this.pollSession(), 3000);
        }).catch(() => setTimeout(() => this.pollSession(), 5000));
    }

    static async loadAttendance() {
        const table = document.getElementById('attendance-table');
        const body = document.getElementById('attendance-tbody');
        const empty = document.getElementById('empty-state');
        const loader = document.getElementById('loading-indicator');
        loader.style.display = 'block'; table.style.display = 'none'; empty.style.display = 'none'; UI.clearError();
        try {
            let rows;
            if (Auth.hasRole('STUDENT')) {
                const own = await Api.get('/api/attendance/me');
                rows = (own.history || []).map((r, i) => ({ id: i + 1, enrollmentId: null, attendanceDate: r.attendanceDate, status: r.status, courseName: r.courseName }));
            } else {
                rows = await Api.get('/api/attendance');
                const courseById = new Map(this.courses.map(c => [c.id, c.title]));
                const studentById = new Map(this.students.map(s => [s.id, `${s.firstName} ${s.lastName}`.trim()]));
                const enrollmentById = new Map(this.enrollments.map(e => [e.id, e]));
                rows = rows.map(row => {
                    const enrollment = enrollmentById.get(row.enrollmentId);
                    return { ...row, studentName: enrollment ? studentById.get(enrollment.studentId) : null, courseName: enrollment ? courseById.get(enrollment.courseId) : null, courseId: enrollment?.courseId };
                });
                const courseId = document.getElementById('filter-course').value;
                const date = document.getElementById('filter-date').value;
                if (courseId) rows = rows.filter(row => String(row.courseId) === courseId);
                if (date) rows = rows.filter(row => row.attendanceDate === date);
            }
            body.innerHTML = rows.map(row => `<tr><td>${row.id ?? '—'}</td><td>${UI.escapeHtml(row.studentName || '—')}</td><td>${UI.escapeHtml(row.courseName || '—')}</td><td>${UI.escapeHtml(row.attendanceDate || '—')}</td><td><span class="badge ${String(row.status).toLowerCase()}">${UI.escapeHtml(row.status)}</span></td>${Auth.hasRole('STUDENT') ? '' : `<td class="action-btns"><button class="btn btn-secondary btn-icon delete-btn" data-id="${row.id}" title="Delete"><i data-lucide="trash-2"></i></button></td>`}</tr>`).join('');
            table.style.display = rows.length ? 'table' : 'none'; empty.style.display = rows.length ? 'none' : 'block';
            if (window.lucide) lucide.createIcons();
            if (!Auth.hasRole('STUDENT')) this.attachDeleteListeners();
        } catch (error) { UI.showError(`Failed to load attendance records: ${error.message}`); }
        finally { loader.style.display = 'none'; }
    }

    static setupEventListeners() {
        const modal = document.getElementById('attendance-modal');
        const deleteModal = document.getElementById('delete-modal');
        document.getElementById('btn-mark-attendance').addEventListener('click', () => { document.getElementById('attendance-form').reset(); document.getElementById('attendance-id').value = ''; document.getElementById('att-date').valueAsDate = new Date(); modal.classList.add('show'); });
        const close = () => modal.classList.remove('show');
        document.getElementById('close-modal').addEventListener('click', close); document.getElementById('cancel-modal').addEventListener('click', close);
        const closeDelete = () => deleteModal.classList.remove('show');
        document.getElementById('close-delete-modal').addEventListener('click', closeDelete); document.getElementById('cancel-delete-modal').addEventListener('click', closeDelete);
        document.getElementById('attendance-form').addEventListener('submit', async event => {
            event.preventDefault(); UI.clearError('modal-error');
            const payload = { enrollmentId: Number(document.getElementById('att-enrollment').value), attendanceDate: document.getElementById('att-date').value, status: document.getElementById('att-status').value };
            UI.showLoading('save-attendance');
            try { await Api.post('/api/attendance', payload); UI.showToast('Attendance recorded'); close(); await this.loadAttendance(); }
            catch (error) { UI.showError(error.message, 'modal-error'); }
            finally { UI.hideLoading('save-attendance'); }
        });
        document.getElementById('confirm-delete').addEventListener('click', async () => {
            UI.showLoading('confirm-delete');
            try { await Api.delete(`/api/attendance/${document.getElementById('delete-id').value}`); UI.showToast('Attendance record deleted'); closeDelete(); await this.loadAttendance(); }
            catch (error) { UI.showToast(error.message, 'error'); }
            finally { UI.hideLoading('confirm-delete'); }
        });
    }

    static attachDeleteListeners() {
        document.querySelectorAll('.delete-btn').forEach(button => button.addEventListener('click', () => { document.getElementById('delete-id').value = button.dataset.id; document.getElementById('delete-modal').classList.add('show'); }));
    }
}
