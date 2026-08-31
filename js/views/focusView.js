/**
 * STUDY MANIA — FULL-SCREEN FOCUS MODE CONTROLLER
 * Minimalist, distraction-free environment for deep study sessions.
 */

window.FocusView = {
  isOpen: false,

  open() {
    this.isOpen = true;
    const overlay = document.getElementById('focus-mode-overlay');
    if (overlay) {
      overlay.classList.add('active');
    }

    // Try Request Fullscreen if supported
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }

    this.syncFocusData();
  },

  close() {
    this.isOpen = false;
    const overlay = document.getElementById('focus-mode-overlay');
    if (overlay) {
      overlay.classList.remove('active');
    }

    if (document.exitFullscreen && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  },

  syncFocusData() {
    const timerState = window.TimerView.activeState;
    const subjectEl = document.getElementById('focus-subject-text');
    const topicEl = document.getElementById('focus-topic-text');
    const goalEl = document.getElementById('focus-goal-text');

    if (subjectEl) subjectEl.textContent = timerState?.subjects?.name || 'General Study';
    if (topicEl) topicEl.textContent = timerState?.topic || 'Focus Session';
    if (goalEl) goalEl.textContent = timerState?.goal ? `Goal: ${timerState.goal}` : '';

    this.updateControls(timerState?.status);
  },

  updateTick(state, elapsed) {
    if (!this.isOpen) return;

    let displaySeconds = elapsed;
    if (state.mode === 'countdown') {
      displaySeconds = Math.max(0, (state.target_seconds || 1800) - elapsed);
    } else if (state.mode === 'pomodoro') {
      const pomo = state.pomodoro_settings;
      const phaseDuration = (pomo.phase === 'work' ? pomo.work : (pomo.phase === 'shortBreak' ? pomo.shortBreak : pomo.longBreak)) * 60;
      displaySeconds = Math.max(0, phaseDuration - elapsed);
    }

    const digitsEl = document.getElementById('focus-timer-digits');
    if (digitsEl) {
      digitsEl.textContent = window.Formatters.formatDuration(displaySeconds, 'clock');
    }

    this.updateControls(state.status);
  },

  updateControls(status) {
    const pauseBtn = document.getElementById('focus-pause-btn');
    const resumeBtn = document.getElementById('focus-resume-btn');

    if (pauseBtn) pauseBtn.classList.toggle('hidden', status !== 'running');
    if (resumeBtn) resumeBtn.classList.toggle('hidden', status !== 'paused');
  },

  togglePause() {
    if (window.TimerView.activeState?.status === 'running') {
      window.TimerView.handlePause();
    } else {
      window.TimerView.handleResume();
    }
  },

  stopAndExit() {
    this.close();
    window.TimerView.handleStop();
  }
};
