(() => {
  const apiBase = ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://localhost:8080'
    : 'https://smart-attendance-1d1r.onrender.com';
  const form = document.querySelector('#registerForm');
  const alertBox = document.querySelector('#registerAlert');
  if (!form || !alertBox) return;
  let role = document.querySelector('.role-tab.active')?.dataset.role || 'STUDENT';
  const show = (message, error = false) => {
    alertBox.textContent = message;
    alertBox.hidden = false;
    alertBox.classList.toggle('error', error);
  };
  document.querySelectorAll('.role-tab[data-role]').forEach(tab => tab.addEventListener('click', () => {
    role = tab.dataset.role;
    document.querySelectorAll('.role-tab[data-role]').forEach(item => {
      const active = item === tab;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
    });
    const student = role === 'STUDENT';
    document.querySelector('#semesterGroup').hidden = !student;
    document.querySelector('#semester').required = student;
    document.querySelector('#subjectGroup').hidden = student;
    document.querySelector('#subject').disabled = student;
    document.querySelector('#subject').required = !student;
    alertBox.hidden = true;
  }));
  document.querySelectorAll('[data-target]').forEach(button => button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.target);
    if (!input) return;
    input.type = input.type === 'password' ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(input.type === 'text'));
  }));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    alertBox.hidden = true;
    const values = new FormData(form);
    const email = String(values.get('email') || '').trim().toLowerCase();
    const username = email.split('@')[0].replace(/[^A-Za-z0-9._-]/g, '').slice(0, 50).padEnd(3, '0');
    const newPassword = String(values.get('newPassword') || '');
    const confirmPassword = String(values.get('confirmPassword') || '');
    if (newPassword !== confirmPassword) { show('New password and confirmation do not match.', true); return; }
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const response = await fetch(`${apiBase}/api/auth/activate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: email, temporaryPassword: values.get('temporaryPassword'), newPassword, confirmPassword, role, acceptedPolicy: true })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not activate account. Check the email and temporary password.');
      localStorage.setItem('jwt_token', data.token);
      localStorage.setItem('user_info', JSON.stringify({ username: data.username, email: data.email, role: data.role, employeeId: data.employeeId || null, id: data.id || null, activated: data.activated !== false }));
      if (role === 'STUDENT') {
        const profileResponse = await fetch(`${apiBase}/api/students`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token}` },
          body: JSON.stringify({ name: String(values.get('fullName') || '').trim(), email, phoneNumber: String(values.get('phone') || '').trim(), username: data.username, semester: Number(values.get('semester')), age: Number(values.get('age')) })
        });
        const profile = await profileResponse.json().catch(() => ({}));
        if (!profileResponse.ok) throw new Error(profile.message || 'Account activated, but the student profile could not be saved. Sign in and contact an administrator.');
      }
      show('Account activated successfully. Redirecting to sign in…');
      setTimeout(() => { location.href = 'login.html'; }, 1500);
    } catch (error) { show(error.message, true); }
    finally { submit.disabled = false; }
  });
})();
