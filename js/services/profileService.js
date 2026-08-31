/**
 * STUDY MANIA — PROFILE SERVICE
 * Data access abstraction for user profiles and study goals.
 */

window.ProfileService = {
  async getProfile(userId) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      // PGRST116 is "no rows found"
      throw error;
    }
    return data;
  },

  async updateProfile(userId, updates) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async completeOnboarding(userId, payload) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const updates = {
      ...payload,
      onboarding_completed: true
    };

    const { data, error } = await supabase
      .from('profiles')
      .upsert({ id: userId, ...updates })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};
