const summaryText = document.querySelector('#summary');
const historyBody = document.querySelector('#history');

async function loadMyAttendance() {
  try {
    const { summary, history } = await Api.get('/api/attendance/me');
    summaryText.textContent =
      `${summary.studentName}: ${summary.percentage.toFixed(1)}% ` +
      `(${summary.present} present, ${summary.absent} absent, ${summary.late} late)`;

    for (const record of history) {
      const row = historyBody.insertRow();
      for (const value of [record.attendanceDate, record.courseName, record.status]) {
        row.insertCell().textContent = value;
      }
    }
  } catch (error) {
    summaryText.textContent = error.message;
  }
}

Router.init();
loadMyAttendance();
