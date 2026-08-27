class Enrollments {
    static async init() {
        if (!Auth.hasRole('ADMIN')) {
            window.location.href = 'dashboard.html';
            return;
        }

        this.setupEventListeners();
        await this.loadDependencies();
        this.loadEnrollments();
    }

    static async loadDependencies() {
        try {
            const [students, courses] = await Promise.all([
                Api.get('/api/students'),
                Api.get('/api/courses')
            ]);
            
            const studentSelect = document.getElementById('enroll-student');
            students.forEach(s => {
                studentSelect.innerHTML += `<option value="${s.id}">${s.firstName} ${s.lastName} (${s.rollNumber})</option>`;
            });

            const courseSelect = document.getElementById('enroll-course');
            courses.forEach(c => {
                courseSelect.innerHTML += `<option value="${c.id}">${c.title} (${c.code})</option>`;
            });
        } catch (error) {
            UI.showToast('Failed to load form dependencies', 'error');
        }
    }

    static async loadEnrollments() {
        const table = document.getElementById('enrollments-table');
        const tbody = document.getElementById('enrollments-tbody');
        const emptyState = document.getElementById('empty-state');
        const loader = document.getElementById('loading-indicator');
        
        loader.style.display = 'block';
        table.style.display = 'none';
        emptyState.style.display = 'none';
        UI.clearError();

        try {
            const data = await Api.get('/api/enrollments');
            
            if (data && data.length > 0) {
                tbody.innerHTML = '';
                data.forEach(enrollment => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${enrollment.id}</td>
                        <td>${enrollment.student ? (enrollment.student.firstName + ' ' + enrollment.student.lastName) : '-'}</td>
                        <td>${enrollment.course ? enrollment.course.title : '-'}</td>
                        <td>${new Date(enrollment.enrollmentDate).toLocaleDateString()}</td>
                        <td class="action-btns">
                            <button class="btn btn-secondary btn-icon delete-btn" data-id="${enrollment.id}" title="Delete" style="color: var(--danger);">
                                <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
                            </button>
                        </td>
                    `;
                    tbody.appendChild(tr);
                });
                
                table.style.display = 'table';
                if (window.lucide) {
                    lucide.createIcons();
                }
                this.attachTableListeners();
            } else {
                emptyState.style.display = 'block';
            }
        } catch (error) {
            UI.showError('Failed to load enrollments: ' + error.message);
        } finally {
            loader.style.display = 'none';
        }
    }

    static setupEventListeners() {
        const modal = document.getElementById('enrollment-modal');
        const addBtn = document.getElementById('btn-add-enrollment');
        const closeBtn = document.getElementById('close-modal');
        const cancelBtn = document.getElementById('cancel-modal');
        const form = document.getElementById('enrollment-form');
        
        const deleteModal = document.getElementById('delete-modal');
        const closeDeleteBtn = document.getElementById('close-delete-modal');
        const cancelDeleteBtn = document.getElementById('cancel-delete-modal');
        const confirmDeleteBtn = document.getElementById('confirm-delete');

        addBtn.addEventListener('click', () => {
            document.getElementById('modal-title').textContent = 'Add Enrollment';
            form.reset();
            document.getElementById('enrollment-id').value = '';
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
            
            const payload = {
                studentId: parseInt(document.getElementById('enroll-student').value),
                courseId: parseInt(document.getElementById('enroll-course').value)
            };

            UI.showLoading('save-enrollment');
            
            try {
                await Api.post('/api/enrollments', payload);
                UI.showToast('Enrollment created successfully');
                hideModal();
                this.loadEnrollments();
            } catch (error) {
                UI.showError(error.message, 'modal-error');
            } finally {
                UI.hideLoading('save-enrollment');
            }
        });

        confirmDeleteBtn.addEventListener('click', async () => {
            const id = document.getElementById('delete-id').value;
            UI.showLoading('confirm-delete');
            
            try {
                await Api.delete(`/api/enrollments/${id}`);
                UI.showToast('Enrollment deleted successfully');
                hideDeleteModal();
                this.loadEnrollments();
            } catch (error) {
                UI.showToast('Error: ' + error.message, 'error');
            } finally {
                UI.hideLoading('confirm-delete');
            }
        });
    }

    static attachTableListeners() {
        const deleteModal = document.getElementById('delete-modal');

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget;
                document.getElementById('delete-id').value = target.dataset.id;
                deleteModal.classList.add('show');
            });
        });
    }
}
