/**
 * STUDY MANIA — SETTINGS VIEW CONTROLLER
 * Preferences, Profile, Subject Management, Backup/Restore, Notifications, and Reset Data.
 */

window.SettingsView = {
  allSubjects: [],

  async render() {
    const user = window.AuthManager.currentUser;
    const profile = window.AuthManager.currentProfile;
    const settings = window.AuthManager.currentSettings;
    if (!user) return;

    try {
      this.allSubjects = await window.SubjectService.getAll(user.id);

      this.populateProfileSettings(user, profile);
      this.populateTimerSettings(settings);
      this.populateAppearanceSettings(settings);
      this.populateNotificationSettings(settings);
      this.renderSubjectsManager();
    } catch (err) {
      console.error('Error rendering settings:', err);
      window.App.showToast('Failed to load settings.', 'error');
    }
  },

  populateProfileSettings(user, profile) {
    const emailEl = document.getElementById('settings-email-display');
    const nameInput = document.getElementById('settings-name-input');
    const dailyInput = document.getElementById('settings-daily-goal-input');
    const weeklyInput = document.getElementById('settings-weekly-goal-input');
    const streakMinInput = document.getElementById('settings-streak-min-mins');

    if (emailEl) emailEl.value = user.email || '';
    if (nameInput) nameInput.value = profile?.name || '';
    if (dailyInput) dailyInput.value = Math.round((profile?.daily_goal_minutes || 120) / 60);
    if (weeklyInput) weeklyInput.value = Math.round((profile?.weekly_goal_minutes || 720) / 60);
    if (streakMinInput) streakMinInput.value = profile?.streak_min_minutes || 15;

    const streakReq = profile?.streak_requirement || 'any_session';
    const radio = document.querySelector(`input[name="settings-streak-req"][value="${streakReq}"]`);
    if (radio) radio.checked = true;
  },

  populateTimerSettings(settings) {
    const workInput = document.getElementById('settings-pomo-work');
    const shortInput = document.getElementById('settings-pomo-short');
    const longInput = document.getElementById('settings-pomo-long');
    const cyclesInput = document.getElementById('settings-pomo-cycles');

    if (workInput) workInput.value = settings?.pomodoro_work_minutes || 25;
    if (shortInput) shortInput.value = settings?.pomodoro_short_break_minutes || 5;
    if (longInput) longInput.value = settings?.pomodoro_long_break_minutes || 15;
    if (cyclesInput) cyclesInput.value = settings?.pomodoro_cycles || 4;
  },

  populateAppearanceSettings(settings) {
    const themeSelect = document.getElementById('settings-theme-select');
    const layoutSelect = document.getElementById('settings-layout-select');

    if (themeSelect) themeSelect.value = settings?.theme || 'dark';
    if (layoutSelect) layoutSelect.value = settings?.dashboard_layout || 'balanced';
  },

  populateNotificationSettings(settings) {
    const statusText = document.getElementById('settings-notif-status');
    const permState = window.NotificationManager.getPermissionState();

    if (statusText) {
      statusText.textContent = `Browser Permission: ${permState.toUpperCase()}`;
    }
  },

  renderSubjectsManager() {
    const container = document.getElementById('settings-subjects-list');
    if (!container) return;

    if (this.allSubjects.length === 0) {
      container.innerHTML = '<p class="text-muted" style="font-size:0.875rem;">No subjects defined yet.</p>';
      return;
    }

    container.innerHTML = this.allSubjects
      .map(
        (sub) => `
        <div class="flex items-center justify-between" style="padding: 10px 14px; background: var(--bg-elevated); border-radius: var(--radius-md); margin-bottom: 8px;">
          <div class="flex items-center gap-3">
            <span class="subject-dot" style="background:${sub.color}; width:12px; height:12px;"></span>
            <span style="font-weight: 500; font-size: 0.875rem;">${window.Formatters.escapeHTML(sub.name)}</span>
          </div>
          <button type="button" class="btn btn-ghost btn-sm btn-icon text-danger" onclick="window.SettingsView.deleteSubject('${sub.id}')" title="Delete Subject">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
        </div>
      `
      )
      .join('');
  },

  async addSubject() {
    const user = window.AuthManager.currentUser;
    const nameInput = document.getElementById('settings-new-subject-name');
    const colorInput = document.getElementById('settings-new-subject-color');
    if (!user || !nameInput || !nameInput.value.trim()) return;

    try {
      const created = await window.SubjectService.create(user.id, {
        name: nameInput.value.trim(),
        color: colorInput?.value || '#3b82f6'
      });
      this.allSubjects.push(created);
      nameInput.value = '';
      this.renderSubjectsManager();
      window.App.showToast('Subject added.', 'success');
    } catch (err) {
      console.error('Error adding subject:', err);
      window.App.showToast('Failed to add subject: ' + err.message, 'error');
    }
  },

  async deleteSubject(id) {
    if (!confirm('Are you sure you want to delete this subject? Existing tasks and study sessions will be kept under General.')) return;
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      await window.SubjectService.delete(id, user.id);
      this.allSubjects = this.allSubjects.filter((s) => s.id !== id);
      this.renderSubjectsManager();
      window.App.showToast('Subject deleted.', 'info');
    } catch (err) {
      console.error('Error deleting subject:', err);
      window.App.showToast('Failed to delete subject: ' + err.message, 'error');
    }
  },

  async saveProfileSettings(e) {
    if (e) e.preventDefault();
    const user = window.AuthManager.currentUser;
    if (!user) return;

    const name = document.getElementById('settings-name-input')?.value.trim() || 'Student';
    const dailyHours = parseFloat(document.getElementById('settings-daily-goal-input')?.value) || 2;
    const weeklyHours = parseFloat(document.getElementById('settings-weekly-goal-input')?.value) || 12;
    const streakReq = document.querySelector('input[name="settings-streak-req"]:checked')?.value || 'any_session';
    const streakMin = parseInt(document.getElementById('settings-streak-min-mins')?.value, 10) || 15;

    try {
      const updated = await window.ProfileService.updateProfile(user.id, {
        name,
        daily_goal_minutes: Math.round(dailyHours * 60),
        weekly_goal_minutes: Math.round(weeklyHours * 60),
        streak_requirement: streakReq,
        streak_min_minutes: streakMin
      });

      window.AuthManager.currentProfile = updated;
      window.App.updateUserBadge(name, user.email);
      window.App.showToast('Profile & study goals updated.', 'success');
    } catch (err) {
      console.error('Error saving profile:', err);
      window.App.showToast('Failed to update profile: ' + err.message, 'error');
    }
  },

  async saveTimerSettings(e) {
    if (e) e.preventDefault();
    const user = window.AuthManager.currentUser;
    if (!user) return;

    const work = parseInt(document.getElementById('settings-pomo-work')?.value, 10) || 25;
    const shortB = parseInt(document.getElementById('settings-pomo-short')?.value, 10) || 5;
    const longB = parseInt(document.getElementById('settings-pomo-long')?.value, 10) || 15;
    const cycles = parseInt(document.getElementById('settings-pomo-cycles')?.value, 10) || 4;

    try {
      const updated = await window.SettingsService.updateSettings(user.id, {
        pomodoro_work_minutes: work,
        pomodoro_short_break_minutes: shortB,
        pomodoro_long_break_minutes: longB,
        pomodoro_cycles: cycles
      });

      window.AuthManager.currentSettings = updated;
      window.App.showToast('Timer defaults updated.', 'success');
    } catch (err) {
      console.error('Error saving timer defaults:', err);
      window.App.showToast('Failed to update timer settings: ' + err.message, 'error');
    }
  },

  async saveAppearanceSettings(e) {
    if (e) e.preventDefault();
    const user = window.AuthManager.currentUser;
    if (!user) return;

    const theme = document.getElementById('settings-theme-select')?.value || 'dark';
    const layout = document.getElementById('settings-layout-select')?.value || 'balanced';

    try {
      const updated = await window.SettingsService.updateSettings(user.id, {
        theme,
        dashboard_layout: layout
      });

      window.AuthManager.currentSettings = updated;
      document.documentElement.setAttribute('data-theme', theme);
      window.App.showToast('Appearance settings saved.', 'success');
    } catch (err) {
      console.error('Error saving appearance:', err);
      window.App.showToast('Failed to update appearance: ' + err.message, 'error');
    }
  },

  async requestNotifications() {
    const res = await window.NotificationManager.requestPermission();
    this.populateNotificationSettings(window.AuthManager.currentSettings);
    if (res.granted) {
      window.App.showToast('Notifications enabled.', 'success');
    } else {
      window.App.showToast(res.message, 'warning');
    }
  },

  async exportFullBackup() {
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      window.App.showToast('Preparing full JSON backup...', 'info');
      const [profile, settings, subjects, tasks, calendarEvents, studySessions, notes] = await Promise.all([
        window.ProfileService.getProfile(user.id),
        window.SettingsService.getSettings(user.id),
        window.SubjectService.getAll(user.id),
        window.TaskService.getAll(user.id),
        window.CalendarService.getAll(user.id),
        window.StudySessionService.getAll(user.id),
        window.NotesService.getAll(user.id)
      ]);

      window.ExportImport.exportJSONBackup({
        profile,
        userSettings: settings,
        subjects,
        tasks,
        calendarEvents,
        studySessions,
        notes
      });
      window.App.showToast('Backup downloaded successfully.', 'success');
    } catch (err) {
      console.error('Error exporting backup:', err);
      window.App.showToast('Export failed: ' + err.message, 'error');
    }
  },

  handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      const content = e.target?.result;
      const validation = window.ExportImport.validateBackup(content);
      if (!validation.valid) {
        window.App.showToast(validation.error, 'error');
        return;
      }

      const summary = validation.summary;
      const confirmMsg = `Restore backup with:\n• ${summary.subjectsCount} Subjects\n• ${summary.tasksCount} Tasks\n• ${summary.sessionsCount} Study Sessions\n• ${summary.eventsCount} Events\n• ${summary.notesCount} Notes\n\nThis will replace your current study data. Proceed?`;

      if (!confirm(confirmMsg)) return;

      await this.executeRestore(validation.data);
    };
    reader.readAsText(file);
  },

  async executeRestore(data) {
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      window.App.showToast('Restoring backup...', 'info');
      const supabase = window.SupabaseManager.getClient();

      // 1. Clear existing application data for current user
      await Promise.all([
        supabase.from('notes').delete().eq('user_id', user.id),
        supabase.from('study_sessions').delete().eq('user_id', user.id),
        supabase.from('calendar_events').delete().eq('user_id', user.id),
        supabase.from('tasks').delete().eq('user_id', user.id),
        supabase.from('subjects').delete().eq('user_id', user.id)
      ]);

      // 2. Insert Subjects and build old->new ID map
      const oldToNewSubjectId = new Map();
      if (data.subjects && data.subjects.length > 0) {
        for (const s of data.subjects) {
          const { data: created, error } = await supabase
            .from('subjects')
            .insert({ user_id: user.id, name: s.name, color: s.color })
            .select()
            .single();
          if (!error && created) {
            oldToNewSubjectId.set(s.id, created.id);
          }
        }
      }

      // 3. Insert Tasks
      if (data.tasks && data.tasks.length > 0) {
        const tasksToInsert = data.tasks.map((t) => ({
          user_id: user.id,
          subject_id: t.subject_id && oldToNewSubjectId.has(t.subject_id) ? oldToNewSubjectId.get(t.subject_id) : null,
          title: t.title,
          priority: t.priority,
          notes: t.notes,
          due_date: t.due_date,
          completed: t.completed,
          completed_at: t.completed_at
        }));
        await supabase.from('tasks').insert(tasksToInsert);
      }

      // 4. Insert Calendar Events
      if (data.calendarEvents && data.calendarEvents.length > 0) {
        const eventsToInsert = data.calendarEvents.map((e) => ({
          user_id: user.id,
          subject_id: e.subject_id && oldToNewSubjectId.has(e.subject_id) ? oldToNewSubjectId.get(e.subject_id) : null,
          title: e.title,
          description: e.description,
          event_type: e.event_type,
          start_time: e.start_time,
          end_time: e.end_time,
          all_day: e.all_day
        }));
        await supabase.from('calendar_events').insert(eventsToInsert);
      }

      // 5. Insert Study Sessions
      const oldToNewSessionId = new Map();
      if (data.studySessions && data.studySessions.length > 0) {
        for (const sess of data.studySessions) {
          const { data: created, error } = await supabase
            .from('study_sessions')
            .insert({
              user_id: user.id,
              subject_id: sess.subject_id && oldToNewSubjectId.has(sess.subject_id) ? oldToNewSubjectId.get(sess.subject_id) : null,
              topic: sess.topic,
              goal: sess.goal,
              started_at: sess.started_at,
              ended_at: sess.ended_at,
              duration_seconds: sess.duration_seconds,
              productivity_rating: sess.productivity_rating,
              notes: sess.notes,
              timer_mode: sess.timer_mode
            })
            .select()
            .single();
          if (!error && created) {
            oldToNewSessionId.set(sess.id, created.id);
          }
        }
      }

      // 6. Insert Notes
      if (data.notes && data.notes.length > 0) {
        const notesToInsert = data.notes.map((n) => ({
          user_id: user.id,
          subject_id: n.subject_id && oldToNewSubjectId.has(n.subject_id) ? oldToNewSubjectId.get(n.subject_id) : null,
          study_session_id: n.study_session_id && oldToNewSessionId.has(n.study_session_id) ? oldToNewSessionId.get(n.study_session_id) : null,
          title: n.title,
          content: n.content
        }));
        await supabase.from('notes').insert(notesToInsert);
      }

      window.App.showToast('Backup restored successfully!', 'success');
      await this.render();
    } catch (err) {
      console.error('Error during restore:', err);
      window.App.showToast('Restore failed: ' + err.message, 'error');
    }
  },

  openResetModal() {
    const modal = document.getElementById('reset-data-modal');
    if (modal) modal.classList.add('open');
  },

  async confirmResetAllData() {
    const input = document.getElementById('reset-confirm-text')?.value;
    if (input !== 'DELETE MY DATA') {
      window.App.showToast('Please type "DELETE MY DATA" exactly to confirm.', 'warning');
      return;
    }

    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      window.App.showToast('Resetting all application data...', 'info');
      const supabase = window.SupabaseManager.getClient();

      await Promise.all([
        supabase.from('notes').delete().eq('user_id', user.id),
        supabase.from('study_sessions').delete().eq('user_id', user.id),
        supabase.from('calendar_events').delete().eq('user_id', user.id),
        supabase.from('tasks').delete().eq('user_id', user.id),
        supabase.from('subjects').delete().eq('user_id', user.id),
        supabase.from('timer_state').update({ status: 'idle', accumulated_seconds: 0 }).eq('user_id', user.id)
      ]);

      document.getElementById('reset-data-modal')?.classList.remove('open');
      window.App.showToast('All study data has been reset.', 'success');
      window.App.switchView('dashboard');
    } catch (err) {
      console.error('Error resetting data:', err);
      window.App.showToast('Reset failed: ' + err.message, 'error');
    }
  }
};
