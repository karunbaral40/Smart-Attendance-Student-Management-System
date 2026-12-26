(() => {
  const host = ['localhost', '127.0.0.1'].includes(location.hostname);
  const api = host ? 'http://localhost:8080' : 'https://smart-attendance-1d1r.onrender.com';
  const form = document.querySelector('#loginForm');
  if (!form) return;
  let role = document.querySelector('#roleTabs [data-role].active')?.dataset.role || 'STUDENT';
  document.querySelectorAll('#roleTabs [data-role]').forEach((tab) => tab.addEventListener('click', () => {
    role = tab.dataset.role;
    document.querySelectorAll('#roleTabs [data-role]').forEach((item) => {
      const selected = item === tab; item.classList.toggle('active', selected); item.setAttribute('aria-selected', String(selected)); item.tabIndex = selected ? 0 : -1;
    });
  }));
  const alert = document.createElement('p'); alert.setAttribute('role', 'alert'); alert.className = 'login-alert'; alert.hidden = true;
  form.prepend(alert);
  document.querySelector('#switchToActivateBtn')?.addEventListener('click', () => {
    location.href = 'register.html';
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); alert.hidden = true;
    const button = document.querySelector('#loginBtn'); button.disabled = true;
    try {
      const response = await fetch(`${api}/api/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameOrEmail: document.querySelector('#usernameOrEmail').value.trim(), password: document.querySelector('#password').value, role })
      });
      const data = await response.json().catch(() => ({}));
      if (data.code === 'ACCOUNT_NOT_ACTIVATED') { location.href = 'register.html'; return; }
      if (!response.ok) throw new Error(data.message || 'Unable to sign in. Check your details and try again.');
      localStorage.setItem('jwt_token', data.token);
      localStorage.setItem('user_info', JSON.stringify({ username: data.username, email: data.email, role: data.role, employeeId: data.employeeId || null, id: data.id || null, activated: data.activated !== false }));
      location.href = data.role === 'ADMIN' ? 'admin.html' : data.role === 'TEACHER' ? 'teacher.html' : data.role === 'STUDENT' ? 'student.html' : 'login.html';
    } catch (error) { alert.textContent = error.message; alert.hidden = false; }
    finally { button.disabled = false; }
  });
  document.querySelectorAll('[data-target]').forEach((button) => button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.target); if (input) input.type = input.type === 'password' ? 'text' : 'password';
  }));
})();
