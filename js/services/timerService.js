/**
 * STUDY MANIA — TIMER SERVICE & TIMESTAMP ENGINE
 * Precision drift-free study timer persistence backed by Supabase timestamps.
 * Multi-tab safe with discrete state updates.
 */

window.TimerService = {
  /**
   * Retrieves the current persisted timer state for the authenticated user
   */
  async getState(userId) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('timer_state')
      .select('*, subjects(id, name, color)')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    if (!data) {
      // Default fallback state
      return {
        user_id: userId,
        mode: 'stopwatch',
        status: 'idle',
        subject_id: null,
        topic: '',
        goal: '',
        started_at: null,
        paused_at: null,
        accumulated_seconds: 0,
        target_seconds: 0,
        pomodoro_settings: {
          work: 25,
          shortBreak: 5,
          longBreak: 15,
          cycles: 4,
          currentCycle: 1,
          phase: 'work'
        }
      };
    }

    return data;
  },

  /**
   * Precision Calculation: Computes elapsed time in seconds strictly from timestamps
   */
  calculateElapsed(state) {
    if (!state || state.status === 'idle') {
      return 0;
    }

    const accumulated = parseInt(state.accumulated_seconds, 10) || 0;

    if (state.status === 'paused') {
      return accumulated;
    }

    if (state.status === 'running' && state.started_at) {
      const startTime = new Date(state.started_at).getTime();
      const now = Date.now();
      const currentSpanSeconds = Math.max(0, Math.floor((now - startTime) / 1000));
      return accumulated + currentSpanSeconds;
    }

    return accumulated;
  },

  /**
   * Starts a new study timer session
   */
  async startTimer(userId, { mode, subject_id, topic, goal, target_seconds, pomodoro_settings }) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const nowIso = new Date().toISOString();
    const payload = {
      user_id: userId,
      mode: mode || 'stopwatch',
      status: 'running',
      subject_id: subject_id || null,
      topic: topic ? topic.trim() : null,
      goal: goal ? goal.trim() : null,
      started_at: nowIso,
      paused_at: null,
      accumulated_seconds: 0,
      target_seconds: target_seconds || 0,
      pomodoro_settings: pomodoro_settings || {
        work: 25,
        shortBreak: 5,
        longBreak: 15,
        cycles: 4,
        currentCycle: 1,
        phase: 'work'
      }
    };

    const { data, error } = await supabase
      .from('timer_state')
      .upsert(payload)
      .select('*, subjects(id, name, color)')
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Pauses an active timer, freezing elapsed time into accumulated_seconds
   */
  async pauseTimer(userId, currentState) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const elapsed = this.calculateElapsed(currentState);
    const nowIso = new Date().toISOString();

    const payload = {
      status: 'paused',
      paused_at: nowIso,
      started_at: null,
      accumulated_seconds: elapsed
    };

    const { data, error } = await supabase
      .from('timer_state')
      .update(payload)
      .eq('user_id', userId)
      .select('*, subjects(id, name, color)')
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Resumes a paused timer
   */
  async resumeTimer(userId) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const nowIso = new Date().toISOString();
    const payload = {
      status: 'running',
      started_at: nowIso,
      paused_at: null
    };

    const { data, error } = await supabase
      .from('timer_state')
      .update(payload)
      .eq('user_id', userId)
      .select('*, subjects(id, name, color)')
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Resets / Stops timer state back to idle
   */
  async resetTimer(userId) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const payload = {
      status: 'idle',
      started_at: null,
      paused_at: null,
      accumulated_seconds: 0,
      target_seconds: 0
    };

    const { data, error } = await supabase
      .from('timer_state')
      .update(payload)
      .eq('user_id', userId)
      .select('*, subjects(id, name, color)')
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Updates Pomodoro phase & cycle settings
   */
  async updatePomodoro(userId, pomodoro_settings) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('timer_state')
      .update({ pomodoro_settings })
      .eq('user_id', userId)
      .select('*, subjects(id, name, color)')
      .single();

    if (error) throw error;
    return data;
  }
};
