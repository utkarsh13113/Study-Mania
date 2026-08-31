/**
 * STUDY MANIA — FORMATTERS & UTILITY HELPERS
 */

window.Formatters = {
  /**
   * Formats duration in seconds into human readable text or clock format
   * @param {number} totalSeconds
   * @param {'human' | 'clock' | 'short'} type
   */
  formatDuration(totalSeconds, type = 'human') {
    if (!totalSeconds || totalSeconds < 0 || isNaN(totalSeconds)) {
      return type === 'clock' ? '00:00:00' : '0m';
    }

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);

    if (type === 'clock') {
      const pad = (n) => String(n).padStart(2, '0');
      return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    }

    if (type === 'short') {
      if (hours > 0) return `${hours}h ${minutes}m`;
      if (minutes > 0) return `${minutes}m`;
      return `${seconds}s`;
    }

    // Default 'human'
    const parts = [];
    if (hours > 0) parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
    if (minutes > 0) parts.push(`${minutes} ${minutes === 1 ? 'min' : 'mins'}`);
    if (parts.length === 0) parts.push(`${seconds}s`);
    return parts.join(' ');
  },

  /**
   * Returns a personalized greeting based on client local time
   */
  getGreeting(name = 'Student') {
    const hour = new Date().getHours();
    let salutation = 'Good morning';
    if (hour >= 12 && hour < 17) {
      salutation = 'Good afternoon';
    } else if (hour >= 17 || hour < 5) {
      salutation = 'Good evening';
    }
    return `${salutation}, ${this.escapeHTML(name)}`;
  },

  /**
   * Formats ISO date string into readable local date
   */
  formatDate(dateStr, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleDateString(undefined, options);
    } catch {
      return '—';
    }
  },

  /**
   * Formats ISO date string into local time
   */
  formatTime(dateStr) {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    } catch {
      return '—';
    }
  },

  /**
   * Formats ISO date string into Date + Time
   */
  formatDateTime(dateStr) {
    if (!dateStr) return '—';
    return `${this.formatDate(dateStr)} at ${this.formatTime(dateStr)}`;
  },

  /**
   * HTML escape to prevent XSS in dynamic rendering
   */
  escapeHTML(str) {
    if (!str && str !== 0) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  /**
   * Generates priority badge HTML
   */
  getPriorityBadge(priority) {
    const p = Math.max(1, Math.min(5, parseInt(priority, 10) || 3));
    const labels = {
      1: 'P1 Urgent',
      2: 'P2 High',
      3: 'P3 Medium',
      4: 'P4 Low',
      5: 'P5 Optional'
    };
    return `<span class="badge badge-p${p}">${labels[p]}</span>`;
  },

  /**
   * Generates subject chip HTML
   */
  getSubjectBadge(subject) {
    if (!subject) {
      return `<span class="subject-chip"><span class="subject-dot" style="background:#64748b;"></span>General</span>`;
    }
    const name = this.escapeHTML(subject.name || 'General');
    const color = subject.color || '#3b82f6';
    return `<span class="subject-chip"><span class="subject-dot" style="background:${color};"></span>${name}</span>`;
  }
};
