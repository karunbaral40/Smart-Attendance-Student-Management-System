class UI {
    static showToast(message, type = 'success') {
        const toastContainer = document.getElementById('toast-container') || this.createToastContainer();
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        const icon = type === 'success' ? 'check-circle' : 'alert-circle';
        
        toast.innerHTML = `
            <i data-lucide="${icon}"></i>
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        if (window.lucide) {
            lucide.createIcons();
        }

        // Trigger reflow for animation
        setTimeout(() => toast.classList.add('show'), 10);

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3000);
    }

    static createToastContainer() {
        const container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
        return container;
    }

    static showLoading(elementId) {
        const el = document.getElementById(elementId);
        if (el) {
            el.dataset.originalText = el.innerHTML;
            el.innerHTML = '<span class="loader"></span> Loading...';
            el.disabled = true;
        }
    }

    static hideLoading(elementId) {
        const el = document.getElementById(elementId);
        if (el) {
            el.innerHTML = el.dataset.originalText || 'Submit';
            el.disabled = false;
        }
    }

    static showError(message, containerId = 'error-container') {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = `<div class="alert alert-danger"><i data-lucide="alert-triangle"></i> ${message}</div>`;
            container.style.display = 'block';
            if (window.lucide) {
                lucide.createIcons();
            }
        } else {
            this.showToast(message, 'error');
        }
    }
    
    static clearError(containerId = 'error-container') {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = '';
            container.style.display = 'none';
        }
    }
}
