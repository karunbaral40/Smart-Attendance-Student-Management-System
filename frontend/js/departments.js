class Departments {
    static init() {
        if (!Auth.hasRole('ADMIN')) {
            window.location.href = 'dashboard.html';
            return;
        }

        this.loadDepartments();
        this.setupEventListeners();
    }

    static async loadDepartments() {
        const table = document.getElementById('departments-table');
        const tbody = document.getElementById('departments-tbody');
        const emptyState = document.getElementById('empty-state');
        const loader = document.getElementById('loading-indicator');
        
        loader.style.display = 'block';
        table.style.display = 'none';
        emptyState.style.display = 'none';
        UI.clearError();

        try {
            const data = await Api.get('/api/departments');
            
            if (data && data.length > 0) {
                tbody.innerHTML = '';
                data.forEach(dept => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${dept.id}</td>
                        <td>${dept.name}</td>
                        <td>${dept.code}</td>
                        <td class="action-btns">
                            <button class="btn btn-secondary btn-icon edit-btn" data-id="${dept.id}" data-name="${dept.name}" data-code="${dept.code}" title="Edit">
                                <i data-lucide="edit-2" style="width: 16px; height: 16px;"></i>
                            </button>
                            <button class="btn btn-secondary btn-icon delete-btn" data-id="${dept.id}" title="Delete" style="color: var(--danger);">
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
            UI.showError('Failed to load departments: ' + error.message);
        } finally {
            loader.style.display = 'none';
        }
    }

    static setupEventListeners() {
        const modal = document.getElementById('department-modal');
        const addBtn = document.getElementById('btn-add-department');
        const closeBtn = document.getElementById('close-modal');
        const cancelBtn = document.getElementById('cancel-modal');
        const form = document.getElementById('department-form');
        
        const deleteModal = document.getElementById('delete-modal');
        const closeDeleteBtn = document.getElementById('close-delete-modal');
        const cancelDeleteBtn = document.getElementById('cancel-delete-modal');
        const confirmDeleteBtn = document.getElementById('confirm-delete');

        // Add
        addBtn.addEventListener('click', () => {
            document.getElementById('modal-title').textContent = 'Add Department';
            document.getElementById('department-id').value = '';
            document.getElementById('dept-name').value = '';
            document.getElementById('dept-code').value = '';
            UI.clearError('modal-error');
            modal.classList.add('show');
        });

        const hideModal = () => modal.classList.remove('show');
        closeBtn.addEventListener('click', hideModal);
        cancelBtn.addEventListener('click', hideModal);

        // Delete Modal hiding
        const hideDeleteModal = () => deleteModal.classList.remove('show');
        closeDeleteBtn.addEventListener('click', hideDeleteModal);
        cancelDeleteBtn.addEventListener('click', hideDeleteModal);

        // Save
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            UI.clearError('modal-error');
            
            const id = document.getElementById('department-id').value;
            const payload = {
                name: document.getElementById('dept-name').value.trim(),
                code: document.getElementById('dept-code').value.trim()
            };

            const btn = document.getElementById('save-department');
            UI.showLoading('save-department');
            
            try {
                if (id) {
                    await Api.put(`/api/departments/${id}`, payload);
                    UI.showToast('Department updated successfully');
                } else {
                    await Api.post('/api/departments', payload);
                    UI.showToast('Department created successfully');
                }
                hideModal();
                this.loadDepartments();
            } catch (error) {
                UI.showError(error.message, 'modal-error');
            } finally {
                UI.hideLoading('save-department');
            }
        });

        // Delete Confirm
        confirmDeleteBtn.addEventListener('click', async () => {
            const id = document.getElementById('delete-id').value;
            const btn = document.getElementById('confirm-delete');
            UI.showLoading('confirm-delete');
            
            try {
                await Api.delete(`/api/departments/${id}`);
                UI.showToast('Department deleted successfully');
                hideDeleteModal();
                this.loadDepartments();
            } catch (error) {
                UI.showToast('Error: ' + error.message, 'error');
            } finally {
                UI.hideLoading('confirm-delete');
            }
        });
    }

    static attachTableListeners() {
        const modal = document.getElementById('department-modal');
        const deleteModal = document.getElementById('delete-modal');

        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget;
                document.getElementById('modal-title').textContent = 'Edit Department';
                document.getElementById('department-id').value = target.dataset.id;
                document.getElementById('dept-name').value = target.dataset.name;
                document.getElementById('dept-code').value = target.dataset.code;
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
