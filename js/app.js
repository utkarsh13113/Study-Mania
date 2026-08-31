/**
 * STUDY MANIA — MAIN APPLICATION COORDINATOR & ROUTER
 * SPA View Routing, Toast System, Modal Orchestration, Offline Detection, and Life-Cycle Bootstrapping.
 */

window.App = {
  currentView: 'dashboard',
  isDemoMode: false,

  /**
   * Application Entry Point on Page Load
   */
  async init() {
    this.setupEventListeners();
    this.setupNetworkMonitor();

    // Check Supabase initialization and Auth
    await window.AuthManager.init();
  },

  /**
   * Bootstraps the application once authenticated
   */
  async bootApp(user, profile, settings) {
    document.getElementById('auth-view')?.classList.remove('active');
    document.getElementById('onboarding-view')?.classList.remove('active');
    document.getElementById('app-container')?.classList.remove('hidden');

    this.updateUserBadge(profile?.name || 'Student', user.email);
    this.checkDemoModeStatus(user.id);
    this.switchView('dashboard');
  },

  updateUserBadge(name, email) {
    const nameEl = document.getElementById('dock-user-name');
    const emailEl = document.getElementById('dock-user-email');
    const avatarEl = document.getElementById('dock-user-avatar');

    if (nameEl) nameEl.textContent = name;
    if (emailEl) emailEl.textContent = email;
    if (avatarEl) avatarEl.textContent = (name || 'S').charAt(0).toUpperCase();
  },

  async checkDemoModeStatus(userId) {
    const banner = document.getElementById('demo-mode-banner');
    if (banner) {
      banner.classList.toggle('hidden', !this.isDemoMode);
    }
  },

  /**
   * SPA View Switcher
   */
  switchView(viewName) {
    this.currentView = viewName;

    // Update Dock Navigation items
    document.querySelectorAll('.nav-item button').forEach((btn) => {
      if (btn.dataset.view === viewName) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Update View Containers
    document.querySelectorAll('.app-view').forEach((view) => {
      if (view.id === `${viewName}-view`) {
        view.classList.add('active');
      } else {
        view.classList.remove('active');
      }
    });

    // Scroll to top of content
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Render corresponding view
    switch (viewName) {
      case 'dashboard':
        window.DashboardView.render();
        break;
      case 'tasks':
        window.TasksView.render();
        break;
      case 'calendar':
        window.CalendarView.render();
        break;
      case 'timer':
        window.TimerView.render();
        break;
      case 'history':
        window.HistoryView.render();
        break;
      case 'analytics':
        window.AnalyticsView.render();
        break;
      case 'insights':
        window.InsightsView.render();
        break;
      case 'notes':
        window.NotesView.render();
        break;
      case 'settings':
        window.SettingsView.render();
        break;
    }
  },

  /**
   * Global Toast Notification Manager
   */
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const iconMap = {
      success: '✓',
      error: '✕',
      warning: '⚠️',
      info: 'ℹ'
    };

    toast.innerHTML = `
      <span style="font-weight: 700;">${iconMap[type] || 'ℹ'}</span>
      <span style="flex: 1;">${window.Formatters.escapeHTML(message)}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease-out';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  /**
   * Network & Offline Detection
   */
  setupNetworkMonitor() {
    const statusEl = document.getElementById('connection-status-pill');
    const updateStatus = () => {
      const online = navigator.onLine;
      if (statusEl) {
        statusEl.classList.toggle('offline', !online);
        statusEl.querySelector('.status-text').textContent = online ? 'Connected' : 'Offline Mode';
      }
      if (!online) {
        this.showToast('You are currently offline. Changes will not sync to Supabase until reconnected.', 'warning');
      }
    };

    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
  },

  /**
   * Global Event Listeners (Modals, Auth Forms, Keyboard)
   */
  setupEventListeners() {
    // 1. Navigation Dock Click Delegations
    document.querySelectorAll('.nav-item button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        if (view) this.switchView(view);
      });
    });

    // 2. Escape Key to close open modals
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
        if (window.FocusView.isOpen) window.FocusView.close();
      }
    });

    // 3. Modal Backdrop Click to close
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('open');
      });
    });

    // 4. Auth Switchers (Login <-> Sign Up <-> Forgot Password)
    document.getElementById('auth-goto-signup')?.addEventListener('click', () => {
      document.getElementById('auth-login-card')?.classList.add('hidden');
      document.getElementById('auth-signup-card')?.classList.remove('hidden');
      document.getElementById('auth-forgot-card')?.classList.add('hidden');
    });

    document.getElementById('auth-goto-login')?.addEventListener('click', () => {
      document.getElementById('auth-login-card')?.classList.remove('hidden');
      document.getElementById('auth-signup-card')?.classList.add('hidden');
      document.getElementById('auth-forgot-card')?.classList.add('hidden');
    });

    document.getElementById('auth-goto-forgot')?.addEventListener('click', () => {
      document.getElementById('auth-login-card')?.classList.add('hidden');
      document.getElementById('auth-signup-card')?.classList.add('hidden');
      document.getElementById('auth-forgot-card')?.classList.remove('hidden');
    });

    document.getElementById('auth-back-login')?.addEventListener('click', () => {
      document.getElementById('auth-login-card')?.classList.remove('hidden');
      document.getElementById('auth-signup-card')?.classList.add('hidden');
      document.getElementById('auth-forgot-card')?.classList.add('hidden');
    });

    // 5. Auth Form Submissions
    document.getElementById('auth-login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email')?.value;
      const password = document.getElementById('login-password')?.value;
      const btn = document.getElementById('login-submit-btn');

      if (btn) btn.disabled = true;
      try {
        await window.AuthManager.signIn(email, password);
      } catch (err) {
        this.showToast('Login failed: ' + err.message, 'error');
        if (btn) btn.disabled = false;
      }
    });

    document.getElementById('auth-signup-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('signup-name')?.value;
      const email = document.getElementById('signup-email')?.value;
      const password = document.getElementById('signup-password')?.value;
      const confirmPass = document.getElementById('signup-confirm-password')?.value;
      const btn = document.getElementById('signup-submit-btn');

      if (password !== confirmPass) {
        this.showToast('Passwords do not match.', 'warning');
        return;
      }

      if (btn) btn.disabled = true;
      try {
        const res = await window.AuthManager.signUp(name, email, password);
        if (res.user && !res.session) {
          this.showToast('Sign up successful! Please check your email to verify your account.', 'info');
        } else {
          this.showToast('Account created successfully!', 'success');
        }
      } catch (err) {
        this.showToast('Sign up error: ' + err.message, 'error');
        if (btn) btn.disabled = false;
      }
    });

    document.getElementById('auth-forgot-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('forgot-email')?.value;
      const btn = document.getElementById('forgot-submit-btn');

      if (btn) btn.disabled = true;
      try {
        await window.AuthManager.sendPasswordResetEmail(email);
        this.showToast('Password reset link sent to your email.', 'success');
        document.getElementById('auth-goto-login')?.click();
      } catch (err) {
        this.showToast('Error: ' + err.message, 'error');
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    // 6. Setup Wizard Modal Form (Runtime Supabase Configuration)
    document.getElementById('setup-wizard-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = document.getElementById('setup-supabase-url')?.value.trim();
      const key = document.getElementById('setup-supabase-anon-key')?.value.trim();

      try {
        window.APP_CONFIG.saveCustomConfig(url, key);
        window.SupabaseManager.init();
        const test = await window.SupabaseManager.testConnection();
        if (!test.success) {
          throw new Error(test.message);
        }

        document.getElementById('setup-wizard-modal')?.classList.remove('open');
        this.showToast('Supabase connection established!', 'success');
        await window.AuthManager.init();
      } catch (err) {
        this.showToast('Connection failed: ' + err.message, 'error');
      }
    });
  },

  /**
   * Starts quick session from Dashboard modal
   */
  async startQuickSession() {
    const subjectId = document.getElementById('quick-subject-select')?.value || null;
    const topic = document.getElementById('quick-topic-input')?.value || 'Quick Study';
    const goal = document.getElementById('quick-goal-input')?.value || null;

    document.getElementById('quick-start-modal')?.classList.remove('open');

    // Switch to Timer view
    this.switchView('timer');

    // Pre-populate & Start
    setTimeout(() => {
      if (document.getElementById('timer-subject-select')) document.getElementById('timer-subject-select').value = subjectId || '';
      if (document.getElementById('timer-topic-input')) document.getElementById('timer-topic-input').value = topic;
      if (document.getElementById('timer-goal-input')) document.getElementById('timer-goal-input').value = goal || '';
      window.TimerView.handleStart();
    }, 150);
  },

  onUserLoggedOut() {
    this.showToast('You have been logged out.', 'info');
  }
};

// Initialize Application when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  window.App.init();
});
