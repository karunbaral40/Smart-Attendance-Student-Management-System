class Reports {
    static courseChartInstance = null;
    static studentChartInstance = null;

    static statCard(label, value, icon, tone) {
        return `<article class="stat-card"><span class="stat-icon ${tone}"><i data-lucide="${icon}"></i></span><div class="stat-info"><span class="stat-label">${label}</span><strong class="stat-value">${value}</strong></div></article>`;
    }

    static async init() {
        if (!Auth.hasRole('ADMIN') && !Auth.hasRole('TEACHER')) {
            window.location.href = 'dashboard.html';
            return;
        }

        await this.loadDependencies();
        this.setupEventListeners();
    }

    static async loadDependencies() {
        try {
            const [courses, students] = await Promise.all([
                Api.get('/api/courses'),
                Api.get('/api/students')
            ]);
            
            const courseSelects = [document.getElementById('report-course')];
            courses.forEach(c => {
                const opt = `<option value="${c.id}">${c.title}</option>`;
                courseSelects.forEach(sel => sel.innerHTML += opt);
            });

            const studentSelect = document.getElementById('report-student');
            students.forEach(s => {
                studentSelect.innerHTML += `<option value="${s.id}">${s.firstName} ${s.lastName}</option>`;
            });
        } catch (error) {
            UI.showToast('Failed to load filters', 'error');
        }
    }

    static setupEventListeners() {
        document.getElementById('btn-load-course-report').addEventListener('click', () => this.loadCourseReport());
        document.getElementById('btn-load-student-report').addEventListener('click', () => this.loadStudentReport());
        document.getElementById('btn-load-low-att').addEventListener('click', () => this.loadLowAttendance());
    }

    static async loadCourseReport() {
        const courseId = document.getElementById('report-course').value;
        if (!courseId) {
            UI.showToast('Please select a course', 'warning');
            return;
        }

        const loader = document.getElementById('loading-indicator');
        loader.style.display = 'block';
        document.getElementById('course-report-content').style.display = 'none';

        try {
            const data = await Api.get(`/api/attendance/course/${courseId}`);
            
            const statsContainer = document.getElementById('course-stats');
            statsContainer.innerHTML = `
                ${this.statCard('Present', data.present, 'check-circle', 'green')}
                ${this.statCard('Absent', data.absent, 'x-circle', 'red')}
                ${this.statCard('Late', data.late, 'clock', 'orange')}
                ${this.statCard('Average', Number(data.averagePercentage).toFixed(2) + '%', 'percent', 'blue')}
            `;
            
            if (window.lucide) lucide.createIcons();
            document.getElementById('course-report-content').style.display = 'block';
            
            this.renderChart('courseChart', 'courseChartInstance', 
                ['Present', 'Absent', 'Late'], 
                [data.present, data.absent, data.late],
                ['#10b981', '#ef4444', '#f59e0b']
            );
            
        } catch (error) {
            UI.showToast('Error loading course report: ' + error.message, 'error');
        } finally {
            loader.style.display = 'none';
        }
    }

    static async loadStudentReport() {
        const studentId = document.getElementById('report-student').value;
        if (!studentId) {
            UI.showToast('Please select a student', 'warning');
            return;
        }

        const loader = document.getElementById('loading-indicator');
        loader.style.display = 'block';
        document.getElementById('student-report-content').style.display = 'none';

        try {
            const data = await Api.get(`/api/attendance/student/${studentId}`);
            
            const statsContainer = document.getElementById('student-stats');
            statsContainer.innerHTML = `
                ${this.statCard('Present', data.present, 'check-circle', 'green')}
                ${this.statCard('Absent', data.absent, 'x-circle', 'red')}
                ${this.statCard('Late', data.late, 'clock', 'orange')}
                ${this.statCard('Overall %', Number(data.percentage).toFixed(2) + '%', 'percent', 'blue')}
            `;
            
            if (window.lucide) lucide.createIcons();
            document.getElementById('student-report-content').style.display = 'block';
            
            this.renderChart('studentChart', 'studentChartInstance', 
                ['Present', 'Absent', 'Late'], 
                [data.present, data.absent, data.late],
                ['#10b981', '#ef4444', '#f59e0b']
            );
            
        } catch (error) {
            UI.showToast('Error loading student report: ' + error.message, 'error');
        } finally {
            loader.style.display = 'none';
        }
    }

    static async loadLowAttendance() {
        const threshold = document.getElementById('threshold').value;
        if (!threshold || Number(threshold) < 0 || Number(threshold) > 100) {
            UI.showToast('Enter an attendance threshold from 0 to 100.', 'warning');
            return;
        }

        const loader = document.getElementById('loading-indicator');
        const table = document.getElementById('low-att-table');
        const tbody = document.getElementById('low-att-tbody');
        const emptyState = document.getElementById('low-att-empty');
        
        loader.style.display = 'block';
        table.style.display = 'none';
        emptyState.style.display = 'none';

        try {
            const data = await Api.get(`/api/attendance/students/below-threshold?threshold=${threshold}`);
            
            if (data && data.length > 0) {
                tbody.innerHTML = '';
                data.forEach(item => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${UI.escapeHtml(item.studentName || `Student ${item.studentId}`)}</td>
                        <td>${item.totalClasses} recorded classes</td>
                        <td><span class="badge" style="background-color: #fee2e2; color: #dc2626;">${item.attendancePercentage.toFixed(2)}%</span></td>
                    `;
                    tbody.appendChild(tr);
                });
                table.style.display = 'table';
            } else {
                emptyState.style.display = 'block';
            }
        } catch (error) {
            UI.showToast('Error loading low attendance data: ' + error.message, 'error');
        } finally {
            loader.style.display = 'none';
        }
    }

    static renderChart(canvasId, instanceVar, labels, data, colors) {
        const ctx = document.getElementById(canvasId).getContext('2d');
        
        if (this[instanceVar]) {
            this[instanceVar].destroy();
        }

        this[instanceVar] = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' }
                }
            }
        });
    }
}
