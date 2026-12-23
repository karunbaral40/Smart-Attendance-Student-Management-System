async function loadMyAttendance() {
    if (!Auth.hasRole('STUDENT')) { window.location.replace('dashboard.html'); return; }
    const user = Auth.getUser();
    document.getElementById('header-user-name').textContent = user?.username || 'Student';
    document.getElementById('user-avatar').textContent = (user?.username || 'S').slice(0, 1).toUpperCase();
    document.getElementById('today-label').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase();
    try {
        const payload = await Api.get('/api/attendance/me');
        const summary = payload?.summary;
        const history = Array.isArray(payload?.history) ? payload.history : [];
        if (!summary) throw new Error('Attendance summary was not returned by the server.');
        const metrics = [['Attendance rate', `${Number(summary.percentage).toFixed(1)}%`, 'percent', 'blue'], ['Classes attended', summary.present, 'circle-check', 'green'], ['Absent', summary.absent, 'circle-x', 'red'], ['Late arrivals', summary.late, 'clock-3', 'orange']];
        document.getElementById('student-summary').innerHTML = metrics.map(([label, value, icon, color]) => `<article class="stat-card"><span class="stat-icon ${color}"><i data-lucide="${icon}"></i></span><div class="stat-info"><span class="stat-label">${label}</span><strong class="stat-value">${value}</strong><span class="stat-caption">${summary.totalClasses} recorded classes</span></div></article>`).join('');
        document.getElementById('student-summary').hidden = false;
        document.getElementById('records-count').textContent = `${history.length} ${history.length === 1 ? 'record' : 'records'}`;
        const body = document.getElementById('history');
        if (!history.length) document.getElementById('history-empty').hidden = false;
        body.innerHTML = history.map(row => `<tr><td>${UI.escapeHtml(row.attendanceDate || '—')}</td><td><strong>${UI.escapeHtml(row.courseName || 'Course')}</strong></td><td><span class="attendance-pill ${String(row.status).toLowerCase()}">${UI.escapeHtml(row.status || 'Unknown')}</span></td></tr>`).join('');
        if (window.lucide) lucide.createIcons();
    } catch (error) {
        UI.showError(`Could not load your attendance: ${error.message}`);
        document.getElementById('history-empty').hidden = false;
        document.getElementById('history-empty').textContent = 'Attendance data is unavailable. Please try again later.';
    } finally { document.getElementById('loading-indicator').hidden = true; }
}

document.addEventListener('DOMContentLoaded', () => {
    Router.init();
    document.getElementById('mobile-toggle')?.addEventListener('click', () => document.getElementById('sidebar')?.classList.toggle('open'));
    loadMyAttendance();
});
