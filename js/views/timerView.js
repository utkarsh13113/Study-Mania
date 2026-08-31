/**
 * STUDY MANIA — STUDY TIMER VIEW CONTROLLER
 * Stopwatch, Countdown, and customizable Pomodoro timer with drift-free timestamp engine.
 */

window.TimerView = {
  activeState: null,
  tickInterval: null,
  allSubjects: [],

  async render() {
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      this.allSubjects = await window.SubjectService.getAll(user.id);
      this.renderSubjectOptions();

      // Load active state from Supabase
      this.activeState = await window.TimerService.getState(user.id);
      this.updateUIFromState();
      this.startTickLoop();
    } catch (err) {
      console.error('Error rendering timer:', err);
      window.App.showToast('Failed to load timer state.', 'error');
    }
  },

  renderSubjectOptions() {
    const select = document.getElementById('timer-subject-select');
    if (!select) return;

    let html = '<option value="">No Subject (General)</option>';
    this.allSubjects.forEach((s) => {
      html += `<option value="${s.id}">${window.Formatters.escapeHTML(s.name)}</option>`;
    });
    select.innerHTML = html;
  },

  setMode(mode) {
    if (this.activeState && this.activeState.status === 'running') {
      window.App.showToast('Please pause or stop the current session before switching modes.', 'warning');
      return;
    }

    if (this.activeState) {
      this.activeState.mode = mode;
    }
    document.querySelectorAll('.timer-mode-btn').forEach((btn) => {
      if (btn.dataset.mode === mode) btn.classList.add('active');
      else btn.classList.remove('active');
    });

    // Toggle mode specific setup controls
    const countdownSetup = document.getElementById('countdown-setup-panel');
    const pomodoroSetup = document.getElementById('pomodoro-setup-panel');

    if (countdownSetup) countdownSetup.classList.toggle('hidden', mode !== 'countdown');
    if (pomodoroSetup) pomodoroSetup.classList.toggle('hidden', mode !== 'pomodoro');

    this.updateDisplay(0);
  },

  /**
   * Starts or resumes study session
   */
  async handleStart() {
    const user = window.AuthManager.currentUser;
    if (!user) return;

    const mode = this.activeState?.mode || 'stopwatch';
    const subjectId = document.getElementById('timer-subject-select')?.value || null;
    const topic = document.getElementById('timer-topic-input')?.value || null;
    const goal = document.getElementById('timer-goal-input')?.value || null;

    let targetSeconds = 0;
    let pomodoroSettings = null;

    if (mode === 'countdown') {
      const mins = parseInt(document.getElementById('countdown-minutes-input')?.value, 10) || 30;
      targetSeconds = mins * 60;
    } else if (mode === 'pomodoro') {
      const workMins = parseInt(document.getElementById('pomo-work-input')?.value, 10) || 25;
      const shortMins = parseInt(document.getElementById('pomo-short-input')?.value, 10) || 5;
      const longMins = parseInt(document.getElementById('pomo-long-input')?.value, 10) || 15;
      const cycles = parseInt(document.getElementById('pomo-cycles-input')?.value, 10) || 4;

      targetSeconds = workMins * 60;
      pomodoroSettings = {
        work: workMins,
        shortBreak: shortMins,
        longBreak: longMins,
        cycles,
        currentCycle: 1,
        phase: 'work'
      };
    }

    try {
      this.activeState = await window.TimerService.startTimer(user.id, {
        mode,
        subject_id: subjectId,
        topic,
        goal,
        target_seconds: targetSeconds,
        pomodoro_settings: pomodoroSettings
      });

      this.updateUIFromState();
      window.App.showToast('Study session started. Stay focused!', 'info');
    } catch (err) {
      console.error('Error starting timer:', err);
      window.App.showToast('Failed to start timer: ' + err.message, 'error');
    }
  },

  /**
   * Pauses study session
   */
  async handlePause() {
    const user = window.AuthManager.currentUser;
    if (!user || !this.activeState) return;

    try {
      this.activeState = await window.TimerService.pauseTimer(user.id, this.activeState);
      this.updateUIFromState();
      window.App.showToast('Timer paused.', 'info');
    } catch (err) {
      console.error('Error pausing timer:', err);
      window.App.showToast('Failed to pause timer: ' + err.message, 'error');
    }
  },

  /**
   * Resumes paused study session
   */
  async handleResume() {
    const user = window.AuthManager.currentUser;
    if (!user) return;

    try {
      this.activeState = await window.TimerService.resumeTimer(user.id);
      this.updateUIFromState();
      window.App.showToast('Timer resumed.', 'info');
    } catch (err) {
      console.error('Error resuming timer:', err);
      window.App.showToast('Failed to resume timer: ' + err.message, 'error');
    }
  },

  /**
   * Stops timer and opens completion review modal
   */
  async handleStop() {
    const user = window.AuthManager.currentUser;
    if (!user || !this.activeState) return;

    const elapsedSeconds = window.TimerService.calculateElapsed(this.activeState);

    if (elapsedSeconds < 10) {
      // Short / accidental session
      if (confirm('Session is less than 10 seconds. Discard without saving?')) {
        await window.TimerService.resetTimer(user.id);
        this.activeState.status = 'idle';
        this.updateUIFromState();
        return;
      }
    }

    // Open completion modal
    this.openCompletionModal(elapsedSeconds);
  },

  openCompletionModal(elapsedSeconds) {
    const modal = document.getElementById('session-complete-modal');
    if (!modal) return;

    document.getElementById('complete-duration-text').textContent = window.Formatters.formatDuration(elapsedSeconds, 'human');
    document.getElementById('complete-subject-text').textContent = this.activeState.subjects?.name || 'General';
    document.getElementById('complete-topic-text').textContent = this.activeState.topic || 'General Study';
    document.getElementById('complete-notes-input').value = '';

    // Reset rating stars/chips
    document.querySelectorAll('.rating-star').forEach((star) => star.classList.remove('selected'));
    document.getElementById('complete-rating-val').value = '5';
    document.querySelector('.rating-star[data-rating="5"]')?.classList.add('selected');

    modal.classList.add('open');
  },

  /**
   * Finalizes and records study session into Supabase
   */
  async finalizeSession() {
    const user = window.AuthManager.currentUser;
    if (!user || !this.activeState) return;

    const elapsedSeconds = window.TimerService.calculateElapsed(this.activeState);
    const rating = parseInt(document.getElementById('complete-rating-val')?.value, 10) || 5;
    const notes = document.getElementById('complete-notes-input')?.value.trim() || null;

    try {
      // 1. Create study_session record
      await window.StudySessionService.create(user.id, {
        subject_id: this.activeState.subject_id,
        topic: this.activeState.topic,
        goal: this.activeState.goal,
        started_at: this.activeState.started_at || new Date(Date.now() - elapsedSeconds * 1000).toISOString(),
        ended_at: new Date().toISOString(),
        duration_seconds: elapsedSeconds,
        productivity_rating: rating,
        notes,
        timer_mode: this.activeState.mode
      });

      // 2. Reset timer state in Supabase
      await window.TimerService.resetTimer(user.id);
      this.activeState.status = 'idle';

      // 3. Close modal & notify
      document.getElementById('session-complete-modal')?.classList.remove('open');
      window.App.showToast('Study session recorded successfully! 🎉', 'success');

      // Send Browser Notification
      window.NotificationManager.send('Study Session Completed!', {
        body: `Great job! You studied for ${window.Formatters.formatDuration(elapsedSeconds, 'human')}.`
      });

      this.updateUIFromState();
    } catch (err) {
      console.error('Error finalizing session:', err);
      window.App.showToast('Failed to save session: ' + err.message, 'error');
    }
  },

  /**
   * High-accuracy tick loop (interval ticks UI, timestamps govern math)
   */
  startTickLoop() {
    if (this.tickInterval) clearInterval(this.tickInterval);

    this.tickInterval = setInterval(() => {
      if (!this.activeState || this.activeState.status === 'idle') {
        this.updateDisplay(0);
        return;
      }

      const elapsed = window.TimerService.calculateElapsed(this.activeState);

      if (this.activeState.mode === 'stopwatch') {
        this.updateDisplay(elapsed);
      } else if (this.activeState.mode === 'countdown') {
        const target = this.activeState.target_seconds || 1800;
        const remaining = Math.max(0, target - elapsed);
        this.updateDisplay(remaining);

        if (remaining === 0 && this.activeState.status === 'running') {
          this.handleNaturalCompletion();
        }
      } else if (this.activeState.mode === 'pomodoro') {
        const pomo = this.activeState.pomodoro_settings;
        const phaseDuration = (pomo.phase === 'work' ? pomo.work : (pomo.phase === 'shortBreak' ? pomo.shortBreak : pomo.longBreak)) * 60;
        const remaining = Math.max(0, phaseDuration - elapsed);
        this.updateDisplay(remaining);

        if (remaining === 0 && this.activeState.status === 'running') {
          this.handlePomodoroTransition();
        }
      }

      // Sync focus mode if active
      if (window.FocusView && typeof window.FocusView.updateTick === 'function') {
        window.FocusView.updateTick(this.activeState, elapsed);
      }
    }, 1000);
  },

  updateDisplay(displaySeconds) {
    const formatted = window.Formatters.formatDuration(displaySeconds, 'clock');
    const digitsEl = document.getElementById('timer-display-digits');
    if (digitsEl) digitsEl.textContent = formatted;

    // Update document title for background visibility
    if (this.activeState?.status === 'running') {
      document.title = `(${formatted}) Study Mania`;
    } else {
      document.title = 'Study Mania — Student Productivity';
    }
  },

  updateUIFromState() {
    if (!this.activeState) return;

    const status = this.activeState.status;
    const startBtn = document.getElementById('timer-start-btn');
    const pauseBtn = document.getElementById('timer-pause-btn');
    const resumeBtn = document.getElementById('timer-resume-btn');
    const stopBtn = document.getElementById('timer-stop-btn');
    const statusText = document.getElementById('timer-status-indicator');

    if (startBtn) startBtn.classList.toggle('hidden', status !== 'idle');
    if (pauseBtn) pauseBtn.classList.toggle('hidden', status !== 'running');
    if (resumeBtn) resumeBtn.classList.toggle('hidden', status !== 'paused');
    if (stopBtn) stopBtn.classList.toggle('hidden', status === 'idle');

    if (statusText) {
      statusText.textContent = status === 'running' ? 'Focus Session in Progress' : status === 'paused' ? 'Session Paused' : 'Ready to Study';
      statusText.className = `badge ${status === 'running' ? 'badge-p4' : status === 'paused' ? 'badge-p3' : 'badge-p5'}`;
    }

    if (this.activeState.subject_id) {
      const select = document.getElementById('timer-subject-select');
      if (select) select.value = this.activeState.subject_id;
    }
    if (this.activeState.topic) {
      const topicInput = document.getElementById('timer-topic-input');
      if (topicInput) topicInput.value = this.activeState.topic;
    }
    if (this.activeState.goal) {
      const goalInput = document.getElementById('timer-goal-input');
      if (goalInput) goalInput.value = this.activeState.goal;
    }
  },

  handleNaturalCompletion() {
    window.NotificationManager.send('Countdown Completed!', {
      body: 'Your study timer has completed. Take a well-deserved break!'
    });
    this.handleStop();
  },

  async handlePomodoroTransition() {
    const user = window.AuthManager.currentUser;
    if (!user || !this.activeState) return;

    const pomo = this.activeState.pomodoro_settings;
    if (pomo.phase === 'work') {
      // Work session ended -> Break time
      const isLongBreak = pomo.currentCycle >= pomo.cycles;
      pomo.phase = isLongBreak ? 'longBreak' : 'shortBreak';
      window.NotificationManager.send('Work Interval Finished!', {
        body: isLongBreak ? 'Great set! Take a 15 min long break.' : 'Good job! Take a 5 min short break.'
      });
    } else {
      // Break ended -> Next work cycle
      if (pomo.phase === 'longBreak') {
        pomo.currentCycle = 1;
      } else {
        pomo.currentCycle += 1;
      }
      pomo.phase = 'work';
      window.NotificationManager.send('Break Over!', { body: 'Time to jump back into your study session.' });
    }

    // Restart timer for next phase
    await window.TimerService.updatePomodoro(user.id, pomo);
    await window.TimerService.startTimer(user.id, {
      mode: 'pomodoro',
      subject_id: this.activeState.subject_id,
      topic: this.activeState.topic,
      goal: this.activeState.goal,
      pomodoro_settings: pomo
    });
    this.updateUIFromState();
  },

  /**
   * Multi-tab Realtime sync receiver
   */
  onRemoteTimerSync(remoteState) {
    if (!remoteState) return;
    this.activeState = remoteState;
    this.updateUIFromState();
  }
};
