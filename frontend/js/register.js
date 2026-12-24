(function () {
    'use strict';

    const roleTabs = Array.from(document.querySelectorAll('.role-tab[data-role]'));
    const semesterLabel = document.getElementById('semesterLabel');
    const subjectGroup = document.getElementById('subjectGroup');
    const subjectInput = document.getElementById('subject');
    const form = document.getElementById('registerForm');
    const alertBox = document.getElementById('registerAlert');

    function refreshIcons() {
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    function selectRole(role, focusTab = false) {
        roleTabs.forEach((tab) => {
            const selected = tab.dataset.role === role;
            tab.classList.toggle('active', selected);
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
            if (selected && focusTab) tab.focus();
        });

        const isTeacher = role === 'TEACHER';
        semesterLabel.textContent = isTeacher ? 'Teaching semester' : 'Semester';
        subjectGroup.hidden = !isTeacher;
        subjectInput.disabled = !isTeacher;
        subjectInput.required = isTeacher;
        if (!isTeacher) subjectInput.value = '';
        clearAlert();
    }

    function clearAlert() {
        alertBox.hidden = true;
        alertBox.textContent = '';
        alertBox.classList.remove('is-error');
    }

    function showAlert(message, isError = false) {
        alertBox.textContent = message;
        alertBox.hidden = false;
        alertBox.classList.toggle('is-error', isError);
    }

    roleTabs.forEach((tab, index) => {
        tab.addEventListener('click', () => selectRole(tab.dataset.role));
        tab.addEventListener('keydown', (event) => {
            let next = null;
            if (event.key === 'ArrowRight') next = (index + 1) % roleTabs.length;
            if (event.key === 'ArrowLeft') next = (index - 1 + roleTabs.length) % roleTabs.length;
            if (event.key === 'Home') next = 0;
            if (event.key === 'End') next = roleTabs.length - 1;
            if (next !== null) {
                event.preventDefault();
                selectRole(roleTabs[next].dataset.role, true);
            }
        });
    });

    document.querySelectorAll('.toggle-password').forEach((button) => {
        button.addEventListener('click', () => {
            const input = document.getElementById(button.dataset.target);
            if (!input) return;
            const reveal = input.type === 'password';
            input.type = reveal ? 'text' : 'password';
            button.setAttribute('aria-pressed', String(reveal));
            button.setAttribute('aria-label', `${reveal ? 'Hide' : 'Show'} ${input.labels?.[0]?.textContent?.trim().toLowerCase() || 'password'}`);
            button.innerHTML = `<i data-lucide="${reveal ? 'eye-off' : 'eye'}"></i>`;
            refreshIcons();
        });
    });

    form.addEventListener('input', clearAlert);
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        if (newPassword.length < 8) {
            showAlert('New password must contain at least 8 characters.', true);
            document.getElementById('newPassword').focus();
            return;
        }
        if (newPassword !== confirmPassword) {
            showAlert('New password and confirm password must match.', true);
            document.getElementById('confirmPassword').focus();
            return;
        }

        showAlert('The registration form is ready. Account creation still needs a server registration endpoint.');
    });

    selectRole('STUDENT');
    refreshIcons();
})();
