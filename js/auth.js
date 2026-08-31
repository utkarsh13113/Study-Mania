/**
 * STUDY MANIA — AUTHENTICATION CONTROLLER & STATE MACHINE
 * Handles Supabase Auth session lifecycles, sign up, login, password recovery, and screen routing.
 */

window.AuthManager = {
  currentUser: null,
  currentProfile: null,
  currentSettings: null,

  /**
   * Initializes Auth listeners and checks persisted session
   */
  async init() {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) {
      this.showConfigScreen();
      return;
    }

    try {
      // 1. Check existing session
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) throw error;

      if (session && session.user) {
        await this.handleAuthenticatedUser(session.user);
      } else {
        this.showAuthScreen();
      }

      // 2. Setup Real-time Auth State Change Listener
      supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          await this.handleAuthenticatedUser(session.user);
        } else if (event === 'SIGNED_OUT') {
          this.handleSignedOut();
        } else if (event === 'PASSWORD_RECOVERY') {
          this.showResetPasswordModal();
        }
      });
    } catch (err) {
      console.error('Auth initialization error:', err);
      this.showAuthScreen();
    }
  },

  /**
   * Processes authenticated user, retrieves profile, and determines next screen
   */
  async handleAuthenticatedUser(user) {
    this.currentUser = user;
    try {
      // Fetch or initialize profile
      let profile = await window.ProfileService.getProfile(user.id);
      if (!profile) {
        // Fallback create profile if trigger was delayed
        const name = user.user_metadata?.name || user.email.split('@')[0] || 'Student';
        profile = await window.ProfileService.completeOnboarding(user.id, {
          name,
          daily_goal_minutes: 120,
          weekly_goal_minutes: 720,
          streak_requirement: 'any_session'
        });
      }
      this.currentProfile = profile;

      // Fetch user settings
      this.currentSettings = await window.SettingsService.getSettings(user.id);

      // Apply theme preference
      if (this.currentSettings?.theme) {
        document.documentElement.setAttribute('data-theme', this.currentSettings.theme);
      }

      // Subscribe to multi-tab timer sync
      window.SupabaseManager.subscribeToTimerState(user.id, (newState) => {
        if (window.App && typeof window.App.onRemoteTimerSync === 'function') {
          window.App.onRemoteTimerSync(newState);
        }
      });

      // Check onboarding state
      if (!profile.onboarding_completed) {
        window.OnboardingWizard.show(profile);
      } else {
        window.App.bootApp(user, profile, this.currentSettings);
      }
    } catch (err) {
      console.error('Error loading user profile:', err);
      window.App.showToast('Error loading profile. Check network connection.', 'error');
    }
  },

  /**
   * Handles user sign-up
   */
  async signUp(name, email, password) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not configured.');

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          name: name.trim()
        }
      }
    });

    if (error) throw error;
    return data;
  },

  /**
   * Handles user login
   */
  async signIn(email, password) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not configured.');

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });

    if (error) throw error;
    return data;
  },

  /**
   * Handles user logout
   */
  async signOut() {
    try {
      window.SupabaseManager.cleanupSubscriptions();
      const supabase = window.SupabaseManager.getClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.warn('Sign out warning:', err);
    } finally {
      this.handleSignedOut();
    }
  },

  /**
   * Handles post-signout state cleanup
   */
  handleSignedOut() {
    this.currentUser = null;
    this.currentProfile = null;
    this.currentSettings = null;

    if (window.App && typeof window.App.onUserLoggedOut === 'function') {
      window.App.onUserLoggedOut();
    }

    this.showAuthScreen();
  },

  /**
   * Dispatches Supabase password reset email
   */
  async sendPasswordResetEmail(email) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not configured.');

    const { data, error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + window.location.pathname
    });

    if (error) throw error;
    return data;
  },

  /**
   * Updates user password
   */
  async updatePassword(newPassword) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not configured.');

    const { data, error } = await supabase.auth.updateUser({
      password: newPassword
    });

    if (error) throw error;
    return data;
  },

  /**
   * UI Switching Helpers
   */
  showConfigScreen() {
    document.getElementById('setup-wizard-modal')?.classList.add('open');
    document.getElementById('auth-view')?.classList.remove('active');
    document.getElementById('app-container')?.classList.add('hidden');
  },

  showAuthScreen() {
    document.getElementById('auth-view')?.classList.add('active');
    document.getElementById('onboarding-view')?.classList.remove('active');
    document.getElementById('app-container')?.classList.add('hidden');
  },

  showResetPasswordModal() {
    document.getElementById('update-password-modal')?.classList.add('open');
  }
};
