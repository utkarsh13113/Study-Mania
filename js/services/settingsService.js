/**
 * STUDY MANIA — USER SETTINGS SERVICE
 * Manages user preferences, theme, pomodoro defaults, and dashboard layouts.
 */

window.SettingsService = {
  async getSettings(userId) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    if (!data) {
      return {
        user_id: userId,
        theme: 'dark',
        dashboard_layout: 'balanced',
        pomodoro_work_minutes: 25,
        pomodoro_short_break_minutes: 5,
        pomodoro_long_break_minutes: 15,
        pomodoro_cycles: 4,
        notifications_enabled: false
      };
    }

    return data;
  },

  async updateSettings(userId, updates) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('user_settings')
      .upsert({ user_id: userId, ...updates })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};
