/**
 * STUDY MANIA — CALENDAR VIEW CONTROLLER
 * Interactive Calendar supporting Month, Week, and Day views, overlaying events, deadlines, exams, and study sessions.
 */

window.CalendarView = {
  currentViewMode: 'month', // 'month' | 'week' | 'day'
  selectedDate: new Date(),
  allEvents: [],
  allSessions: [],
  allTasks: [],
  allSubjects: [],

  async render() {
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      const [events, sessions, tasks, subjects] = await Promise.all([
        window.CalendarService.getAll(user.id),
        window.StudySessionService.getAll(user.id),
        window.TaskService.getAll(user.id),
        window.SubjectService.getAll(user.id)
      ]);

      this.allEvents = events;
      this.allSessions = sessions;
      this.allTasks = tasks;
      this.allSubjects = subjects;

      this.renderCalendarHeader();
      if (this.currentViewMode === 'month') this.renderMonthView();
      else if (this.currentViewMode === 'week') this.renderWeekView();
      else this.renderDayView();
    } catch (err) {
      console.error('Error rendering calendar:', err);
      window.App.showToast('Failed to load calendar data.', 'error');
    }
  },

  setViewMode(mode) {
    this.currentViewMode = mode;
    document.querySelectorAll('.cal-view-btn').forEach((btn) => {
      if (btn.dataset.view === mode) btn.classList.add('active');
      else btn.classList.remove('active');
    });
    this.render();
  },

  navigate(direction) {
    if (this.currentViewMode === 'month') {
      this.selectedDate.setMonth(this.selectedDate.getMonth() + direction);
    } else if (this.currentViewMode === 'week') {
      this.selectedDate.setDate(this.selectedDate.getDate() + direction * 7);
    } else {
      this.selectedDate.setDate(this.selectedDate.getDate() + direction);
    }
    this.render();
  },

  goToToday() {
    this.selectedDate = new Date();
    this.render();
  },

  renderCalendarHeader() {
    const titleEl = document.getElementById('cal-month-year-title');
    if (!titleEl) return;

    if (this.currentViewMode === 'month') {
      titleEl.textContent = this.selectedDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    } else if (this.currentViewMode === 'week') {
      const start = this.getStartOfWeek(new Date(this.selectedDate));
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      titleEl.textContent = `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
    } else {
      titleEl.textContent = this.selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    }
  },

  getStartOfWeek(d) {
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday as first day of week
    return new Date(d.setDate(diff));
  },

  renderMonthView() {
    const container = document.getElementById('calendar-grid-container');
    if (!container) return;

    const year = this.selectedDate.getFullYear();
    const month = this.selectedDate.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sun
    const adjustedFirstDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1; // 0 is Mon
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const todayKey = window.Calculations.getDateKey(new Date());

    let html = `
      <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin-bottom: 6px;" class="calendar-grid-header">
        ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="text-center font-mono text-muted" style="font-size: 0.8125rem; padding: 6px;">${d}</div>`).join('')}
      </div>
      <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px;" class="calendar-grid">
    `;

    // 1. Previous Month Spill Days
    for (let i = adjustedFirstDay - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      html += `<div class="calendar-cell other-month" style="background: rgba(255,255,255,0.01); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); min-height: 90px; padding: 6px; opacity: 0.4;">
        <span class="font-mono" style="font-size: 0.75rem;">${dayNum}</span>
      </div>`;
    }

    // 2. Current Month Days
    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(year, month, day);
      const dateKey = window.Calculations.getDateKey(cellDate);
      const isToday = dateKey === todayKey;

      // Filter events and sessions on this day
      const dayEvents = this.allEvents.filter((e) => window.Calculations.getDateKey(new Date(e.start_time)) === dateKey);
      const daySessions = this.allSessions.filter((s) => s.started_at && window.Calculations.getDateKey(new Date(s.started_at)) === dateKey);
      const dayTasks = this.allTasks.filter((t) => t.due_date === dateKey);

      let itemsHtml = '';

      dayEvents.forEach((e) => {
        const color = e.event_type === 'exam' ? '#ef4444' : e.event_type === 'deadline' ? '#f59e0b' : '#3b82f6';
        itemsHtml += `<div class="calendar-event-pill" style="background: ${color}20; border-left: 3px solid ${color}; color: #f8fafc; font-size: 0.75rem; padding: 2px 6px; border-radius: 3px; margin-top: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${window.Formatters.escapeHTML(e.title)}</div>`;
      });

      if (daySessions.length > 0) {
        const totalSecs = daySessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0);
        itemsHtml += `<div class="calendar-event-pill" style="background: rgba(16,185,129,0.15); border-left: 3px solid #10b981; color: #6ee7b7; font-size: 0.75rem; padding: 2px 6px; border-radius: 3px; margin-top: 3px;">📖 ${window.Formatters.formatDuration(totalSecs, 'short')}</div>`;
      }

      if (dayTasks.length > 0) {
        itemsHtml += `<div class="calendar-event-pill" style="background: rgba(99,102,241,0.15); border-left: 3px solid #6366f1; color: #a5b4fc; font-size: 0.75rem; padding: 2px 6px; border-radius: 3px; margin-top: 3px;">✓ ${dayTasks.length} ${dayTasks.length === 1 ? 'task' : 'tasks'} due</div>`;
      }

      html += `
        <div class="calendar-cell ${isToday ? 'today' : ''}" onclick="window.CalendarView.openDateDetail('${dateKey}')" style="background: ${isToday ? 'rgba(59,130,246,0.08)' : 'var(--bg-card)'}; border: 1px solid ${isToday ? 'var(--accent-primary)' : 'var(--border-subtle)'}; border-radius: var(--radius-sm); min-height: 90px; padding: 6px; cursor: pointer; transition: all var(--transition-fast);">
          <div class="flex items-center justify-between">
            <span class="font-mono ${isToday ? 'text-accent' : 'text-primary'}" style="font-weight: ${isToday ? '700' : '500'}; font-size: 0.8125rem;">${day}</span>
          </div>
          <div class="calendar-cell-items">${itemsHtml}</div>
        </div>
      `;
    }

    // 3. Next Month Fillers
    const totalCells = adjustedFirstDay + daysInMonth;
    const remaining = 35 - totalCells > 0 ? 35 - totalCells : (42 - totalCells > 0 ? 42 - totalCells : 0);
    for (let i = 1; i <= remaining; i++) {
      html += `<div class="calendar-cell other-month" style="background: rgba(255,255,255,0.01); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); min-height: 90px; padding: 6px; opacity: 0.4;">
        <span class="font-mono" style="font-size: 0.75rem;">${i}</span>
      </div>`;
    }

    html += '</div>';
    container.innerHTML = html;
  },

  renderWeekView() {
    const container = document.getElementById('calendar-grid-container');
    if (!container) return;

    const start = this.getStartOfWeek(new Date(this.selectedDate));
    const todayKey = window.Calculations.getDateKey(new Date());

    let html = '<div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px;">';

    for (let i = 0; i < 7; i++) {
      const current = new Date(start);
      current.setDate(start.getDate() + i);
      const dateKey = window.Calculations.getDateKey(current);
      const isToday = dateKey === todayKey;
      const dayName = current.toLocaleDateString(undefined, { weekday: 'short' });
      const dayNum = current.getDate();

      const dayEvents = this.allEvents.filter((e) => window.Calculations.getDateKey(new Date(e.start_time)) === dateKey);
      const daySessions = this.allSessions.filter((s) => s.started_at && window.Calculations.getDateKey(new Date(s.started_at)) === dateKey);

      let itemsHtml = dayEvents
        .map((e) => {
          const color = e.event_type === 'exam' ? '#ef4444' : e.event_type === 'deadline' ? '#f59e0b' : '#3b82f6';
          return `<div style="background:${color}20; border-left:3px solid ${color}; padding:6px 8px; border-radius:4px; margin-bottom:6px; font-size:0.8125rem;">
            <div style="font-weight:600;">${window.Formatters.escapeHTML(e.title)}</div>
            <div class="font-mono text-muted" style="font-size:0.75rem;">${e.all_day ? 'All Day' : window.Formatters.formatTime(e.start_time)}</div>
          </div>`;
        })
        .join('');

      if (daySessions.length > 0) {
        itemsHtml += daySessions
          .map((s) => `<div style="background:rgba(16,185,129,0.15); border-left:3px solid #10b981; padding:6px 8px; border-radius:4px; margin-bottom:6px; font-size:0.8125rem;">
            <div style="font-weight:600; color:#6ee7b7;">📖 ${window.Formatters.escapeHTML(s.topic || 'Study Session')}</div>
            <div class="font-mono text-muted" style="font-size:0.75rem;">${window.Formatters.formatDuration(s.duration_seconds, 'short')}</div>
          </div>`)
          .join('');
      }

      html += `
        <div class="calendar-week-col" onclick="window.CalendarView.openDateDetail('${dateKey}')" style="background:${isToday ? 'rgba(59,130,246,0.08)' : 'var(--bg-card)'}; border:1px solid ${isToday ? 'var(--accent-primary)' : 'var(--border-subtle)'}; border-radius:var(--radius-md); padding:12px; min-height:300px; cursor:pointer;">
          <div class="text-center mb-3" style="border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
            <div class="text-muted" style="font-size:0.75rem;">${dayName}</div>
            <div class="font-mono ${isToday ? 'text-accent' : 'text-primary'}" style="font-size:1.25rem; font-weight:700;">${dayNum}</div>
          </div>
          <div>${itemsHtml || '<p class="text-muted text-center" style="font-size:0.75rem; margin-top:20px;">No events</p>'}</div>
        </div>
      `;
    }

    html += '</div>';
    container.innerHTML = html;
  },

  renderDayView() {
    const container = document.getElementById('calendar-grid-container');
    if (!container) return;

    const dateKey = window.Calculations.getDateKey(this.selectedDate);
    const dayEvents = this.allEvents.filter((e) => window.Calculations.getDateKey(new Date(e.start_time)) === dateKey);
    const daySessions = this.allSessions.filter((s) => s.started_at && window.Calculations.getDateKey(new Date(s.started_at)) === dateKey);
    const dayTasks = this.allTasks.filter((t) => t.due_date === dateKey);

    container.innerHTML = `
      <div class="card" style="max-width: 680px; margin: 0 auto;">
        <div class="flex items-center justify-between mb-4">
          <h3>${this.selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.CalendarView.openCreateModal('${dateKey}')">+ Add Event</button>
        </div>
        <div style="display: flex; flex-direction: column; gap: 12px;">
          ${dayEvents.map((e) => `
            <div class="flex items-center justify-between" style="padding: 12px 16px; background: var(--bg-elevated); border-radius: var(--radius-md);">
              <div>
                <div class="flex items-center gap-2">
                  <span style="font-weight: 600;">${window.Formatters.escapeHTML(e.title)}</span>
                  <span class="badge" style="background:rgba(59,130,246,0.2); color:#60a5fa;">${e.event_type}</span>
                </div>
                ${e.description ? `<p style="font-size:0.8125rem; color:var(--text-muted); margin-top:4px;">${window.Formatters.escapeHTML(e.description)}</p>` : ''}
              </div>
              <span class="font-mono text-muted" style="font-size:0.8125rem;">${e.all_day ? 'All Day' : window.Formatters.formatTime(e.start_time)}</span>
            </div>
          `).join('')}
          ${daySessions.map((s) => `
            <div class="flex items-center justify-between" style="padding: 12px 16px; background: rgba(16,185,129,0.08); border-radius: var(--radius-md);">
              <div>
                <div style="font-weight: 600; color: #6ee7b7;">📖 ${window.Formatters.escapeHTML(s.topic || 'Study Session')}</div>
                ${s.notes ? `<p style="font-size:0.8125rem; color:var(--text-muted);">${window.Formatters.escapeHTML(s.notes)}</p>` : ''}
              </div>
              <span class="font-mono text-success" style="font-size:0.8125rem;">${window.Formatters.formatDuration(s.duration_seconds, 'short')}</span>
            </div>
          `).join('')}
          ${dayEvents.length === 0 && daySessions.length === 0 ? '<div class="empty-state"><p class="text-muted">No scheduled events or study sessions for this date.</p></div>' : ''}
        </div>
      </div>
    `;
  },

  openDateDetail(dateKey) {
    const modal = document.getElementById('calendar-detail-modal');
    if (!modal) return;

    const dateObj = new Date(dateKey + 'T00:00:00');
    document.getElementById('cal-detail-modal-title').textContent = dateObj.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

    const dayEvents = this.allEvents.filter((e) => window.Calculations.getDateKey(new Date(e.start_time)) === dateKey);
    const daySessions = this.allSessions.filter((s) => s.started_at && window.Calculations.getDateKey(new Date(s.started_at)) === dateKey);
    const dayTasks = this.allTasks.filter((t) => t.due_date === dateKey);

    const body = document.getElementById('cal-detail-modal-body');
    if (body) {
      let content = '';
      if (dayEvents.length > 0) {
        content += `<h5 class="mb-2 text-accent">Events & Deadlines</h5>` + dayEvents.map((e) => `
          <div class="flex items-center justify-between mb-2" style="padding:8px 12px; background:var(--bg-elevated); border-radius:var(--radius-sm);">
            <span>${window.Formatters.escapeHTML(e.title)}</span>
            <span class="font-mono text-muted" style="font-size:0.75rem;">${e.all_day ? 'All Day' : window.Formatters.formatTime(e.start_time)}</span>
          </div>
        `).join('');
      }

      if (daySessions.length > 0) {
        content += `<h5 class="mb-2 mt-4 text-success">Completed Study Sessions</h5>` + daySessions.map((s) => `
          <div class="flex items-center justify-between mb-2" style="padding:8px 12px; background:rgba(16,185,129,0.1); border-radius:var(--radius-sm);">
            <span>${window.Formatters.escapeHTML(s.topic || 'Study Session')}</span>
            <span class="font-mono text-success" style="font-size:0.75rem;">${window.Formatters.formatDuration(s.duration_seconds, 'short')}</span>
          </div>
        `).join('');
      }

      if (dayTasks.length > 0) {
        content += `<h5 class="mb-2 mt-4 text-warning">Tasks Due</h5>` + dayTasks.map((t) => `
          <div class="flex items-center justify-between mb-2" style="padding:8px 12px; background:var(--bg-elevated); border-radius:var(--radius-sm);">
            <span style="text-decoration:${t.completed ? 'line-through' : 'none'};">${window.Formatters.escapeHTML(t.title)}</span>
            <span>${t.completed ? '✓ Done' : 'Pending'}</span>
          </div>
        `).join('');
      }

      if (!content) {
        content = '<div class="empty-state" style="padding:20px 0;"><p class="text-muted">Your calendar is clear on this date.</p></div>';
      }

      body.innerHTML = content;
    }

    const addBtn = document.getElementById('cal-detail-add-btn');
    if (addBtn) {
      addBtn.onclick = () => {
        modal.classList.remove('open');
        this.openCreateModal(dateKey);
      };
    }

    modal.classList.add('open');
  },

  openCreateModal(defaultDateKey = null) {
    const modal = document.getElementById('calendar-event-modal');
    if (!modal) return;

    document.getElementById('cal-modal-title').textContent = 'Schedule Calendar Event';
    document.getElementById('cal-event-id-input').value = '';
    document.getElementById('cal-title-input').value = '';
    document.getElementById('cal-desc-input').value = '';
    document.getElementById('cal-type-input').value = 'event';

    const defaultDate = defaultDateKey || window.Calculations.getDateKey(new Date());
    document.getElementById('cal-start-input').value = `${defaultDate}T09:00`;
    document.getElementById('cal-end-input').value = `${defaultDate}T10:00`;
    document.getElementById('cal-allday-input').checked = false;

    const subSelect = document.getElementById('cal-subject-input');
    if (subSelect) {
      subSelect.innerHTML = '<option value="">No Subject (General)</option>' +
        this.allSubjects.map((s) => `<option value="${s.id}">${window.Formatters.escapeHTML(s.name)}</option>`).join('');
    }

    modal.classList.add('open');
  },

  async saveEventFromModal(e) {
    if (e) e.preventDefault();
    const user = window.AuthManager.currentUser;
    if (!user) return;

    const eventId = document.getElementById('cal-event-id-input')?.value;
    const title = document.getElementById('cal-title-input')?.value.trim();
    const description = document.getElementById('cal-desc-input')?.value.trim() || null;
    const subject_id = document.getElementById('cal-subject-input')?.value || null;
    const event_type = document.getElementById('cal-type-input')?.value || 'event';
    const start_time = document.getElementById('cal-start-input')?.value;
    const end_time = document.getElementById('cal-end-input')?.value || start_time;
    const all_day = document.getElementById('cal-allday-input')?.checked;

    if (!title || !start_time) {
      window.App.showToast('Please provide a title and start date.', 'warning');
      return;
    }

    try {
      if (eventId) {
        await window.CalendarService.update(eventId, user.id, {
          title,
          description,
          subject_id,
          event_type,
          start_time: new Date(start_time).toISOString(),
          end_time: new Date(end_time).toISOString(),
          all_day
        });
        window.App.showToast('Event updated successfully.', 'success');
      } else {
        await window.CalendarService.create(user.id, {
          title,
          description,
          subject_id,
          event_type,
          start_time: new Date(start_time).toISOString(),
          end_time: new Date(end_time).toISOString(),
          all_day
        });
        window.App.showToast('Event scheduled successfully.', 'success');
      }

      document.getElementById('calendar-event-modal')?.classList.remove('open');
      await this.render();
    } catch (err) {
      console.error('Error saving calendar event:', err);
      window.App.showToast('Failed to save event: ' + err.message, 'error');
    }
  }
};
