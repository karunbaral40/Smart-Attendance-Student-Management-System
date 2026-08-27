class Reports {
    static courseChartInstance = null;
    static studentChartInstance = null;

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
            
            const courseSelects = [document.getElementById('report-course'), document.getElementById('low-att-course')];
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
            const data = await Api.get(`/api/reports/course/${courseId}`);
            
            // Assuming response has: courseTitle, presentCount, absentCount, lateCount, attendancePercentage
            
            const statsContainer = document.getElementById('course-stats');
            statsContainer.innerHTML = `
                ${Dashboard.createStatCard('Present', data.presentCount || 0, 'check-circle', 'green')}
                ${Dashboard.createStatCard('Absent', data.absentCount || 0, 'x-circle', 'red')}
                ${Dashboard.createStatCard('Late', data.lateCount || 0, 'clock', 'orange')}
                ${Dashboard.createStatCard('Total %', (data.attendancePercentage || 0).toFixed(2) + '%', 'percent', 'blue')}
            `;
            
            if (window.lucide) lucide.createIcons();
            document.getElementById('course-report-content').style.display = 'block';
            
            this.renderChart('courseChart', 'courseChartInstance', 
                ['Present', 'Absent', 'Late'], 
                [data.presentCount || 0, data.absentCount || 0, data.lateCount || 0],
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
            const data = await Api.get(`/api/reports/student/${studentId}`);
            
            const statsContainer = document.getElementById('student-stats');
            statsContainer.innerHTML = `
                ${Dashboard.createStatCard('Present', data.presentCount || 0, 'check-circle', 'green')}
                ${Dashboard.createStatCard('Absent', data.absentCount || 0, 'x-circle', 'red')}
                ${Dashboard.createStatCard('Late', data.lateCount || 0, 'clock', 'orange')}
                ${Dashboard.createStatCard('Overall %', (data.attendancePercentage || 0).toFixed(2) + '%', 'percent', 'blue')}
            `;
            
            if (window.lucide) lucide.createIcons();
            document.getElementById('student-report-content').style.display = 'block';
            
            this.renderChart('studentChart', 'studentChartInstance', 
                ['Present', 'Absent', 'Late'], 
                [data.presentCount || 0, data.absentCount || 0, data.lateCount || 0],
                ['#10b981', '#ef4444', '#f59e0b']
            );
            
        } catch (error) {
            UI.showToast('Error loading student report: ' + error.message, 'error');
        } finally {
            loader.style.display = 'none';
        }
    }

    static async loadLowAttendance() {
        const courseId = document.getElementById('low-att-course').value;
        const threshold = document.getElementById('threshold').value;
        
        if (!courseId) {
            UI.showToast('Please select a course', 'warning');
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
            // Assuming endpoint exists for low attendance
            const data = await Api.get(`/api/reports/low-attendance?courseId=${courseId}&threshold=${threshold}`);
            
            if (data && data.length > 0) {
                tbody.innerHTML = '';
                data.forEach(item => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${item.studentName}</td>
                        <td>${item.courseTitle}</td>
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
