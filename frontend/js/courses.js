class Courses {
    static async init() {
        if (!Auth.hasRole('ADMIN') && !Auth.hasRole('TEACHER') && !Auth.hasRole('STUDENT')) {
            window.location.href = 'dashboard.html';
            return;
        }

        if (Auth.hasRole('ADMIN')) {
            document.querySelectorAll('.admin-only').forEach(el => el.style.display = '');
            this.setupEventListeners();
            await this.loadDependencies();
        }

        this.loadCourses();
    }

    static async loadDependencies() {
        try {
            const users = await Api.get('/api/users');
            const teacherSelect = document.getElementById('course-teacher');
            const teachers = users.filter(u => u.role === 'TEACHER');
            teachers.forEach(t => {
                teacherSelect.innerHTML += `<option value="${t.id}">${t.username}</option>`;
            });
        } catch (error) {
            UI.showToast('Failed to load form dependencies', 'error');
        }
    }

    static async loadCourses() {
        const table = document.getElementById('courses-table');
        const tbody = document.getElementById('courses-tbody');
        const emptyState = document.getElementById('empty-state');
        const loader = document.getElementById('loading-indicator');
        const isAdmin = Auth.hasRole('ADMIN');
        
        loader.style.display = 'block';
        table.style.display = 'none';
        emptyState.style.display = 'none';
        UI.clearError();

        try {
            // Note: In a real system, students/teachers might have specific endpoints like /api/courses/my-courses
            // For now, assume /api/courses returns courses based on authorization/role or all courses.
            const data = await Api.get('/api/courses');
            
            if (data && data.length > 0) {
                tbody.innerHTML = '';
                data.forEach(course => {
                    const tr = document.createElement('tr');
                    let html = `
                        <td>${course.id}</td>
                        <td>${course.name || course.title}</td>
                        <td>${course.code}</td>
                        <td>${course.section || course.semester || '-'}</td>
                        <td>${course.teacherName || course.teacher?.username || '-'}</td>
                    `;
                    
                    if (isAdmin) {
                        html += `
                            <td class="action-btns">
                                <button class="btn btn-secondary btn-icon edit-btn" 
                                    data-id="${course.id}" 
                                    data-title="${course.name || course.title}"
                                    data-code="${course.code}"
                                    data-duration="${course.duration || 16}"
                                    data-semester="${course.semester || ''}"
                                    data-section="${course.section || ''}"
                                    data-teacher="${course.teacherId || course.teacher?.id || ''}"
                                    title="Edit">
                                    <i data-lucide="edit-2" style="width: 16px; height: 16px;"></i>
                                </button>
                                <button class="btn btn-secondary btn-icon delete-btn" data-id="${course.id}" title="Delete" style="color: var(--danger);">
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
            UI.showError('Failed to load courses: ' + error.message);
        } finally {
            loader.style.display = 'none';
        }
    }

    static setupEventListeners() {
        const modal = document.getElementById('course-modal');
        const addBtn = document.getElementById('btn-add-course');
        const closeBtn = document.getElementById('close-modal');
        const cancelBtn = document.getElementById('cancel-modal');
        const form = document.getElementById('course-form');
        
        const deleteModal = document.getElementById('delete-modal');
        const closeDeleteBtn = document.getElementById('close-delete-modal');
        const cancelDeleteBtn = document.getElementById('cancel-delete-modal');
        const confirmDeleteBtn = document.getElementById('confirm-delete');

        addBtn.addEventListener('click', () => {
            document.getElementById('modal-title').textContent = 'Add Course';
            form.reset();
            document.getElementById('course-id').value = '';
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
            
            const id = document.getElementById('course-id').value;
            const payload = {
                name: document.getElementById('course-title').value.trim(),
                code: document.getElementById('course-code').value.trim(),
                duration: Number(document.getElementById('course-duration').value),
                semester: document.getElementById('course-semester').value.trim(),
                section: document.getElementById('course-section').value.trim(),
                teacherId: Number(document.getElementById('course-teacher').value) || null
            };

            UI.showLoading('save-course');
            
            try {
                if (id) {
                    await Api.put(`/api/courses/${id}`, payload);
                    UI.showToast('Course updated successfully');
                } else {
                    await Api.post('/api/courses', payload);
                    UI.showToast('Course created successfully');
                }
                hideModal();
                this.loadCourses();
            } catch (error) {
                UI.showError(error.message, 'modal-error');
            } finally {
                UI.hideLoading('save-course');
            }
        });

        confirmDeleteBtn.addEventListener('click', async () => {
            const id = document.getElementById('delete-id').value;
            UI.showLoading('confirm-delete');
            
            try {
                await Api.delete(`/api/courses/${id}`);
                UI.showToast('Course deleted successfully');
                hideDeleteModal();
                this.loadCourses();
            } catch (error) {
                UI.showToast('Error: ' + error.message, 'error');
            } finally {
                UI.hideLoading('confirm-delete');
            }
        });
    }

    static attachTableListeners() {
        const modal = document.getElementById('course-modal');
        const deleteModal = document.getElementById('delete-modal');

        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget;
                document.getElementById('modal-title').textContent = 'Edit Course';
                document.getElementById('course-id').value = target.dataset.id;
                document.getElementById('course-title').value = target.dataset.title;
                document.getElementById('course-code').value = target.dataset.code;
                document.getElementById('course-duration').value = target.dataset.duration;
                document.getElementById('course-semester').value = target.dataset.semester;
                document.getElementById('course-section').value = target.dataset.section;
                document.getElementById('course-teacher').value = target.dataset.teacher;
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
