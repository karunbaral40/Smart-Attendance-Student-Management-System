(() => {
  const apiBase = ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://localhost:8080'
    : 'https://smart-attendance-1d1r.onrender.com';
  const form = document.querySelector('#registerForm');
  const alertBox = document.querySelector('#registerAlert');
  if (!form || !alertBox) return;

  const syllabus = {
    '1st Semester': ['Computer Fundamentals & Applications', 'Society and Technology', 'English I', 'Mathematics I', 'Digital Logic'],
    '2nd Semester': ['C Programming', 'Financial Accounting', 'English II', 'Mathematics II', 'Microprocessor and Computer Architecture'],
    '3rd Semester': ['Data Structures and Algorithms', 'Probability and Statistics', 'System Analysis and Design', 'OOP in Java', 'Web Technology'],
    '4th Semester': ['Operating System', 'Numerical Methods', 'Software Engineering', 'Scripting Language', 'Database Management System', 'Project I'],
    '5th Semester': ['MIS and E-Business', 'DotNet Technology', 'Computer Networking', 'Introduction to Management', 'Computer Graphics and Animation'],
    '6th Semester': ['Mobile Programming', 'Distributed System', 'Applied Economics', 'Advanced Java Programming', 'Network Programming', 'Project II'],
    '7th Semester': ['Cyber Law and Professional Ethics', 'Cloud Computing', 'Internship', 'Elective I (Image Processing / Database Admin / etc.)', 'Elective II (Network Admin / E-Governance / etc.)'],
    '8th Semester': ['Operations Research', 'Project III', 'Elective III (GIS / Multimedia / etc.)', 'Elective IV (IT in Banking / etc.)']
  };
  let role = document.querySelector('.role-tab.active')?.dataset.role || 'STUDENT';
  const show = (message, type = 'error') => {
    alertBox.textContent = message;
    alertBox.hidden = false;
    alertBox.classList.toggle('error', type === 'error');
    alertBox.classList.toggle('success', type === 'success');
  };
  const hideMessage = () => { alertBox.hidden = true; };

  function renderTeacherSemesters() {
    const grid = document.querySelector('#teacherSemesterGrid');
    grid.innerHTML = Object.keys(syllabus).map(semester => `
      <label class="semester-choice"><input type="checkbox" name="teacherSemester" value="${semester}"><span>${semester.replace(' Semester', ' Sem')}</span></label>
    `).join('');
    grid.addEventListener('change', renderTeacherSubjects);
  }

  function renderTeacherSubjects() {
    const selectedSemesters = [...document.querySelectorAll('input[name="teacherSemester"]:checked')].map(input => input.value);
    const selectedSubjects = new Set([...document.querySelectorAll('input[name="teacherSubject"]:checked')].map(input => `${input.dataset.semester}|${input.value}`));
    const box = document.querySelector('#teacherSubjectsBox');
    if (!selectedSemesters.length) {
      box.textContent = 'Select one or more Teaching Semesters above to choose subjects.';
      return;
    }
    box.innerHTML = selectedSemesters.map(semester => `
      <section class="subject-semester"><h3>${semester}</h3><div class="subject-grid">
        ${syllabus[semester].map(subject => {
          const checked = selectedSubjects.has(`${semester}|${subject}`) ? ' checked' : '';
          return `<label class="subject-option"><input type="checkbox" name="teacherSubject" data-semester="${semester}" value="${subject.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"${checked}><span>${subject}</span></label>`;
        }).join('')}
      </div></section>
    `).join('');
  }

  function setRole(nextRole) {
    role = nextRole;
    document.querySelectorAll('.role-tab[data-role]').forEach(tab => {
      const active = tab.dataset.role === role;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    const student = role === 'STUDENT';
    document.querySelector('#semesterGroup').hidden = !student;
    document.querySelector('#semester').required = student;
    document.querySelector('#subjectGroup').hidden = student;
    document.querySelector('#teacherSemesterGrid').querySelectorAll('input').forEach(input => { input.disabled = student; input.required = false; });
    document.querySelector('#registerSubmit').textContent = `Register as ${student ? 'Student' : 'Teacher'}`;
    hideMessage();
  }

  async function request(path, token, method, body) {
    const response = await fetch(`${apiBase}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || `Could not save your profile (${response.status}).`);
    return result;
  }

  renderTeacherSemesters();
  document.querySelectorAll('.role-tab[data-role]').forEach(tab => tab.addEventListener('click', () => setRole(tab.dataset.role)));
  document.querySelectorAll('[data-password-target]').forEach(button => button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.passwordTarget);
    if (!input) return;
    input.type = input.type === 'password' ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(input.type === 'text'));
  }));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    hideMessage();
    const values = new FormData(form);
    const email = String(values.get('email') || '').trim().toLowerCase();
    const phone = String(values.get('phone') || '').trim();
    const fullName = String(values.get('fullName') || '').trim();
    const newPassword = String(values.get('newPassword') || '');
    const confirmPassword = String(values.get('confirmPassword') || '');
    const semesters = [...document.querySelectorAll('input[name="teacherSemester"]:checked')].map(input => input.value);
    const subjects = [...document.querySelectorAll('input[name="teacherSubject"]:checked')].map(input => ({ semester: input.dataset.semester, courseName: input.value }));
    if (!form.reportValidity()) return;
    if (newPassword !== confirmPassword) { show('New Password and Confirm Password do not match.'); return; }
    if (role === 'TEACHER' && (!semesters.length || !subjects.length)) { show('Teachers must select at least one Teaching Semester and one Subject.'); return; }

    const button = document.querySelector('#registerSubmit');
    button.disabled = true;
    button.innerHTML = '<i data-lucide="loader-circle"></i> Activating account…';
    if (window.lucide) lucide.createIcons();
    let activationSucceeded = false;
    try {
      const response = await fetch(`${apiBase}/api/auth/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: email, temporaryPassword: values.get('temporaryPassword'), newPassword, confirmPassword, role, acceptedPolicy: values.get('acceptedPolicy') === 'on' })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not activate account. Check your email and temporary password.');
      activationSucceeded = true;
      const token = data.token;

      if (role === 'STUDENT') {
        const profile = { name: fullName, email, phoneNumber: phone, username: data.username, semester: Number(values.get('semester')), age: Number(values.get('age')) || null };
        const existing = await fetch(`${apiBase}/api/students/me`, { headers: { Authorization: `Bearer ${token}` } });
        if (existing.ok) await request('/api/students/me', token, 'PUT', { name: fullName, phoneNumber: phone, address: '', age: Number(values.get('age')) || null });
        else if (existing.status === 404) await request('/api/students', token, 'POST', profile);
        else { const error = await existing.json().catch(() => ({})); throw new Error(error.message || 'Could not load the student profile.'); }
      } else {
        await request('/api/teacher-portal/me/profile', token, 'PUT', { fullName, phoneNumber: phone, age: Number(values.get('age')) || null, bio: '' });
        await request('/api/teacher-portal/me/assignments', token, 'PUT', { courses: subjects });
      }

      localStorage.setItem('jwt_token', token);
      localStorage.setItem('user_info', JSON.stringify({ username: data.username, email: data.email, role: data.role, employeeId: data.employeeId || null, id: data.id || null, activated: data.activated !== false }));
      show('Account activated and profile saved. Redirecting to sign in…', 'success');
      setTimeout(() => { location.href = 'login.html'; }, 1200);
    } catch (error) {
      show(activationSucceeded
        ? `Your account was activated, but profile setup did not finish: ${error.message} Sign in and contact your administrator for help.`
        : (error.message || 'Account activation failed. Please try again.'));
    } finally {
      button.disabled = false;
      button.textContent = `Register as ${role === 'STUDENT' ? 'Student' : 'Teacher'}`;
    }
  });
  if (window.lucide) lucide.createIcons();
})();
