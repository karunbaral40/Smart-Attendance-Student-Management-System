class Attendance {
    static async init() {
        if (!Auth.isAuthenticated()) {
            window.location.href = 'login.html';
            return;
        }

        const isPrivileged = Auth.hasRole('ADMIN') || Auth.hasRole('TEACHER');
        if (isPrivileged) {
            document.querySelectorAll('.admin-teacher-only').forEach(el => el.style.display = '');
            this.setupEventListeners();
            await this.loadDependencies();
        }

        document.getElementById('btn-filter').addEventListener('click', () => this.loadAttendance());

        this.loadAttendance();
    }

    static async loadDependencies() {
        try {
            const [students, courses] = await Promise.all([
                Api.get('/api/students'),
                Api.get('/api/courses')
            ]);
            
            const studentSelect = document.getElementById('att-student');
            students.forEach(s => {
                studentSelect.innerHTML += `<option value="${s.id}">${s.firstName} ${s.lastName}</option>`;
            });

            const courseSelect = document.getElementById('att-course');
            const filterCourse = document.getElementById('filter-course');
            courses.forEach(c => {
                const opt = `<option value="${c.id}">${c.title}</option>`;
                courseSelect.innerHTML += opt;
                filterCourse.innerHTML += opt;
            });

            // Set default date to today
            document.getElementById('att-date').valueAsDate = new Date();
        } catch (error) {
            UI.showToast('Failed to load form dependencies', 'error');
        }
    }

    static async loadAttendance() {
        const table = document.getElementById('attendance-table');
        const tbody = document.getElementById('attendance-tbody');
        const emptyState = document.getElementById('empty-state');
        const loader = document.getElementById('loading-indicator');
        const isPrivileged = Auth.hasRole('ADMIN') || Auth.hasRole('TEACHER');
        
        loader.style.display = 'block';
        table.style.display = 'none';
        emptyState.style.display = 'none';
        UI.clearError();

        try {
            let endpoint = '/api/attendance';
            
            // Note: In real app, we'd use query params for filtering if supported.
            // Example: /api/attendance?courseId=1&date=2023-10-10
            // Since backend support is unknown, we will fetch all and filter on frontend for demo.
            
            let data = await Api.get(endpoint);
            
            if (isPrivileged) {
                const courseFilter = document.getElementById('filter-course').value;
                const dateFilter = document.getElementById('filter-date').value;
                
                if (courseFilter) {
                    data = data.filter(a => a.course && a.course.id == courseFilter);
                }
                if (dateFilter) {
                    data = data.filter(a => a.date.startsWith(dateFilter));
                }
            } else {
                // STUDENT: only show own attendance. Assuming backend does this, but just in case:
                // Actually, backend MUST secure this. For frontend realism, we just display what we get.
            }

            if (data && data.length > 0) {
                tbody.innerHTML = '';
                data.forEach(att => {
                    const tr = document.createElement('tr');
                    const badgeClass = att.status.toLowerCase();
                    
                    let html = `
                        <td>${att.id}</td>
                        <td>${att.student ? (att.student.firstName + ' ' + att.student.lastName) : '-'}</td>
                        <td>${att.course ? att.course.title : '-'}</td>
                        <td>${new Date(att.date).toLocaleDateString()}</td>
                        <td><span class="badge ${badgeClass}">${att.status}</span></td>
                    `;
                    
                    if (isPrivileged) {
                        html += `
                            <td class="action-btns">
                                <button class="btn btn-secondary btn-icon edit-btn" 
                                    data-id="${att.id}"
                                    data-student="${att.student ? att.student.id : ''}"
                                    data-course="${att.course ? att.course.id : ''}"
                                    data-date="${att.date.split('T')[0]}"
                                    data-status="${att.status}"
                                    title="Edit">
                                    <i data-lucide="edit-2" style="width: 16px; height: 16px;"></i>
                                </button>
                                <button class="btn btn-secondary btn-icon delete-btn" data-id="${att.id}" title="Delete" style="color: var(--danger);">
                                    <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
                                </button>
                            </td>
                        `;
                    }
                    tr.innerHTML = html;
                    tbody.appendChild(tr);
                });
                
                table.style.display = 'table';
                if (window.lucide) {
                    lucide.createIcons();
                }
                if (isPrivileged) this.attachTableListeners();
            } else {
                emptyState.style.display = 'block';
            }
        } catch (error) {
            UI.showError('Failed to load attendance records: ' + error.message);
        } finally {
            loader.style.display = 'none';
        }
    }

    static setupEventListeners() {
        const modal = document.getElementById('attendance-modal');
        const addBtn = document.getElementById('btn-mark-attendance');
        const closeBtn = document.getElementById('close-modal');
        const cancelBtn = document.getElementById('cancel-modal');
        const form = document.getElementById('attendance-form');
        
        const deleteModal = document.getElementById('delete-modal');
        const closeDeleteBtn = document.getElementById('close-delete-modal');
        const cancelDeleteBtn = document.getElementById('cancel-delete-modal');
        const confirmDeleteBtn = document.getElementById('confirm-delete');

        addBtn.addEventListener('click', () => {
            document.getElementById('modal-title').textContent = 'Mark Attendance';
            form.reset();
            document.getElementById('attendance-id').value = '';
            document.getElementById('att-date').valueAsDate = new Date();
            UI.clearError('modal-error');
            modal.classList.add('show');
        });

        const hideModal = () => modal.classList.remove('show');
        closeBtn.addEventListener('click', hideModal);
        cancelBtn.addEventListener('click', hideModal);

        const hideDeleteModal = () => deleteModal.classList.remove('show');
        closeDeleteBtn.addEventListener('click', hideDeleteModal);
        cancelDeleteBtn.addEventListener('click', hideDeleteModal);

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            UI.clearError('modal-error');
            
            const id = document.getElementById('attendance-id').value;
            const payload = {
                studentId: parseInt(document.getElementById('att-student').value),
                courseId: parseInt(document.getElementById('att-course').value),
                date: document.getElementById('att-date').value,
                status: document.getElementById('att-status').value
            };

            UI.showLoading('save-attendance');
            
            try {
                if (id) {
                    await Api.put(`/api/attendance/${id}`, payload);
                    UI.showToast('Attendance updated successfully');
                } else {
                    await Api.post('/api/attendance', payload);
                    UI.showToast('Attendance marked successfully');
                }
                hideModal();
                this.loadAttendance();
            } catch (error) {
                UI.showError(error.message, 'modal-error');
            } finally {
                UI.hideLoading('save-attendance');
            }
        });

        confirmDeleteBtn.addEventListener('click', async () => {
            const id = document.getElementById('delete-id').value;
            UI.showLoading('confirm-delete');
            
            try {
                await Api.delete(`/api/attendance/${id}`);
                UI.showToast('Attendance deleted successfully');
                hideDeleteModal();
                this.loadAttendance();
            } catch (error) {
                UI.showToast('Error: ' + error.message, 'error');
            } finally {
                UI.hideLoading('confirm-delete');
            }
        });
    }

    static attachTableListeners() {
        const modal = document.getElementById('attendance-modal');
        const deleteModal = document.getElementById('delete-modal');

        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget;
                document.getElementById('modal-title').textContent = 'Edit Attendance';
                document.getElementById('attendance-id').value = target.dataset.id;
                document.getElementById('att-student').value = target.dataset.student;
                document.getElementById('att-course').value = target.dataset.course;
                document.getElementById('att-date').value = target.dataset.date;
                document.getElementById('att-status').value = target.dataset.status;
                UI.clearError('modal-error');
                modal.classList.add('show');
            });
        });

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget;
                document.getElementById('delete-id').value = target.dataset.id;
                deleteModal.classList.add('show');
            });
        });
    }
}
