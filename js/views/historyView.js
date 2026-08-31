/**
 * STUDY MANIA — STUDY HISTORY VIEW CONTROLLER
 * Session audit log with search, subject/date filtering, manual entry, edits, and CSV download.
 */

window.HistoryView = {
  allSessions: [],
  allSubjects: [],
  currentSubjectFilter: 'all',
  currentDateRange: 'all',
  searchQuery: '',

  async render() {
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      const [sessions, subjects] = await Promise.all([
        window.StudySessionService.getAll(user.id),
        window.SubjectService.getAll(user.id)
      ]);

      this.allSessions = sessions;
      this.allSubjects = subjects;

      this.renderSubjectFilterOptions();
      this.renderSessionsList();
    } catch (err) {
      console.error('Error rendering study history:', err);
      window.App.showToast('Failed to load study history.', 'error');
    }
  },

  renderSubjectFilterOptions() {
    const select = document.getElementById('history-subject-filter');
    if (!select) return;

    let html = '<option value="all">All Subjects</option>';
    this.allSubjects.forEach((sub) => {
      html += `<option value="${sub.id}">${window.Formatters.escapeHTML(sub.name)}</option>`;
    });
    select.innerHTML = html;
    select.value = this.currentSubjectFilter;
  },

  setSubjectFilter(subjectId) {
    this.currentSubjectFilter = subjectId;
    this.renderSessionsList();
  },

  setDateRange(range) {
    this.currentDateRange = range;
    this.renderSessionsList();
  },

  setSearch(query) {
    this.searchQuery = query.toLowerCase().trim();
    this.renderSessionsList();
  },

  renderSessionsList() {
    const container = document.getElementById('history-table-body');
    if (!container) return;

    const now = new Date();

    // 1. Filter
    const filtered = this.allSessions.filter((s) => {
      if (this.currentSubjectFilter !== 'all' && s.subject_id !== this.currentSubjectFilter) {
        return false;
      }

      if (this.currentDateRange === '7days') {
        const d = new Date(now);
        d.setDate(d.getDate() - 7);
        if (new Date(s.started_at) < d) return false;
      } else if (this.currentDateRange === '30days') {
        const d = new Date(now);
        d.setDate(d.getDate() - 30);
        if (new Date(s.started_at) < d) return false;
      }

      if (this.searchQuery) {
        const topicMatch = s.topic && s.topic.toLowerCase().includes(this.searchQuery);
        const goalMatch = s.goal && s.goal.toLowerCase().includes(this.searchQuery);
        const notesMatch = s.notes && s.notes.toLowerCase().includes(this.searchQuery);
        if (!topicMatch && !goalMatch && !notesMatch) return false;
      }

      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <tr>
          <td colspan="7" class="text-center" style="padding: 40px 16px;">
            <div class="empty-state">
              <div class="empty-state-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              </div>
              <h4 class="empty-state-title">No Study Sessions Found</h4>
              <p class="empty-state-desc">Start your first study session or log a past session to populate your history.</p>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((s) => {
        const dateStr = window.Formatters.formatDateTime(s.started_at);
        const durationStr = window.Formatters.formatDuration(s.duration_seconds, 'human');
        const subjectBadge = window.Formatters.getSubjectBadge(s.subjects);
        const ratingStars = s.productivity_rating ? '★'.repeat(s.productivity_rating) : '—';
        const modeBadge = `<span class="badge" style="background:rgba(255,255,255,0.05);">${s.timer_mode || 'stopwatch'}</span>`;

        return `
          <tr style="border-bottom: 1px solid var(--border-subtle); transition: background var(--transition-fast);">
            <td style="padding: 12px 16px; font-size: 0.8125rem;" class="font-mono text-muted">${dateStr}</td>
            <td style="padding: 12px 16px;">${subjectBadge}</td>
            <td style="padding: 12px 16px;">
              <div style="font-weight: 500; font-size: 0.875rem;">${window.Formatters.escapeHTML(s.topic || 'General Study')}</div>
              ${s.goal ? `<small style="color: var(--text-muted);">Goal: ${window.Formatters.escapeHTML(s.goal)}</small>` : ''}
            </td>
            <td style="padding: 12px 16px; font-weight: 600;" class="font-mono text-success">${durationStr}</td>
            <td style="padding: 12px 16px; color: #fbbf24; font-size: 0.875rem;">${ratingStars}</td>
            <td style="padding: 12px 16px;">${modeBadge}</td>
            <td style="padding: 12px 16px; text-align: right;">
              <button type="button" class="btn btn-ghost btn-sm btn-icon" onclick="window.HistoryView.openEditModal('${s.id}')" title="Edit Session">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              </button>
              <button type="button" class="btn btn-ghost btn-sm btn-icon text-danger" onclick="window.HistoryView.deleteSession('${s.id}')" title="Delete Session">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              </button>
            </td>
          </tr>
        `;
      })
      .join('');
  },

  openManualLogModal() {
    const modal = document.getElementById('manual-session-modal');
    if (!modal) return;

    document.getElementById('manual-session-id').value = '';
    document.getElementById('manual-topic-input').value = '';
    document.getElementById('manual-goal-input').value = '';
    document.getElementById('manual-duration-mins').value = '45';
    document.getElementById('manual-rating-select').value = '5';
    document.getElementById('manual-notes-input').value = '';

    const now = new Date();
    const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    document.getElementById('manual-datetime-input').value = localIso;

    const subSelect = document.getElementById('manual-subject-select');
    if (subSelect) {
      subSelect.innerHTML = '<option value="">No Subject (General)</option>' +
        this.allSubjects.map((s) => `<option value="${s.id}">${window.Formatters.escapeHTML(s.name)}</option>`).join('');
    }

    modal.classList.add('open');
  },

  openEditModal(sessionId) {
    const s = this.allSessions.find((item) => item.id === sessionId);
    if (!s) return;

    const modal = document.getElementById('manual-session-modal');
    if (!modal) return;

    document.getElementById('manual-session-id').value = s.id;
    document.getElementById('manual-topic-input').value = s.topic || '';
    document.getElementById('manual-goal-input').value = s.goal || '';
    document.getElementById('manual-duration-mins').value = Math.round((s.duration_seconds || 0) / 60);
    document.getElementById('manual-rating-select').value = String(s.productivity_rating || 5);
    document.getElementById('manual-notes-input').value = s.notes || '';

    const startDate = new Date(s.started_at);
    const localIso = new Date(startDate.getTime() - startDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    document.getElementById('manual-datetime-input').value = localIso;

    const subSelect = document.getElementById('manual-subject-select');
    if (subSelect) {
      subSelect.innerHTML = '<option value="">No Subject (General)</option>' +
        this.allSubjects.map((sub) => `<option value="${sub.id}" ${s.subject_id === sub.id ? 'selected' : ''}>${window.Formatters.escapeHTML(sub.name)}</option>`).join('');
    }

    modal.classList.add('open');
  },

  async saveManualSession(e) {
    if (e) e.preventDefault();
    const user = window.AuthManager.currentUser;
    if (!user) return;

    const sessionId = document.getElementById('manual-session-id')?.value;
    const topic = document.getElementById('manual-topic-input')?.value.trim();
    const goal = document.getElementById('manual-goal-input')?.value.trim() || null;
    const subject_id = document.getElementById('manual-subject-select')?.value || null;
    const durationMins = parseInt(document.getElementById('manual-duration-mins')?.value, 10) || 30;
    const rating = parseInt(document.getElementById('manual-rating-select')?.value, 10) || 5;
    const notes = document.getElementById('manual-notes-input')?.value.trim() || null;
    const startInput = document.getElementById('manual-datetime-input')?.value;

    const startedAt = startInput ? new Date(startInput).toISOString() : new Date().toISOString();
    const endedAt = new Date(new Date(startedAt).getTime() + durationMins * 60000).toISOString();
    const durationSeconds = durationMins * 60;

    try {
      if (sessionId) {
        await window.StudySessionService.update(sessionId, user.id, {
          topic,
          goal,
          subject_id,
          duration_seconds: durationSeconds,
          productivity_rating: rating,
          notes,
          started_at: startedAt,
          ended_at: endedAt
        });
        window.App.showToast('Study session updated.', 'success');
      } else {
        await window.StudySessionService.create(user.id, {
          topic,
          goal,
          subject_id,
          duration_seconds: durationSeconds,
          productivity_rating: rating,
          notes,
          started_at: startedAt,
          ended_at: endedAt,
          timer_mode: 'manual'
        });
        window.App.showToast('Study session logged successfully.', 'success');
      }

      document.getElementById('manual-session-modal')?.classList.remove('open');
      await this.render();
    } catch (err) {
      console.error('Error saving study session:', err);
      window.App.showToast('Failed to save session: ' + err.message, 'error');
    }
  },

  async deleteSession(sessionId) {
    if (!confirm('Are you sure you want to delete this study session record?')) return;
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      await window.StudySessionService.delete(sessionId, user.id);
      this.allSessions = this.allSessions.filter((s) => s.id !== sessionId);
      this.renderSessionsList();
      window.App.showToast('Study session deleted.', 'info');
    } catch (err) {
      console.error('Error deleting session:', err);
      window.App.showToast('Failed to delete session: ' + err.message, 'error');
    }
  },

  exportCSV() {
    try {
      window.ExportImport.exportSessionsCSV(this.allSessions, this.allSubjects);
      window.App.showToast('Study session CSV exported.', 'success');
    } catch (err) {
      window.App.showToast(err.message, 'warning');
    }
  }
};
