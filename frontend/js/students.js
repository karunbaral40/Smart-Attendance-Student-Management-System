class Students {
    static async init() {
        if (!Auth.hasRole('ADMIN') && !Auth.hasRole('TEACHER')) {
            window.location.href = 'dashboard.html';
            return;
        }

        if (Auth.hasRole('ADMIN')) {
            document.querySelectorAll('.admin-only').forEach(el => el.style.display = '');
            this.setupEventListeners();
            await this.loadDependencies();
        }

        this.loadStudents();
    }

    static async loadDependencies() {
        try {
            const [depts, users] = await Promise.all([
                Api.get('/api/departments'),
                Api.get('/api/users')
            ]);
            
            const deptSelect = document.getElementById('student-dept');
            depts.forEach(d => {
                deptSelect.innerHTML += `<option value="${d.id}">${d.name} (${d.code})</option>`;
            });

            const userSelect = document.getElementById('student-user');
            const students = users.filter(u => u.role === 'STUDENT');
            students.forEach(s => {
                userSelect.innerHTML += `<option value="${s.id}">${s.username} - ${s.email}</option>`;
            });
        } catch (error) {
            UI.showToast('Failed to load form dependencies', 'error');
        }
    }

    static async loadStudents() {
        const table = document.getElementById('students-table');
        const tbody = document.getElementById('students-tbody');
        const emptyState = document.getElementById('empty-state');
        const loader = document.getElementById('loading-indicator');
        const isAdmin = Auth.hasRole('ADMIN');
        
        loader.style.display = 'block';
        table.style.display = 'none';
        emptyState.style.display = 'none';
        UI.clearError();

        try {
            const data = await Api.get('/api/students');
            
            if (data && data.length > 0) {
                tbody.innerHTML = '';
                data.forEach(student => {
                    const tr = document.createElement('tr');
                    let html = `
                        <td>${student.id}</td>
                        <td>${student.firstName}</td>
                        <td>${student.lastName}</td>
                        <td>${student.email}</td>
                        <td>${student.rollNumber}</td>
                        <td>${student.department ? student.department.name : '-'}</td>
                    `;
                    
                    if (isAdmin) {
                        html += `
                            <td class="action-btns">
                                <button class="btn btn-secondary btn-icon edit-btn" 
                                    data-id="${student.id}" 
                                    data-firstname="${student.firstName}" 
                                    data-lastname="${student.lastName}"
                                    data-email="${student.email}"
                                    data-roll="${student.rollNumber}"
                                    data-dept="${student.department ? student.department.id : ''}"
                                    data-user="${student.user ? student.user.id : ''}"
                                    title="Edit">
                                    <i data-lucide="edit-2" style="width: 16px; height: 16px;"></i>
                                </button>
                                <button class="btn btn-secondary btn-icon delete-btn" data-id="${student.id}" title="Delete" style="color: var(--danger);">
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
                if (isAdmin) this.attachTableListeners();
            } else {
                emptyState.style.display = 'block';
            }
        } catch (error) {
            UI.showError('Failed to load students: ' + error.message);
        } finally {
            loader.style.display = 'none';
        }
    }

    static setupEventListeners() {
        const modal = document.getElementById('student-modal');
        const addBtn = document.getElementById('btn-add-student');
        const closeBtn = document.getElementById('close-modal');
        const cancelBtn = document.getElementById('cancel-modal');
        const form = document.getElementById('student-form');
        
        const deleteModal = document.getElementById('delete-modal');
        const closeDeleteBtn = document.getElementById('close-delete-modal');
        const cancelDeleteBtn = document.getElementById('cancel-delete-modal');
        const confirmDeleteBtn = document.getElementById('confirm-delete');

        addBtn.addEventListener('click', () => {
            document.getElementById('modal-title').textContent = 'Add Student';
            form.reset();
            document.getElementById('student-id').value = '';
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
            
            const id = document.getElementById('student-id').value;
            const payload = {
                firstName: document.getElementById('first-name').value.trim(),
                lastName: document.getElementById('last-name').value.trim(),
                email: document.getElementById('email').value.trim(),
                rollNumber: document.getElementById('roll-number').value.trim(),
                departmentId: parseInt(document.getElementById('student-dept').value),
                userId: parseInt(document.getElementById('student-user').value)
            };

            UI.showLoading('save-student');
            
            try {
                if (id) {
                    await Api.put(`/api/students/${id}`, payload);
                    UI.showToast('Student updated successfully');
                } else {
                    await Api.post('/api/students', payload);
                    UI.showToast('Student created successfully');
                }
                hideModal();
                this.loadStudents();
            } catch (error) {
                UI.showError(error.message, 'modal-error');
            } finally {
                UI.hideLoading('save-student');
            }
        });

        confirmDeleteBtn.addEventListener('click', async () => {
            const id = document.getElementById('delete-id').value;
            UI.showLoading('confirm-delete');
            
            try {
                await Api.delete(`/api/students/${id}`);
                UI.showToast('Student deleted successfully');
                hideDeleteModal();
                this.loadStudents();
            } catch (error) {
                UI.showToast('Error: ' + error.message, 'error');
            } finally {
                UI.hideLoading('confirm-delete');
            }
        });
    }

    static attachTableListeners() {
        const modal = document.getElementById('student-modal');
        const deleteModal = document.getElementById('delete-modal');

        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget;
                document.getElementById('modal-title').textContent = 'Edit Student';
                document.getElementById('student-id').value = target.dataset.id;
                document.getElementById('first-name').value = target.dataset.firstname;
                document.getElementById('last-name').value = target.dataset.lastname;
                document.getElementById('email').value = target.dataset.email;
                document.getElementById('roll-number').value = target.dataset.roll;
                document.getElementById('student-dept').value = target.dataset.dept;
                document.getElementById('student-user').value = target.dataset.user;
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
