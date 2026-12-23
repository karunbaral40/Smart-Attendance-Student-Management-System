class Api {
    static async request(endpoint, options = {}) {
        const url = `${CONFIG.API_BASE_URL}${endpoint}`;
        const isAuthEndpoint = endpoint.startsWith('/api/auth/');

        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        const token = localStorage.getItem(CONFIG.TOKEN_KEY);
        if (token && !isAuthEndpoint) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const config = {
            ...options,
            headers
        };

        try {
            const response = await fetch(url, config);

            const isJson = response.headers.get('content-type')?.includes('application/json');
            const data = isJson ? await response.json().catch(() => null) : null;

            if ((response.status === 401 || response.status === 403) && !isAuthEndpoint) {
                // Token invalid or expired, or not authorized for a protected resource
                Auth.logout();
                throw new Error("Session expired. Please log in again.");
            }

            if (!response.ok) {
                let message = (data && data.message) || response.statusText || 'Request failed';
                if (data && data.details && typeof data.details === 'object') {
                    const detailMessages = Object.values(data.details).filter(Boolean);
                    if (detailMessages.length > 0) {
                        message = detailMessages.join(' ');
                    }
                }
                const error = new Error(message);
                error.status = response.status;
                if (data && data.code) error.code = data.code;
                if (data && data.details) error.details = data.details;
                throw error;
            }

            return data;
        } catch (error) {
            if (error.name === 'TypeError') {
                const networkError = new Error('Unable to reach the authentication server. Please verify the backend is running and try again.');
                networkError.cause = error;
                throw networkError;
            }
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
