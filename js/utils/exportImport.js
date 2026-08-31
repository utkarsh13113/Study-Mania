/**
 * STUDY MANIA — EXPORT & IMPORT DATA ENGINE
 * RFC 4180 CSV export, full structured JSON backup, validation, and safe data restoration.
 */

window.ExportImport = {
  /**
   * Generates RFC 4180 CSV for Study Sessions and triggers browser download
   */
  exportSessionsCSV(sessions = [], subjects = []) {
    if (!sessions || sessions.length === 0) {
      throw new Error('No study sessions found to export.');
    }

    const subMap = new Map();
    subjects.forEach((s) => subMap.set(s.id, s.name));

    const headers = [
      'ID',
      'Date',
      'Start Time',
      'End Time',
      'Subject',
      'Topic',
      'Goal',
      'Duration (Seconds)',
      'Duration (Formatted)',
      'Productivity Rating (1-5)',
      'Timer Mode',
      'Notes'
    ];

    const escapeCSV = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = sessions.map((s) => {
      const subjectName = s.subject_id && subMap.has(s.subject_id) ? subMap.get(s.subject_id) : 'General';
      const formattedDur = window.Formatters.formatDuration(s.duration_seconds, 'human');
      const dateStr = s.started_at ? new Date(s.started_at).toISOString().split('T')[0] : '';
      const startStr = s.started_at ? new Date(s.started_at).toLocaleTimeString() : '';
      const endStr = s.ended_at ? new Date(s.ended_at).toLocaleTimeString() : '';

      return [
        escapeCSV(s.id),
        escapeCSV(dateStr),
        escapeCSV(startStr),
        escapeCSV(endStr),
        escapeCSV(subjectName),
        escapeCSV(s.topic || ''),
        escapeCSV(s.goal || ''),
        s.duration_seconds || 0,
        escapeCSV(formattedDur),
        s.productivity_rating || '',
        escapeCSV(s.timer_mode || 'stopwatch'),
        escapeCSV(s.notes || '')
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const filename = `study_mania_sessions_${new Date().toISOString().split('T')[0]}.csv`;
    this.triggerDownload(blob, filename);
  },

  /**
   * Generates full structured JSON backup and triggers browser download
   */
  exportJSONBackup(dataset = {}) {
    const backup = {
      app: 'Study Mania',
      version: '2.0.0',
      exportedAt: new Date().toISOString(),
      data: {
        profile: dataset.profile || {},
        userSettings: dataset.userSettings || {},
        subjects: dataset.subjects || [],
        tasks: dataset.tasks || [],
        calendarEvents: dataset.calendarEvents || [],
        studySessions: dataset.studySessions || [],
        notes: dataset.notes || []
      }
    };

    const jsonStr = JSON.stringify(backup, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
    const filename = `study_mania_backup_${new Date().toISOString().split('T')[0]}.json`;
    this.triggerDownload(blob, filename);
  },

  /**
   * Validates uploaded JSON backup structure
   */
  validateBackup(jsonString) {
    if (!jsonString || typeof jsonString !== 'string') {
      return { valid: false, error: 'Empty or invalid file content.' };
    }

    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || typeof parsed !== 'object') {
        return { valid: false, error: 'JSON root must be an object.' };
      }

      if (!parsed.data || typeof parsed.data !== 'object') {
        return { valid: false, error: 'Backup does not contain a valid "data" property.' };
      }

      const { data } = parsed;
      const subjects = Array.isArray(data.subjects) ? data.subjects : [];
      const tasks = Array.isArray(data.tasks) ? data.tasks : [];
      const studySessions = Array.isArray(data.studySessions) ? data.studySessions : [];
      const calendarEvents = Array.isArray(data.calendarEvents) ? data.calendarEvents : [];
      const notes = Array.isArray(data.notes) ? data.notes : [];

      return {
        valid: true,
        data: {
          profile: data.profile || {},
          userSettings: data.userSettings || {},
          subjects,
          tasks,
          studySessions,
          calendarEvents,
          notes
        },
        summary: {
          subjectsCount: subjects.length,
          tasksCount: tasks.length,
          sessionsCount: studySessions.length,
          eventsCount: calendarEvents.length,
          notesCount: notes.length
        }
      };
    } catch (err) {
      return { valid: false, error: 'Malformed JSON file: ' + err.message };
    }
  },

  /**
   * Helper to trigger browser download
   */
  triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};
