(function () {
    'use strict';

    const STATE = {
        mode: 'login', // 'activate' | 'login'
        role: 'STUDENT',  // 'ADMIN' | 'TEACHER' | 'STUDENT'
        isSubmitting: false
    };

    const COPY = {
        activate: {
            heading: 'First-Time Sign In',
            description: 'Verify your identity and set your permanent security password to activate your account.',
            stepText: 'Step 1 of 2: Security & Password Setup'
        },
        login: {
            heading: 'Welcome back',
            description: 'Sign in to access your Smart Attendance portal.',
            stepText: 'Returning User Access • Verified Portal'
        }
    };

    const ROLE_LABELS = {
        ADMIN: 'Admin',
        TEACHER: 'Teacher',
        STUDENT: 'Student'
    };

    function refreshIcons() {
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    function evaluatePassword(password) {
        const checks = {
            length: password.length >= 8,
            special: /[^A-Za-z0-9]/.test(password),
            number: /[0-9]/.test(password)
        };

        const bonus =
            (/[A-Z]/.test(password) ? 1 : 0) +
            (/[a-z]/.test(password) ? 1 : 0) +
            (password.length >= 12 ? 1 : 0);

        const coreCount = Object.values(checks).filter(Boolean).length;

        let score = 0;
        let label = 'Not set';
        let level = '';

        if (password.length > 0) {
            if (coreCount === 0 || (coreCount === 1 && password.length < 8)) {
                score = 22;
                label = 'Weak';
                level = 'level-weak';
            } else if (coreCount === 1) {
                score = 42;
                label = 'Fair';
                level = 'level-fair';
            } else if (coreCount === 2) {
                score = 68;
                label = 'Good';
                level = 'level-good';
            } else if (coreCount === 3) {
                score = bonus >= 2 ? 100 : 88;
                label = 'Strong';
                level = 'level-strong';
            }
        }

        return {
            checks,
            isValid: checks.length && checks.special && checks.number,
            score,
            label,
            level
        };
    }

    function init() {
        // Redirect authenticated users to their appropriate dashboard immediately
        if (typeof Auth !== 'undefined' && Auth.isAuthenticated()) {
            const existingUser = Auth.getUser();
            window.location.href = Auth.getRedirectUrl(existingUser?.role);
            return;
        }

        refreshIcons();

        const elements = {
            activationForm: document.getElementById('activationForm'),
            loginForm: document.getElementById('loginForm'),
            formHeading: document.getElementById('formHeading'),
            formDescription: document.getElementById('formDescription'),
            usernameLabel: document.getElementById('usernameLabel'),
            setupStepPill: document.getElementById('setupStepPill'),
            roleTabs: Array.from(document.querySelectorAll('.role-tab')),
            switchToLoginBtn: document.getElementById('switchToLoginBtn'),
            switchToActivateBtn: document.getElementById('switchToActivateBtn'),
            activateIdentifier: document.getElementById('activateIdentifier'),
            temporaryPassword: document.getElementById('temporaryPassword'),
            newPassword: document.getElementById('newPassword'),
            confirmPassword: document.getElementById('confirmPassword'),
            acceptPolicy: document.getElementById('acceptPolicy'),
            usernameOrEmail: document.getElementById('usernameOrEmail'),
            password: document.getElementById('password'),
            strengthText: document.getElementById('strengthText'),
            strengthFill: document.getElementById('strengthFill'),
            strengthTrack: document.getElementById('strengthTrack'),
            reqItems: {
                length: document.querySelector('[data-req="length"]'),
                special: document.querySelector('[data-req="special"]'),
                number: document.querySelector('[data-req="number"]')
            },
            confirmFeedback: document.getElementById('confirmFeedback'),
            policyDialog: document.getElementById('policyDialog'),
            openPolicyBtn: document.getElementById('openPolicyBtn'),
            closePolicyBtn: document.getElementById('closePolicyBtn'),
            dismissPolicyBtn: document.getElementById('dismissPolicyBtn'),
            acceptPolicyFromDialogBtn: document.getElementById('acceptPolicyFromDialogBtn')
        };

        // Determine initial mode from query parameter or hash
        const params = new URLSearchParams(window.location.search);
        const requestedMode = (params.get('mode') || window.location.hash.replace('#', '') || 'login').toLowerCase();
        if (requestedMode === 'login') {
            setMode('login', { preserveAlert: true, syncIdentifier: false });
        } else {
            setMode('activate', { preserveAlert: true, syncIdentifier: false });
        }

        // Optional preselected role via URL (?role=admin|teacher|student)
        const requestedRole = (params.get('role') || '').toUpperCase();
        if (ROLE_LABELS[requestedRole]) {
            selectRole(requestedRole);
        }

        function selectRole(role, focusTab = false) {
            if (!ROLE_LABELS[role]) return;
            STATE.role = role;
            if (elements.usernameLabel) {
                elements.usernameLabel.textContent = role === 'STUDENT' ? 'Student ID or Email' : role === 'TEACHER' ? 'Teacher ID or Email' : 'Admin Email or ID';
            }

            elements.roleTabs.forEach((tab) => {
                const isSelected = tab.dataset.role === role;
                tab.classList.toggle('active', isSelected);
                tab.setAttribute('aria-selected', String(isSelected));
                tab.tabIndex = isSelected ? 0 : -1;
                if (isSelected && focusTab) {
                    tab.focus();
                }
            });
        }

        function setMode(nextMode, options = {}) {
            const { preserveAlert = false, syncIdentifier = true } = options;
            STATE.mode = nextMode === 'login' ? 'login' : 'activate';
            document.body.dataset.mode = STATE.mode;

            if (!preserveAlert) {
                UI.clearError();
            }

            if (syncIdentifier) {
                if (STATE.mode === 'login' && elements.activateIdentifier.value.trim() && !elements.usernameOrEmail.value.trim()) {
                    elements.usernameOrEmail.value = elements.activateIdentifier.value.trim();
                } else if (STATE.mode === 'activate' && elements.usernameOrEmail.value.trim() && !elements.activateIdentifier.value.trim()) {
                    elements.activateIdentifier.value = elements.usernameOrEmail.value.trim();
                }
            }

            const isActivate = STATE.mode === 'activate';
            elements.activationForm.hidden = !isActivate;
            elements.loginForm.hidden = isActivate;
            elements.activationForm.classList.toggle('active', isActivate);
            elements.loginForm.classList.toggle('active', !isActivate);

            const copy = COPY[STATE.mode];
            elements.formHeading.textContent = copy.heading;
            elements.formDescription.textContent = copy.description;
            if (elements.setupStepPill) {
                elements.setupStepPill.textContent = copy.stepText;
            }
        }

        function updatePasswordStrength() {
            const value = elements.newPassword.value;
            const result = evaluatePassword(value);

            elements.strengthText.textContent = result.label;
            elements.strengthText.className = `strength-value ${result.level}`.trim();

            elements.strengthFill.style.width = `${result.score}%`;
            elements.strengthFill.className = `strength-fill ${result.level}`.trim();
            elements.strengthTrack.setAttribute('aria-valuenow', String(result.score));

            Object.entries(result.checks).forEach(([key, met]) => {
                const item = elements.reqItems[key];
                if (item) {
                    item.classList.toggle('met', met);
                }
            });

            if (value.length > 0) {
                elements.newPassword.classList.toggle('is-valid', result.isValid);
                elements.newPassword.classList.toggle('is-invalid', false);
            } else {
                elements.newPassword.classList.remove('is-valid', 'is-invalid');
            }

            if (elements.confirmPassword.value.length > 0) {
                updateConfirmPasswordFeedback();
            }

            return result;
        }

        function updateConfirmPasswordFeedback() {
            const newPw = elements.newPassword.value;
            const confirmPw = elements.confirmPassword.value;

            if (!confirmPw) {
                elements.confirmFeedback.textContent = '';
                elements.confirmFeedback.className = 'field-feedback';
                elements.confirmPassword.classList.remove('is-valid', 'is-invalid');
                return false;
            }

            const matches = newPw === confirmPw;
            if (matches) {
                elements.confirmFeedback.textContent = 'Passwords match.';
                elements.confirmFeedback.className = 'field-feedback match';
                elements.confirmPassword.classList.add('is-valid');
                elements.confirmPassword.classList.remove('is-invalid');
            } else {
                elements.confirmFeedback.textContent = 'Passwords do not match.';
                elements.confirmFeedback.className = 'field-feedback mismatch';
                elements.confirmPassword.classList.add('is-invalid');
                elements.confirmPassword.classList.remove('is-valid');
            }
            return matches;
        }

        // Bind role tab click and arrow-key navigation
        elements.roleTabs.forEach((tab, index) => {
            tab.addEventListener('click', () => {
                selectRole(tab.dataset.role);
                UI.clearError();
            });

            tab.addEventListener('keydown', (event) => {
                let targetIndex = null;
                if (event.key === 'ArrowRight') targetIndex = (index + 1) % elements.roleTabs.length;
                if (event.key === 'ArrowLeft') targetIndex = (index - 1 + elements.roleTabs.length) % elements.roleTabs.length;
                if (event.key === 'Home') targetIndex = 0;
                if (event.key === 'End') targetIndex = elements.roleTabs.length - 1;

                if (targetIndex !== null) {
                    event.preventDefault();
                    selectRole(elements.roleTabs[targetIndex].dataset.role, true);
                }
            });
        });

        // Password visibility toggles (all 4 password fields)
        document.querySelectorAll('.toggle-password').forEach((button) => {
            button.addEventListener('click', () => {
                const targetId = button.dataset.target;
                const input = document.getElementById(targetId);
                if (!input) return;

                const isHidden = input.type === 'password';
                input.type = isHidden ? 'text' : 'password';
                button.setAttribute('aria-pressed', String(isHidden));
                button.setAttribute(
                    'aria-label',
                    `${isHidden ? 'Hide' : 'Show'} ${input.labels?.[0]?.textContent?.trim().toLowerCase() || 'password'}`
                );

                // Replace icon cleanly (Lucide converts <i> to <svg>)
                button.innerHTML = `<i data-lucide="${isHidden ? 'eye-off' : 'eye'}"></i>`;
                refreshIcons();
            });
        });

        // Live validation listeners
        elements.newPassword.addEventListener('input', updatePasswordStrength);
        elements.confirmPassword.addEventListener('input', updateConfirmPasswordFeedback);

        [elements.activateIdentifier, elements.temporaryPassword, elements.usernameOrEmail, elements.password].forEach((input) => {
            input.addEventListener('input', () => {
                input.classList.remove('is-invalid');
            });
        });

        // View switching
        elements.switchToLoginBtn.addEventListener('click', () => setMode('login'));
        elements.switchToActivateBtn.addEventListener('click', () => setMode('activate'));

        // Policy dialog controls
        if (elements.policyDialog && elements.openPolicyBtn) {
            elements.openPolicyBtn.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                if (typeof elements.policyDialog.showModal === 'function') {
                    elements.policyDialog.showModal();
                } else {
                    elements.policyDialog.setAttribute('open', '');
                }
                refreshIcons();
            });

            const closeDialog = () => {
                if (typeof elements.policyDialog.close === 'function') {
                    elements.policyDialog.close();
                } else {
                    elements.policyDialog.removeAttribute('open');
                }
            };

            elements.closePolicyBtn?.addEventListener('click', closeDialog);
            elements.dismissPolicyBtn?.addEventListener('click', closeDialog);
            elements.acceptPolicyFromDialogBtn?.addEventListener('click', () => {
                elements.acceptPolicy.checked = true;
                closeDialog();
            });
            elements.policyDialog.addEventListener('click', (event) => {
                if (event.target === elements.policyDialog) {
                    closeDialog();
                }
            });
        }

        // First-Time Account Activation Submission
        elements.activationForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (STATE.isSubmitting) return;

            UI.clearError();

            const identifier = elements.activateIdentifier.value.trim();
            const temporaryPassword = elements.temporaryPassword.value;
            const newPassword = elements.newPassword.value;
            const confirmPassword = elements.confirmPassword.value;
            const acceptedPolicy = elements.acceptPolicy.checked;

            if (!identifier) {
                elements.activateIdentifier.classList.add('is-invalid');
                elements.activateIdentifier.focus();
                UI.showError('Please enter your institutional email or employee ID.');
                return;
            }

            if (!temporaryPassword) {
                elements.temporaryPassword.classList.add('is-invalid');
                elements.temporaryPassword.focus();
                UI.showError('Please enter your temporary password or activation key.');
                return;
            }

            const strength = updatePasswordStrength();
            if (!strength.isValid) {
                elements.newPassword.classList.add('is-invalid');
                elements.newPassword.focus();
                UI.showError('Your new password must have at least 8 characters, 1 number, and 1 special character.');
                return;
            }

            if (newPassword === temporaryPassword) {
                elements.newPassword.classList.add('is-invalid');
                elements.newPassword.focus();
                UI.showError('Your new permanent password must be different from your temporary password.');
                return;
            }

            if (!confirmPassword || newPassword !== confirmPassword) {
                updateConfirmPasswordFeedback();
                elements.confirmPassword.focus();
                UI.showError('New password and confirm password must match.');
                return;
            }

            if (!acceptedPolicy) {
                elements.acceptPolicy.focus();
                UI.showError('Please agree to the Institutional Acceptable Use & Privacy Policy to continue.');
                return;
            }

            STATE.isSubmitting = true;
            UI.showLoading('activateBtn', 'Activating account...');

            try {
                const user = await Auth.activateAccount({
                    identifier,
                    temporaryPassword,
                    newPassword,
                    confirmPassword,
                    role: STATE.role,
                    acceptedPolicy
                });

                UI.showSuccess(`Account activated successfully! Redirecting to your ${ROLE_LABELS[user.role] || ''} portal...`);
                setTimeout(() => {
                    window.location.href = Auth.getRedirectUrl(user.role);
                }, 650);
            } catch (error) {
                UI.showError(error.message || 'Account activation failed. Please verify your credentials and try again.');
                STATE.isSubmitting = false;
                UI.hideLoading('activateBtn');
            }
        });

        // Returning User Login Submission
        elements.loginForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (STATE.isSubmitting) return;

            UI.clearError();

            const usernameOrEmail = elements.usernameOrEmail.value.trim();
            const password = elements.password.value;

            if (!usernameOrEmail) {
                elements.usernameOrEmail.classList.add('is-invalid');
                elements.usernameOrEmail.focus();
                UI.showError('Please enter your institutional email or employee ID.');
                return;
            }

            if (!password) {
                elements.password.classList.add('is-invalid');
                elements.password.focus();
                UI.showError('Please enter your password.');
                return;
            }

            STATE.isSubmitting = true;
            UI.showLoading('loginBtn', 'Signing in...');

            try {
                const user = await Auth.login(usernameOrEmail, password, STATE.role);
                UI.showSuccess(`Welcome back! Redirecting to your ${ROLE_LABELS[user.role] || ''} portal...`);
                setTimeout(() => {
                    window.location.href = Auth.getRedirectUrl(user.role);
                }, 450);
            } catch (error) {
                if (error.code === 'ACCOUNT_NOT_ACTIVATED') {
                    elements.activateIdentifier.value = usernameOrEmail;
                    setMode('activate', { preserveAlert: true, syncIdentifier: false });
                    UI.showAlert(
                        'Your account requires first-time activation. Please enter your temporary password and set a permanent password below.',
                        'warning'
                    );
                } else {
                    UI.showError(error.message || 'Sign in failed. Please check your credentials and try again.');
                }
                STATE.isSubmitting = false;
                UI.hideLoading('loginBtn');
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
