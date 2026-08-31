/**
 * STUDY MANIA — AUTOMATIC INSIGHTS CONTROLLER
 * Transparent algorithmic productivity insights & recommendations without fake numbers or AI dependencies.
 */

window.InsightsView = {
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

      this.renderProductivityScoreCard(sessions, tasks, profile);
      this.generateInsightsList(sessions, tasks, subjects, profile);
    } catch (err) {
      console.error('Error rendering insights:', err);
      window.App.showToast('Failed to load insights.', 'error');
    }
  },

  renderProductivityScoreCard(sessions, tasks, profile) {
    const scoreData = window.Calculations.calculateProductivityScore(
      sessions,
      tasks,
      profile?.daily_goal_minutes
    );

    const scoreNumberEl = document.getElementById('insights-score-number');
    const goalBarEl = document.getElementById('score-breakdown-goal');
    const taskBarEl = document.getElementById('score-breakdown-task');
    const constBarEl = document.getElementById('score-breakdown-consistency');
    const ratingBarEl = document.getElementById('score-breakdown-rating');

    if (scoreNumberEl) scoreNumberEl.textContent = `${scoreData.totalScore}`;
    if (goalBarEl) goalBarEl.style.width = `${(scoreData.breakdown.goalScore / 35) * 100}%`;
    if (taskBarEl) taskBarEl.style.width = `${(scoreData.breakdown.taskScore / 25) * 100}%`;
    if (constBarEl) constBarEl.style.width = `${(scoreData.breakdown.consistencyScore / 20) * 100}%`;
    if (ratingBarEl) ratingBarEl.style.width = `${(scoreData.breakdown.ratingScore / 20) * 100}%`;
  },

  generateInsightsList(sessions, tasks, subjects, profile) {
    const container = document.getElementById('insights-cards-container');
    if (!container) return;

    if (sessions.length < 2 && tasks.length < 2) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"></path></svg>
          </div>
          <h4 class="empty-state-title">Unlock Meaningful Insights</h4>
          <p class="empty-state-desc">Complete at least 2 study sessions or tasks to generate transparent data-driven productivity patterns.</p>
        </div>
      `;
      return;
    }

    const insights = [];

    // 1. Weekly Volume Insight
    const weekComp = window.Calculations.calculateWeekComparison(sessions);
    if (weekComp.lastWeekSeconds > 0 || weekComp.thisWeekSeconds > 0) {
      if (weekComp.percentChange > 10) {
        insights.push({
          type: 'positive',
          icon: '📈',
          title: 'Strong Study Momentum',
          desc: `Your study volume increased by ${weekComp.percentChange}% compared to the previous week (${window.Formatters.formatDuration(weekComp.thisWeekSeconds, 'short')} vs ${window.Formatters.formatDuration(weekComp.lastWeekSeconds, 'short')}). Keep up this pace!`
        });
      } else if (weekComp.percentChange < -10) {
        insights.push({
          type: 'warning',
          icon: '⚠️',
          title: 'Study Volume Drop',
          desc: `Your study time is down ${Math.abs(weekComp.percentChange)}% compared to last week. Consider scheduling fixed study blocks to restore your rhythm.`
        });
      }
    }

    // 2. Subject Balance Insight
    const breakdown = window.Calculations.calculateSubjectBreakdown(sessions, subjects);
    if (breakdown.length >= 2) {
      const topSubject = breakdown[0];
      const bottomSubject = breakdown[breakdown.length - 1];

      if (topSubject.percentage >= 50) {
        insights.push({
          type: 'info',
          icon: '⚖️',
          title: `Heavy Focus on ${topSubject.name}`,
          desc: `${topSubject.name} accounts for ${topSubject.percentage}% of your total logged study time. Consider balancing your schedule with ${bottomSubject.name} (${bottomSubject.percentage}%).`
        });
      } else {
        insights.push({
          type: 'positive',
          icon: '🎯',
          title: 'Well-Distributed Academic Focus',
          desc: `Your study time is balanced nicely across your subjects with ${topSubject.name} leading at ${topSubject.percentage}%.`
        });
      }
    }

    // 3. Average Session Duration & Focus
    const totalSeconds = sessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0);
    const avgDurationMins = Math.round(totalSeconds / sessions.length / 60);

    if (avgDurationMins < 20) {
      insights.push({
        type: 'warning',
        icon: '⏱️',
        title: 'Short Study Intervals',
        desc: `Your average session length is ${avgDurationMins} minutes. Studies show that 25–45 minute uninterrupted focus blocks yield higher memory retention.`
      });
    } else if (avgDurationMins >= 40 && avgDurationMins <= 90) {
      insights.push({
        type: 'positive',
        icon: '🧠',
        title: 'Optimal Deep Work Length',
        desc: `Your average session duration of ${avgDurationMins} minutes matches the ideal cognitive window for deep conceptual learning.`
      });
    }

    // 4. Task Completion Efficiency
    if (tasks.length >= 3) {
      const completed = tasks.filter((t) => t.completed).length;
      const rate = Math.round((completed / tasks.length) * 100);

      if (rate >= 75) {
        insights.push({
          type: 'positive',
          icon: '✅',
          title: 'High Task Execution Rate',
          desc: `You have completed ${rate}% of your recorded tasks (${completed}/${tasks.length}). Excellent task follow-through.`
        });
      } else if (rate < 40) {
        insights.push({
          type: 'info',
          icon: '📋',
          title: 'Pending Task Backlog',
          desc: `${tasks.length - completed} tasks are currently pending. Prioritize your P1 (Urgent) tasks in your next study block.`
        });
      }
    }

    container.innerHTML = insights
      .map(
        (ins) => `
        <div class="card flex items-start gap-3" style="background: var(--bg-card); border-left: 4px solid ${ins.type === 'positive' ? 'var(--color-success)' : ins.type === 'warning' ? 'var(--color-warning)' : 'var(--accent-primary)'}; margin-bottom: 12px;">
          <span style="font-size: 1.5rem; line-height: 1;">${ins.icon}</span>
          <div>
            <h5 style="margin-bottom: 4px;">${window.Formatters.escapeHTML(ins.title)}</h5>
            <p style="font-size: 0.875rem; color: var(--text-secondary);">${window.Formatters.escapeHTML(ins.desc)}</p>
          </div>
        </div>
      `
      )
      .join('');
  }
};
