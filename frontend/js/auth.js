class Auth {
    static async login(usernameOrEmail, password) {
        try {
            const response = await Api.post('/api/auth/login', { usernameOrEmail, password });
            
            // Save token and user info
            localStorage.setItem(CONFIG.TOKEN_KEY, response.token);
            const userInfo = {
                username: response.username,
                email: response.email,
                role: response.role
            };
            localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(userInfo));
            
            return true;
        } catch (error) {
            throw error;
        }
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
