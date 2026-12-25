(() => {
  const apiBase = ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://localhost:8080'
    : 'https://smart-attendance-1d1r.onrender.com';
  const token = localStorage.getItem('jwt_token');
  let user = null;
  try { user = JSON.parse(localStorage.getItem('user_info') || 'null'); } catch {}
  const homes = { TEACHER: 'teacher.html', STUDENT: 'student.html' };
  if (!token || !homes[user?.role]) { location.replace('login.html'); return; }
  document.querySelector('#back').href = homes[user.role];

  const form = document.querySelector('#password-form');
  const message = document.querySelector('#message');
  const show = (text, error = false) => { message.textContent = text; message.classList.add('visible'); message.classList.toggle('error', error); };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const currentPassword = document.querySelector('#current').value;
    const newPassword = document.querySelector('#new').value;
    if (newPassword !== document.querySelector('#confirm').value) { show('New passwords do not match.', true); return; }
    const button = form.querySelector('button'); button.disabled = true;
    try {
      const response = await fetch(`${apiBase}/api/account/password`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401) { location.replace('login.html'); return; }
      if (!response.ok) throw new Error(result.message || 'Could not change the password.');
      form.reset();
      show('Password changed. Use the new one next time you sign in.');
    } catch (error) { show(error.message, true); }
    finally { button.disabled = false; }
  });
})();
