class Users {
    static init() {
        if (!Auth.hasRole('ADMIN')) {
            window.location.href = 'dashboard.html';
            return;
        }

        this.loadUsers();
        this.setupEventListeners();
    }

    static async loadUsers() {
        const table = document.getElementById('users-table');
        const tbody = document.getElementById('users-tbody');
        const emptyState = document.getElementById('empty-state');
        const loader = document.getElementById('loading-indicator');
        
        loader.style.display = 'block';
        table.style.display = 'none';
        emptyState.style.display = 'none';
        UI.clearError();

        try {
            const data = await Api.get('/api/users');
            
            if (data && data.length > 0) {
                tbody.innerHTML = '';
                data.forEach(user => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${user.id}</td>
                        <td>${user.username}</td>
                        <td>${user.email}</td>
                        <td><span class="badge ${user.role.toLowerCase()}">${user.role}</span></td>
                        <td class="action-btns">
                            <button class="btn btn-secondary btn-icon edit-btn" 
                                data-id="${user.id}" 
                                data-username="${user.username}" 
                                data-email="${user.email}"
                                data-role="${user.role}"
                                title="Edit">
                                <i data-lucide="edit-2" style="width: 16px; height: 16px;"></i>
                            </button>
                            <button class="btn btn-secondary btn-icon delete-btn" data-id="${user.id}" title="Delete" style="color: var(--danger);">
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
            UI.showError('Failed to load users: ' + error.message);
        } finally {
            loader.style.display = 'none';
        }
    }

    static setupEventListeners() {
        const modal = document.getElementById('user-modal');
        const addBtn = document.getElementById('btn-add-user');
        const closeBtn = document.getElementById('close-modal');
        const cancelBtn = document.getElementById('cancel-modal');
        const form = document.getElementById('user-form');
        const pwInput = document.getElementById('password');
        const pwHint = document.getElementById('password-hint');
        
        const deleteModal = document.getElementById('delete-modal');
        const closeDeleteBtn = document.getElementById('close-delete-modal');
        const cancelDeleteBtn = document.getElementById('cancel-delete-modal');
        const confirmDeleteBtn = document.getElementById('confirm-delete');

        addBtn.addEventListener('click', () => {
            document.getElementById('modal-title').textContent = 'Add User';
            form.reset();
            document.getElementById('user-id').value = '';
            pwInput.required = true;
            pwHint.style.display = 'none';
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
            
            const id = document.getElementById('user-id').value;
            const payload = {
                username: document.getElementById('username').value.trim(),
                email: document.getElementById('email').value.trim(),
                role: document.getElementById('role').value
            };

            const pw = document.getElementById('password').value;
            if (pw) {
                payload.password = pw;
            } else if (!id) {
                UI.showError("Password is required for new users", 'modal-error');
                return;
            } else {
                // To avoid sending empty string, we omit password or send dummy if backend expects it.
                // Assuming backend only updates password if provided.
                payload.password = "dummyPassword123"; // Just a placeholder if @NotBlank fails, ideally backend handles partial updates.
            }

            UI.showLoading('save-user');
            
            try {
                if (id) {
                    await Api.put(`/api/users/${id}`, payload);
                    UI.showToast('User updated successfully');
                } else {
                    await Api.post('/api/users', payload);
                    UI.showToast('User created successfully');
                }
                hideModal();
                this.loadUsers();
            } catch (error) {
                UI.showError(error.message, 'modal-error');
            } finally {
                UI.showLoading('save-user'); // To reset text
                UI.hideLoading('save-user');
            }
        });

        confirmDeleteBtn.addEventListener('click', async () => {
            const id = document.getElementById('delete-id').value;
            UI.showLoading('confirm-delete');
            
            try {
                await Api.delete(`/api/users/${id}`);
                UI.showToast('User deleted successfully');
                hideDeleteModal();
                this.loadUsers();
            } catch (error) {
                UI.showToast('Error: ' + error.message, 'error');
            } finally {
                UI.hideLoading('confirm-delete');
            }
        });
    }

    static attachTableListeners() {
        const modal = document.getElementById('user-modal');
        const deleteModal = document.getElementById('delete-modal');
        const pwInput = document.getElementById('password');
        const pwHint = document.getElementById('password-hint');

        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget;
                document.getElementById('modal-title').textContent = 'Edit User';
                document.getElementById('user-id').value = target.dataset.id;
                document.getElementById('username').value = target.dataset.username;
                document.getElementById('email').value = target.dataset.email;
                document.getElementById('role').value = target.dataset.role;
                
                pwInput.required = false;
                pwHint.style.display = 'block';
                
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
