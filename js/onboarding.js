/**
 * STUDY MANIA — FIRST-TIME ONBOARDING WIZARD
 * Guided setup for Name, Study Goals, Streak Requirements, Subjects, and Demo / Fresh Start.
 */

window.OnboardingWizard = {
  currentStep: 1,
  totalSteps: 4,
  subjects: [
    { name: 'Computer Science', color: '#10b981' },
    { name: 'Mathematics', color: '#3b82f6' },
    { name: 'Physics', color: '#8b5cf6' },
    { name: 'Chemistry', color: '#f59e0b' },
    { name: 'Biology', color: '#ec4899' },
    { name: 'English', color: '#06b6d4' }
  ],

  show(profile) {
    document.getElementById('auth-view')?.classList.remove('active');
    document.getElementById('app-container')?.classList.add('hidden');
    const onboardingView = document.getElementById('onboarding-view');
    if (onboardingView) {
      onboardingView.classList.add('active');
      this.currentStep = 1;
      this.populateInitialData(profile);
      this.renderStep(1);
    }
  },

  populateInitialData(profile) {
    const nameInput = document.getElementById('onboard-name');
    if (nameInput && profile?.name) {
      nameInput.value = profile.name;
    }
    this.renderSubjectPills();
  },

  renderStep(step) {
    this.currentStep = step;
    for (let i = 1; i <= this.totalSteps; i++) {
      const el = document.getElementById(`onboard-step-${i}`);
      if (el) {
        if (i === step) el.classList.remove('hidden');
        else el.classList.add('hidden');
      }
    }

    // Step indicator pills
    const indicators = document.querySelectorAll('.onboard-step-indicator');
    indicators.forEach((ind, idx) => {
      if (idx + 1 <= step) {
        ind.classList.add('active');
      } else {
        ind.classList.remove('active');
      }
    });
  },

  nextStep() {
    if (this.currentStep < this.totalSteps) {
      this.renderStep(this.currentStep + 1);
    }
  },

  prevStep() {
    if (this.currentStep > 1) {
      this.renderStep(this.currentStep - 1);
    }
  },

  renderSubjectPills() {
    const container = document.getElementById('onboard-subjects-container');
    if (!container) return;

    container.innerHTML = this.subjects
      .map(
        (sub, idx) => `
        <div class="subject-chip" style="padding: 6px 12px; font-size: 0.875rem;">
          <span class="subject-dot" style="background:${sub.color};"></span>
          <span>${window.Formatters.escapeHTML(sub.name)}</span>
          <button type="button" onclick="window.OnboardingWizard.removeSubject(${idx})" style="background:none;border:none;color:#94a3b8;cursor:pointer;margin-left:4px;">&times;</button>
        </div>
      `
      )
      .join('');
  },

  addSubject() {
    const nameInput = document.getElementById('onboard-new-subject-name');
    const colorInput = document.getElementById('onboard-new-subject-color');
    if (!nameInput || !nameInput.value.trim()) return;

    this.subjects.push({
      name: nameInput.value.trim(),
      color: colorInput?.value || '#3b82f6'
    });
    nameInput.value = '';
    this.renderSubjectPills();
  },

  removeSubject(index) {
    if (this.subjects.length <= 1) {
      window.App.showToast('Please keep at least one subject.', 'warning');
      return;
    }
    this.subjects.splice(index, 1);
    this.renderSubjectPills();
  },

  /**
   * Finalizes onboarding either with Demo Data or Fresh Start
   */
  async complete(withDemo = false) {
    const user = window.AuthManager.currentUser;
    if (!user) return;

    const name = document.getElementById('onboard-name')?.value.trim() || 'Student';
    const dailyHours = parseFloat(document.getElementById('onboard-daily-goal')?.value) || 2;
    const weeklyHours = parseFloat(document.getElementById('onboard-weekly-goal')?.value) || 12;
    const streakReq = document.querySelector('input[name="onboard-streak-req"]:checked')?.value || 'any_session';
    const minMins = parseInt(document.getElementById('onboard-streak-min-mins')?.value, 10) || 15;

    const finishBtn = document.getElementById('onboard-finish-btn');
    if (finishBtn) finishBtn.disabled = true;

    try {
      // 1. Update Profile in Supabase
      const updatedProfile = await window.ProfileService.completeOnboarding(user.id, {
        name,
        daily_goal_minutes: Math.round(dailyHours * 60),
        weekly_goal_minutes: Math.round(weeklyHours * 60),
        streak_requirement: streakReq,
        streak_min_minutes: minMins
      });
      window.AuthManager.currentProfile = updatedProfile;

      // 2. Insert Custom Subjects in Supabase
      const createdSubjects = [];
      for (const sub of this.subjects) {
        const res = await window.SubjectService.create(user.id, sub);
        createdSubjects.push(res);
      }

      // 3. Handle Demo Mode insertion if selected
      if (withDemo) {
        window.App.showToast('Generating demo productivity data...', 'info');
        const subjectMap = {};
        createdSubjects.forEach((s) => {
          subjectMap[s.name] = s.id;
        });

        const demo = window.DemoDataGenerator.generate(user.id);
        const supabase = window.SupabaseManager.getClient();

        // Tasks
        const tasks = demo.getTasks(subjectMap);
        for (const t of tasks) {
          await supabase.from('tasks').insert(t);
        }

        // Calendar Events
        const events = demo.getCalendarEvents(subjectMap);
        for (const e of events) {
          await supabase.from('calendar_events').insert(e);
        }

        // Study Sessions
        const sessions = demo.getStudySessions(subjectMap);
        for (const s of sessions) {
          await supabase.from('study_sessions').insert(s);
        }

        // Notes
        const notes = demo.getNotes(subjectMap);
        for (const n of notes) {
          await supabase.from('notes').insert(n);
        }

        window.App.isDemoMode = true;
      }

      // 4. Hide Onboarding and Boot Dashboard
      document.getElementById('onboarding-view')?.classList.remove('active');
      window.App.showToast('Welcome to Study Mania!', 'success');
      await window.App.bootApp(user, updatedProfile, window.AuthManager.currentSettings);
    } catch (err) {
      console.error('Error completing onboarding:', err);
      window.App.showToast('Failed to complete onboarding: ' + err.message, 'error');
      if (finishBtn) finishBtn.disabled = false;
    }
  }
};
