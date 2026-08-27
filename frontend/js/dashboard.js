class Dashboard {
    static async init() {
        if (Auth.hasRole('STUDENT')) {
            window.location.href = 'profile.html';
            return;
        }

        await this.loadStats();
    }

    static async loadStats() {
        const statsContainer = document.getElementById('dashboard-stats');
        const loader = document.getElementById('loading-indicator');
        const errorContainer = document.getElementById('error-container');
        
        if (!statsContainer || !loader) return;

        loader.style.display = 'block';
        statsContainer.innerHTML = '';
        UI.clearError();

        try {
            // Note: Since there is no dedicated /stats endpoint visible in the controllers, 
            // we will fetch basic counts by requesting list endpoints if authorized.
            // If backend is large, this could be slow, but works for a prototype.
            
            let html = '';
            
            if (Auth.hasRole('ADMIN')) {
                // Fetch Students
                const students = await Api.get('/api/students').catch(() => []);
                const depts = await Api.get('/api/departments').catch(() => []);
                const courses = await Api.get('/api/courses').catch(() => []);
                const enrollments = await Api.get('/api/enrollments').catch(() => []);

                html += this.createStatCard('Total Students', students.length, 'users', 'blue');
                html += this.createStatCard('Departments', depts.length, 'building-2', 'green');
                html += this.createStatCard('Courses', courses.length, 'book-open', 'purple');
                html += this.createStatCard('Enrollments', enrollments.length, 'user-check', 'orange');
            } else if (Auth.hasRole('TEACHER')) {
                const courses = await Api.get('/api/courses').catch(() => []);
                const students = await Api.get('/api/students').catch(() => []);
                html += this.createStatCard('Available Courses', courses.length, 'book-open', 'purple');
                html += this.createStatCard('Total Students', students.length, 'users', 'blue');
            }
            
            statsContainer.innerHTML = html;
            if (window.lucide) {
                lucide.createIcons();
            }

        } catch (error) {
            UI.showError('Failed to load dashboard statistics: ' + error.message);
        } finally {
            loader.style.display = 'none';
        }
    }

    static createStatCard(label, value, icon, color) {
        // Map logical color names to CSS var names or hex
        let bgColor, iconColor;
        switch(color) {
            case 'blue': bgColor = '#e0e7ff'; iconColor = '#4f46e5'; break;
            case 'green': bgColor = '#dcfce7'; iconColor = '#16a34a'; break;
            case 'purple': bgColor = '#f3e8ff'; iconColor = '#9333ea'; break;
            case 'orange': bgColor = '#ffedd5'; iconColor = '#ea580c'; break;
            default: bgColor = '#f1f5f9'; iconColor = '#64748b';
        }

        return `
            <div class="stat-card">
                <div class="stat-icon" style="background-color: ${bgColor}; color: ${iconColor};">
                    <i data-lucide="${icon}"></i>
                </div>
                <div class="stat-info">
                    <div class="stat-label">${label}</div>
                    <div class="stat-value">${value !== undefined ? value : 0}</div>
                </div>
            </div>
        `;
    }
}
