(() => {
  const expectedRole = document.currentScript?.dataset.role;
  const homes = { ADMIN: 'admin.html', TEACHER: 'teacher.html', STUDENT: 'student.html' };
  document.documentElement.classList.add('auth-pending');

  let user = null;
  try { user = JSON.parse(localStorage.getItem('user_info') || 'null'); } catch {}
  const token = localStorage.getItem('jwt_token');

  if (!token || !user || !homes[user.role]) {
    location.replace('login.html');
    return;
  }
  if (user.role !== expectedRole) {
    location.replace(homes[user.role]);
    return;
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.classList.remove('auth-pending');
  }, { once: true });
})();
