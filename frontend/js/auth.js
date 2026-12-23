class Auth {
    static saveSession(response) {
        localStorage.setItem(CONFIG.TOKEN_KEY, response.token);
        const userInfo = {
            username: response.username,
            email: response.email,
            role: response.role,
            employeeId: response.employeeId || null,
            id: response.id || null,
            activated: response.activated !== false
        };
        localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(userInfo));
        return userInfo;
    }

    static async login(usernameOrEmail, password, role = null) {
        const payload = { usernameOrEmail, password };
        if (role) {
            payload.role = role;
        }
        const response = await Api.post('/api/auth/login', payload);
        return this.saveSession(response);
    }

    static async activateAccount({ identifier, temporaryPassword, newPassword, confirmPassword, role, acceptedPolicy }) {
        const response = await Api.post('/api/auth/activate', {
            identifier,
            temporaryPassword,
            newPassword,
            confirmPassword,
            role,
            acceptedPolicy
        });
        return this.saveSession(response);
    }

    static getRedirectUrl(role) {
        return role === 'STUDENT' ? 'profile.html' : 'dashboard.html';
    }

    static logout() {
        localStorage.removeItem(CONFIG.TOKEN_KEY);
        localStorage.removeItem(CONFIG.USER_KEY);
        window.location.href = 'login.html';
    }

    static isAuthenticated() {
        return !!localStorage.getItem(CONFIG.TOKEN_KEY);
    }

    static getUser() {
        const user = localStorage.getItem(CONFIG.USER_KEY);
        return user ? JSON.parse(user) : null;
    }

    static checkAuth() {
        if (!this.isAuthenticated() && !window.location.pathname.includes('login.html')) {
            window.location.href = 'login.html';
        }
    }

    static hasRole(role) {
        const user = this.getUser();
        return user && user.role === role;
    }
}
