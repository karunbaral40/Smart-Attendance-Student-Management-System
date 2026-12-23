class UI {
    static escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    static showToast(message, type = 'success') {
        const toastContainer = document.getElementById('toast-container') || this.createToastContainer();
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        const icon = type === 'success' ? 'check-circle' : 'alert-circle';
        
        toast.innerHTML = `
            <i data-lucide="${icon}"></i>
            <span>${this.escapeHtml(message)}</span>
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

    static showLoading(elementId, loadingText = 'Loading...') {
        const el = document.getElementById(elementId);
        if (el) {
            if (!el.dataset.originalText) {
                el.dataset.originalText = el.innerHTML;
            }
            el.innerHTML = `<span class="loader"></span> ${this.escapeHtml(loadingText)}`;
            el.disabled = true;
            el.setAttribute('aria-busy', 'true');
        }
    }

    static hideLoading(elementId) {
        const el = document.getElementById(elementId);
        if (el) {
            el.innerHTML = el.dataset.originalText || 'Submit';
            delete el.dataset.originalText;
            el.disabled = false;
            el.removeAttribute('aria-busy');
        }
    }

    static showError(message, containerId = 'error-container') {
        this.showAlert(message, 'danger', containerId);
    }

    static showSuccess(message, containerId = 'error-container') {
        this.showAlert(message, 'success', containerId);
    }

    static showAlert(message, variant = 'danger', containerId = 'error-container') {
        const container = document.getElementById(containerId);
        if (container) {
            const iconMap = {
                danger: 'alert-triangle',
                success: 'check-circle-2',
                info: 'info',
                warning: 'alert-circle'
            };
            const icon = iconMap[variant] || 'alert-triangle';
            container.innerHTML = `<div class="alert alert-${this.escapeHtml(variant)}" role="${variant === 'danger' ? 'alert' : 'status'}"><i data-lucide="${icon}"></i><span>${this.escapeHtml(message)}</span></div>`;
            container.style.display = 'block';
            if (window.lucide) {
                lucide.createIcons();
            }
        } else {
            this.showToast(message, variant === 'success' ? 'success' : 'error');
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
