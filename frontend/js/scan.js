(() => {
  const apiBase = ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://localhost:8080'
    : 'https://smart-attendance-1d1r.onrender.com';
  const token = new URLSearchParams(location.search).get('token') || '';
  const form = document.querySelector('#scan-login');
  const message = document.querySelector('#scan-message');
  const show = (text, error = false) => { message.textContent = text; message.classList.add('visible'); message.classList.toggle('error', error); };
  if (!token) { show('This attendance link is missing its QR token. Scan the current class QR code again.', true); form.hidden = true; return; }

  async function getLocation() {
    try {
      const { coords } = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000 }));
      return { latitude: String(coords.latitude), longitude: String(coords.longitude), accuracy: String(coords.accuracy) };
    } catch { return {}; }
  }

  async function verify(accessToken) {
    const place = await getLocation();
    const response = await fetch(`${apiBase}/api/attendance/sessions/verify`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ token, ...place })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      // The QR code changes every few seconds, so it can expire while the student types a password
      if (result.message === 'Invalid attendance QR code') throw new Error('This QR code has changed. Scan the new one on the screen.');
      throw new Error(result.message || 'Attendance could not be verified.');
    }
    form.hidden = true;
    show(`Attendance marked present for ${result.course || 'this class'} on ${result.date || 'today'}.`);
  }

  const savedToken = localStorage.getItem('jwt_token');
  let savedUser = null;
  try { savedUser = JSON.parse(localStorage.getItem('user_info') || 'null'); } catch {}
  if (savedToken && savedUser?.role === 'STUDENT') {
    form.hidden = true;
    verify(savedToken).catch(error => { form.hidden = false; show(error.message, true); });
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    message.classList.remove('visible', 'error');
    const button = form.querySelector('button'); button.disabled = true;
    try {
      const response = await fetch(`${apiBase}/api/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameOrEmail: document.querySelector('#scan-identifier').value.trim(), password: document.querySelector('#scan-password').value, role: 'STUDENT' })
      });
      const auth = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(auth.message || 'Student sign in failed.');
      localStorage.setItem('jwt_token', auth.token);
      localStorage.setItem('user_info', JSON.stringify({ username: auth.username, email: auth.email, role: auth.role, id: auth.id, activated: auth.activated !== false }));
      await verify(auth.token);
    } catch (error) { show(error.message, true); }
    finally { button.disabled = false; }
  });
})();
