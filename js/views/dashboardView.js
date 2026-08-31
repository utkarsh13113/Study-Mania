/**
 * STUDY MANIA — DASHBOARD VIEW CONTROLLER
 * Real-time personalized dashboard with study metrics, quick-start timer, schedule, and charts.
 */

window.DashboardView = {
  weeklyChart: null,
  subjectChart: null,

  async render() {
    const user = window.AuthManager.currentUser;
    const profile = window.AuthManager.currentProfile;
    const settings = window.AuthManager.currentSettings;
    if (!user) return;

    // Set Greeting
    const greetingEl = document.getElementById('dash-greeting');
    if (greetingEl) {
      greetingEl.innerHTML = window.Formatters.getGreeting(profile?.name || 'Student');
    }

    // Apply Layout Class
    const layout = settings?.dashboard_layout || 'balanced';
    const gridEl = document.getElementById('dashboard-layout-container');
    if (gridEl) {
      gridEl.className = `dashboard-grid layout-${layout}`;
    }

    // Load data in parallel
    try {
      const [sessions, tasks, events, subjects, notes] = await Promise.all([
        window.StudySessionService.getAll(user.id),
        window.TaskService.getAll(user.id),
        window.CalendarService.getAll(user.id),
        window.SubjectService.getAll(user.id),
        window.NotesService.getAll(user.id, { limit: 3 })
      ]);

      this.renderMetrics(sessions, tasks, profile);
      this.renderSchedule(events);
      this.renderDeadlines(tasks, events);
      this.renderRecentNotes(notes);
      this.renderCharts(sessions, subjects);
    } catch (err) {
      console.error('Error rendering dashboard:', err);
      window.App.showToast('Failed to load dashboard data.', 'error');
    }
  },

  renderMetrics(sessions, tasks, profile) {
    const dailyGoalSeconds = (profile?.daily_goal_minutes || 120) * 60;
    const todayStudySeconds = window.Calculations.getTodayStudySeconds(sessions);
    const goalPercent = Math.min(100, Math.round((todayStudySeconds / (dailyGoalSeconds || 1)) * 100));

    // Today's Study Time
    const todayEl = document.getElementById('dash-today-time');
    if (todayEl) {
      todayEl.textContent = window.Formatters.formatDuration(todayStudySeconds, 'short');
    }

    // Goal Progress Bar & Text
    const goalTextEl = document.getElementById('dash-goal-text');
    if (goalTextEl) {
      goalTextEl.textContent = `${window.Formatters.formatDuration(todayStudySeconds, 'short')} / ${window.Formatters.formatDuration(dailyGoalSeconds, 'short')} (${goalPercent}%)`;
    }
    const goalBarEl = document.getElementById('dash-goal-progress-bar');
    if (goalBarEl) {
      goalBarEl.style.width = `${goalPercent}%`;
    }

    // Tasks Metric
    const pendingTasks = tasks.filter((t) => !t.completed).length;
    const completedTasks = tasks.filter((t) => t.completed).length;
    const taskEl = document.getElementById('dash-tasks-count');
    if (taskEl) {
      taskEl.textContent = `${pendingTasks} pending`;
    }
    const taskSubEl = document.getElementById('dash-tasks-subtext');
    if (taskSubEl) {
      taskSubEl.textContent = `${completedTasks} completed`;
    }

    // Streak Metric
    const streakData = window.Calculations.calculateStreak(
      sessions,
      profile?.streak_requirement,
      profile?.streak_min_minutes,
      profile?.daily_goal_minutes
    );
    const streakEl = document.getElementById('dash-streak-count');
    if (streakEl) {
      streakEl.textContent = `${streakData.currentStreak} ${streakData.currentStreak === 1 ? 'day' : 'days'}`;
    }
    const streakSubEl = document.getElementById('dash-streak-subtext');
    if (streakSubEl) {
      streakSubEl.textContent = `Best: ${streakData.longestStreak} days`;
    }
  },

  renderSchedule(events) {
    const container = document.getElementById('dash-today-schedule');
    if (!container) return;

    const todayKey = window.Calculations.getDateKey(new Date());
    const todayEvents = events.filter((e) => {
      const eKey = window.Calculations.getDateKey(new Date(e.start_time));
      return eKey === todayKey;
    });

    if (todayEvents.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding: 20px 0;">
          <p class="text-muted" style="font-size: 0.875rem;">No events scheduled for today.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = todayEvents
      .map((e) => {
        const timeStr = e.all_day ? 'All Day' : window.Formatters.formatTime(e.start_time);
        const subBadge = window.Formatters.getSubjectBadge(e.subjects);
        return `
          <div class="schedule-item flex items-center justify-between" style="padding: 8px 12px; background: var(--bg-elevated); border-radius: var(--radius-md); margin-bottom: 8px;">
            <div class="flex items-center gap-3">
              <span class="font-mono text-accent" style="font-size: 0.8125rem;">${timeStr}</span>
              <span style="font-weight: 500; font-size: 0.875rem;">${window.Formatters.escapeHTML(e.title)}</span>
            </div>
            ${subBadge}
          </div>
        `;
      })
      .join('');
  },

  renderDeadlines(tasks, events) {
    const container = document.getElementById('dash-upcoming-deadlines');
    if (!container) return;

    const now = new Date();
    const futureLimit = new Date();
    futureLimit.setDate(futureLimit.getDate() + 7);

    // Upcoming tasks with due date
    const dueTasks = tasks
      .filter((t) => !t.completed && t.due_date && new Date(t.due_date) >= now && new Date(t.due_date) <= futureLimit)
      .map((t) => ({
        title: t.title,
        date: t.due_date,
        type: 'task',
        subject: t.subjects
      }));

    // Upcoming exams/deadlines from calendar
    const calDeadlines = events
      .filter((e) => (e.event_type === 'deadline' || e.event_type === 'exam') && new Date(e.start_time) >= now && new Date(e.start_time) <= futureLimit)
      .map((e) => ({
        title: e.title,
        date: e.start_time,
        type: e.event_type,
        subject: e.subjects
      }));

    const combined = [...dueTasks, ...calDeadlines].sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 5);

    if (combined.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding: 20px 0;">
          <p class="text-muted" style="font-size: 0.875rem;">No upcoming deadlines in the next 7 days.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = combined
      .map((item) => {
        const dateStr = window.Formatters.formatDate(item.date, { month: 'short', day: 'numeric' });
        const typeBadge =
          item.type === 'exam' ? '<span class="badge" style="background:rgba(239,68,68,0.2);color:#f87171;">Exam</span>' :
          item.type === 'deadline' ? '<span class="badge" style="background:rgba(245,158,11,0.2);color:#fbbf24;">Deadline</span>' :
          '<span class="badge" style="background:rgba(59,130,246,0.2);color:#60a5fa;">Task</span>';

        return `
          <div class="flex items-center justify-between" style="padding: 8px 12px; background: var(--bg-elevated); border-radius: var(--radius-md); margin-bottom: 8px;">
            <div class="flex items-center gap-3">
              <span class="font-mono text-muted" style="font-size: 0.75rem;">${dateStr}</span>
              <span style="font-weight: 500; font-size: 0.875rem;">${window.Formatters.escapeHTML(item.title)}</span>
              ${typeBadge}
            </div>
            ${window.Formatters.getSubjectBadge(item.subject)}
          </div>
        `;
      })
      .join('');
  },

  renderRecentNotes(notes) {
    const container = document.getElementById('dash-recent-notes');
    if (!container) return;

    if (!notes || notes.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding: 20px 0;">
          <p class="text-muted" style="font-size: 0.875rem;">No notes yet. Create your first note.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = notes
      .map((n) => `
        <div style="padding: 10px 14px; background: var(--bg-elevated); border-radius: var(--radius-md); margin-bottom: 8px;">
          <div class="flex items-center justify-between mb-1">
            <span style="font-weight: 600; font-size: 0.875rem;">${window.Formatters.escapeHTML(n.title)}</span>
            ${window.Formatters.getSubjectBadge(n.subjects)}
          </div>
          <p style="font-size: 0.8125rem; color: var(--text-muted); white-space: pre-line; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
            ${window.Formatters.escapeHTML(n.content)}
          </p>
        </div>
      `)
      .join('');
  },

  renderCharts(sessions, subjects) {
    // 1. Weekly Line Chart
    const weeklyCanvas = document.getElementById('dash-weekly-chart');
    if (weeklyCanvas && window.Chart) {
      if (this.weeklyChart) this.weeklyChart.destroy();

      // Build 7-day data
      const daysLabels = [];
      const daysHours = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = window.Calculations.getDateKey(d);
        const dayName = d.toLocaleDateString(undefined, { weekday: 'short' });
        daysLabels.push(dayName);

        const daySecs = sessions.reduce((acc, s) => {
          if (!s.started_at) return acc;
          const sKey = window.Calculations.getDateKey(new Date(s.started_at));
          return sKey === key ? acc + (s.duration_seconds || 0) : acc;
        }, 0);
        daysHours.push(Number((daySecs / 3600).toFixed(1)));
      }

      const ctx = weeklyCanvas.getContext('2d');
      this.weeklyChart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: daysLabels,
          datasets: [
            {
              label: 'Study Hours',
              data: daysHours,
              borderColor: '#3b82f6',
              backgroundColor: 'rgba(59, 130, 246, 0.15)',
              borderWidth: 2,
              fill: true,
              tension: 0.35,
              pointBackgroundColor: '#3b82f6',
              pointRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (c) => `${c.raw} hours`
              }
            }
          },
          scales: {
            x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } },
            y: {
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              ticks: { color: '#94a3b8' },
              beginAtZero: true
            }
          }
        }
      });
    }

    // 2. Subject Breakdown Doughnut Chart
    const subjectCanvas = document.getElementById('dash-subject-chart');
    if (subjectCanvas && window.Chart) {
      if (this.subjectChart) this.subjectChart.destroy();

      const breakdown = window.Calculations.calculateSubjectBreakdown(sessions, subjects);

      if (breakdown.length === 0) {
        // Render neutral placeholder chart
        const ctx = subjectCanvas.getContext('2d');
        this.subjectChart = new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels: ['No Study Data'],
            datasets: [{ data: [1], backgroundColor: ['#1e293b'], borderWidth: 0 }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { enabled: false } },
            cutout: '75%'
          }
        });
      } else {
        const labels = breakdown.map((b) => b.name);
        const data = breakdown.map((b) => Number((b.totalSeconds / 3600).toFixed(1)));
        const colors = breakdown.map((b) => b.color);

        const ctx = subjectCanvas.getContext('2d');
        this.subjectChart = new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels,
            datasets: [{ data, backgroundColor: colors, borderWidth: 0 }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: 'bottom', labels: { color: '#94a3b8', boxWidth: 12 } },
              tooltip: {
                callbacks: {
                  label: (c) => ` ${c.label}: ${c.raw} hrs (${breakdown[c.dataIndex].percentage}%)`
                }
              }
            },
            cutout: '70%'
          }
        });
      }
    }
  },

  /**
   * Quick Start Timer Modal trigger
   */
  openQuickStartModal() {
    document.getElementById('quick-start-modal')?.classList.add('open');
  }
};
