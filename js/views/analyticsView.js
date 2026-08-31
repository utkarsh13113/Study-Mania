/**
 * STUDY MANIA — ANALYTICS VIEW CONTROLLER
 * Full analytical dashboards, Chart.js integrations, trend lines, subject distribution, and milestone badges.
 */

window.AnalyticsView = {
  weeklyTrendChart: null,
  subjectDoughnutChart: null,
  subjectBarChart: null,

  async render() {
    const user = window.AuthManager.currentUser;
    const profile = window.AuthManager.currentProfile;
    if (!user) return;

    try {
      const [sessions, tasks, subjects] = await Promise.all([
        window.StudySessionService.getAll(user.id),
        window.TaskService.getAll(user.id),
        window.SubjectService.getAll(user.id)
      ]);

      this.renderSummaryMetrics(sessions, tasks, profile);
      this.renderWeekComparisons(sessions);
      this.renderMilestones(sessions);
      this.renderCharts(sessions, subjects);
    } catch (err) {
      console.error('Error rendering analytics:', err);
      window.App.showToast('Failed to load analytics data.', 'error');
    }
  },

  renderSummaryMetrics(sessions, tasks, profile) {
    // 1. Total Study Time
    const totalSeconds = sessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0);
    const totalEl = document.getElementById('analytics-total-time');
    if (totalEl) totalEl.textContent = window.Formatters.formatDuration(totalSeconds, 'human');

    // 2. Daily Average (past 14 active days or sessions span)
    const uniqueDays = new Set();
    sessions.forEach((s) => {
      if (s.started_at) uniqueDays.add(window.Calculations.getDateKey(new Date(s.started_at)));
    });
    const divisor = Math.max(1, Math.min(30, uniqueDays.size || 1));
    const dailyAvgSeconds = Math.round(totalSeconds / divisor);
    const avgEl = document.getElementById('analytics-daily-avg');
    if (avgEl) avgEl.textContent = window.Formatters.formatDuration(dailyAvgSeconds, 'short');

    // 3. Task Completion Rate
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.completed).length;
    const taskRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const taskRateEl = document.getElementById('analytics-task-rate');
    if (taskRateEl) taskRateEl.textContent = `${taskRate}%`;
    const taskSubEl = document.getElementById('analytics-task-subtext');
    if (taskSubEl) taskSubEl.textContent = `${completedTasks} of ${totalTasks} tasks completed`;

    // 4. Productivity Score
    const prodScore = window.Calculations.calculateProductivityScore(sessions, tasks, profile?.daily_goal_minutes);
    const scoreEl = document.getElementById('analytics-prod-score');
    if (scoreEl) scoreEl.textContent = `${prodScore.totalScore}/100`;

    // 5. Streaks
    const streak = window.Calculations.calculateStreak(
      sessions,
      profile?.streak_requirement,
      profile?.streak_min_minutes,
      profile?.daily_goal_minutes
    );
    const streakEl = document.getElementById('analytics-streak-display');
    if (streakEl) streakEl.textContent = `${streak.currentStreak} Days (Record: ${streak.longestStreak})`;

    // 6. Most Productive Day of the Week
    const dayTotals = [0, 0, 0, 0, 0, 0, 0]; // Sun..Sat
    sessions.forEach((s) => {
      if (s.started_at) {
        const dayIdx = new Date(s.started_at).getDay();
        dayTotals[dayIdx] += s.duration_seconds || 0;
      }
    });
    let maxIdx = 0;
    let maxVal = 0;
    dayTotals.forEach((val, idx) => {
      if (val > maxVal) {
        maxVal = val;
        maxIdx = idx;
      }
    });
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const bestDayEl = document.getElementById('analytics-best-day');
    if (bestDayEl) bestDayEl.textContent = maxVal > 0 ? dayNames[maxIdx] : '—';
  },

  renderWeekComparisons(sessions) {
    const comp = window.Calculations.calculateWeekComparison(sessions);

    const thisWeekEl = document.getElementById('analytics-this-week-time');
    const lastWeekEl = document.getElementById('analytics-last-week-time');
    const changeBadge = document.getElementById('analytics-week-change-badge');

    if (thisWeekEl) thisWeekEl.textContent = window.Formatters.formatDuration(comp.thisWeekSeconds, 'short');
    if (lastWeekEl) lastWeekEl.textContent = window.Formatters.formatDuration(comp.lastWeekSeconds, 'short');

    if (changeBadge) {
      const sign = comp.percentChange > 0 ? '+' : '';
      changeBadge.textContent = `${sign}${comp.percentChange}%`;
      changeBadge.className = `badge ${comp.isIncrease ? 'badge-p4' : 'badge-p2'}`;
    }
  },

  renderMilestones(sessions) {
    const container = document.getElementById('analytics-milestones-container');
    if (!container) return;

    const totalSeconds = sessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0);
    const milestones = window.Calculations.calculateMilestones(totalSeconds);

    container.innerHTML = milestones
      .map((m) => `
        <div class="card" style="padding: 14px; background: var(--bg-elevated); border-color: ${m.unlocked ? 'var(--color-success)' : 'var(--border-subtle)'};">
          <div class="flex items-center justify-between mb-2">
            <span style="font-size: 0.875rem; font-weight: 600; color: ${m.unlocked ? 'var(--color-success)' : 'var(--text-primary)'};">
              ${m.unlocked ? '🏆' : '🔒'} ${window.Formatters.escapeHTML(m.label)}
            </span>
            <span class="font-mono text-muted" style="font-size: 0.75rem;">${m.progress}%</span>
          </div>
          <div class="progress-bar-bg" style="height: 6px;">
            <div class="progress-bar-fill" style="width: ${m.progress}%; background: ${m.unlocked ? 'var(--color-success)' : 'var(--accent-gradient)'};"></div>
          </div>
        </div>
      `)
      .join('');
  },

  renderCharts(sessions, subjects) {
    // 1. Weekly Trend Line Chart
    const trendCanvas = document.getElementById('analytics-trend-chart');
    if (trendCanvas && window.Chart) {
      if (this.weeklyTrendChart) this.weeklyTrendChart.destroy();

      const daysLabels = [];
      const daysHours = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = window.Calculations.getDateKey(d);
        daysLabels.push(d.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' }));

        const daySecs = sessions.reduce((acc, s) => {
          if (!s.started_at) return acc;
          const sKey = window.Calculations.getDateKey(new Date(s.started_at));
          return sKey === key ? acc + (s.duration_seconds || 0) : acc;
        }, 0);
        daysHours.push(Number((daySecs / 3600).toFixed(1)));
      }

      const ctx = trendCanvas.getContext('2d');
      this.weeklyTrendChart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: daysLabels,
          datasets: [
            {
              label: 'Study Hours',
              data: daysHours,
              borderColor: '#3b82f6',
              backgroundColor: 'rgba(59, 130, 246, 0.12)',
              borderWidth: 2,
              fill: true,
              tension: 0.35,
              pointRadius: 3
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } },
            y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' }, beginAtZero: true }
          }
        }
      });
    }

    // 2. Subject Breakdown Doughnut Chart
    const breakdown = window.Calculations.calculateSubjectBreakdown(sessions, subjects);
    const doughnutCanvas = document.getElementById('analytics-subject-doughnut');
    if (doughnutCanvas && window.Chart) {
      if (this.subjectDoughnutChart) this.subjectDoughnutChart.destroy();

      const labels = breakdown.length > 0 ? breakdown.map((b) => b.name) : ['No Data'];
      const data = breakdown.length > 0 ? breakdown.map((b) => Number((b.totalSeconds / 3600).toFixed(1))) : [1];
      const colors = breakdown.length > 0 ? breakdown.map((b) => b.color) : ['#1e293b'];

      const ctx = doughnutCanvas.getContext('2d');
      this.subjectDoughnutChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{ data, backgroundColor: colors, borderWidth: 0 }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { color: '#94a3b8', boxWidth: 12 } }
          },
          cutout: '65%'
        }
      });
    }

    // 3. Subject Duration Bar Chart
    const barCanvas = document.getElementById('analytics-subject-bar');
    if (barCanvas && window.Chart) {
      if (this.subjectBarChart) this.subjectBarChart.destroy();

      const labels = breakdown.map((b) => b.name);
      const data = breakdown.map((b) => Number((b.totalSeconds / 3600).toFixed(1)));
      const colors = breakdown.map((b) => b.color);

      const ctx = barCanvas.getContext('2d');
      this.subjectBarChart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [{ label: 'Hours', data, backgroundColor: colors, borderRadius: 6 }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' }, beginAtZero: true },
            y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } }
          }
        }
      });
    }
  }
};
