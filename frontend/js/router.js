class Router {
    static init() {
        Auth.checkAuth();
        const user = Auth.getUser();
        const page = window.location.pathname.split('/').pop() || 'dashboard.html';
        const permissions = {
            'users.html': ['ADMIN'], 'departments.html': ['ADMIN'], 'enrollments.html': ['ADMIN'],
            'students.html': ['ADMIN', 'TEACHER'], 'reports.html': ['ADMIN', 'TEACHER'],
            'profile.html': ['STUDENT'], 'dashboard.html': ['ADMIN', 'TEACHER'],
            'attendance.html': ['ADMIN', 'TEACHER', 'STUDENT'], 'courses.html': ['ADMIN', 'TEACHER', 'STUDENT']
        };
        if (permissions[page] && !permissions[page].includes(user?.role)) {
            window.location.replace(Auth.getRedirectUrl(user?.role));
            return;
        }
        this.renderSidebar();
        this.setupUserMenu();
        this.highlightActiveMenu();
    }

    static renderSidebar() {
        const user = Auth.getUser();
        const role = user ? user.role : '';
        if (role === 'ADMIN') document.body.classList.add('admin-shell');
        const sidebar = document.getElementById('sidebar-menu');
        if (!sidebar) return;

        let menuHtml = '';

        if (role === 'ADMIN') {
            sidebar.innerHTML = `
                <div class="nav-section-label">OVERVIEW</div>
                <a href="dashboard.html" class="menu-item" data-page="dashboard.html"><i data-lucide="layout-dashboard"></i>Dashboard</a>
                <a href="attendance.html" class="menu-item" data-page="attendance.html"><i data-lucide="qr-code"></i>QR Attendance</a>
                <div class="nav-section-label">TU BCA MANAGEMENT</div>
                <a href="students.html" class="menu-item" data-page="students.html"><i data-lucide="graduation-cap"></i>Students (BCA)</a>
                <a href="users.html" class="menu-item" data-page="users.html"><i data-lucide="presentation"></i>Teachers (BCA)</a>
                <div class="nav-section-label">ACCOUNT PORTAL</div>
                <a href="register.html" class="menu-item" data-page="register.html"><i data-lucide="user-round-plus"></i>Create Account</a>
                <div class="nav-section-label">ANALYTICS</div>
                <a href="reports.html" class="menu-item" data-page="reports.html"><i data-lucide="file-chart-column"></i>Attendance Reports</a>`;
            if (window.lucide) lucide.createIcons();
            return;
        }

        // Common menu
        menuHtml += `
            <a href="dashboard.html" class="menu-item" data-page="dashboard.html">
                <i data-lucide="layout-dashboard"></i> Dashboard
            </a>
        `;

        if (role === 'ADMIN') {
            menuHtml += `
                <a href="departments.html" class="menu-item" data-page="departments.html">
                    <i data-lucide="building-2"></i> Departments
                </a>
                <a href="courses.html" class="menu-item" data-page="courses.html">
                    <i data-lucide="book-open"></i> Courses
                </a>
                <a href="users.html" class="menu-item" data-page="users.html">
                    <i data-lucide="users"></i> Users
                </a>
                <a href="students.html" class="menu-item" data-page="students.html">
                    <i data-lucide="graduation-cap"></i> Students
                </a>
                <a href="enrollments.html" class="menu-item" data-page="enrollments.html">
                    <i data-lucide="user-plus"></i> Enrollments
                </a>
                <a href="attendance.html" class="menu-item" data-page="attendance.html">
                    <i data-lucide="check-square"></i> Attendance
                </a>
                <a href="reports.html" class="menu-item" data-page="reports.html">
                    <i data-lucide="bar-chart-3"></i> Reports
                </a>
            `;
        } else if (role === 'TEACHER') {
            menuHtml += `
                <a href="courses.html" class="menu-item" data-page="courses.html">
                    <i data-lucide="book-open"></i> Courses
                </a>
                <a href="students.html" class="menu-item" data-page="students.html">
                    <i data-lucide="graduation-cap"></i> Students
                </a>
                <a href="attendance.html" class="menu-item" data-page="attendance.html">
                    <i data-lucide="check-square"></i> Attendance
                </a>
                <a href="reports.html" class="menu-item" data-page="reports.html">
                    <i data-lucide="bar-chart-3"></i> Reports
                </a>
            `;
        } else if (role === 'STUDENT') {
            menuHtml += `
                <a href="profile.html" class="menu-item" data-page="profile.html">
                    <i data-lucide="user"></i> My Attendance
                </a>
            `;
        }

        sidebar.innerHTML = menuHtml;
        if (window.lucide) {
            lucide.createIcons();
        }
    }

    static highlightActiveMenu() {
        const path = window.location.pathname;
        const page = path.split('/').pop() || 'dashboard.html';
        
        const items = document.querySelectorAll('.menu-item');
        items.forEach(item => {
            if (item.getAttribute('data-page') === page) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }

    static setupUserMenu() {
        const user = Auth.getUser();
        if (!user) return;

        const userNameEl = document.getElementById('header-user-name');
        const userRoleEl = document.getElementById('header-user-role');
        
        if (userNameEl) userNameEl.textContent = user.username;
        if (userRoleEl) userRoleEl.textContent = user.role;

        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                Auth.logout();
            });
        }
    }
}
