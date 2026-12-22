const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);

const CONFIG = {
    API_BASE_URL: isLocal
        ? 'http://localhost:8080'
        : 'https://smart-attendance-1d1r.onrender.com',

    TOKEN_KEY: 'jwt_token',
    USER_KEY: 'user_info'
};
