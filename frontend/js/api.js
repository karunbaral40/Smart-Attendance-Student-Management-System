class Api {
    static async request(endpoint, options = {}) {
        const url = `${CONFIG.API_BASE_URL}${endpoint}`;
        
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        const token = localStorage.getItem(CONFIG.TOKEN_KEY);
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const config = {
            ...options,
            headers
        };

        try {
            const response = await fetch(url, config);

            if (response.status === 401 || response.status === 403) {
                // Token invalid or expired, or not authorized
                Auth.logout();
                throw new Error("Session expired. Please log in again.");
            }

            const isJson = response.headers.get('content-type')?.includes('application/json');
            const data = isJson ? await response.json() : null;

            if (!response.ok) {
                const error = (data && data.message) || response.statusText;
                throw new Error(error);
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    static get(endpoint, options = {}) {
        return this.request(endpoint, { method: 'GET', ...options });
    }

    static post(endpoint, body, options = {}) {
        return this.request(endpoint, { method: 'POST', body: JSON.stringify(body), ...options });
    }

    static put(endpoint, body, options = {}) {
        return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body), ...options });
    }

    static delete(endpoint, options = {}) {
        return this.request(endpoint, { method: 'DELETE', ...options });
    }
}
