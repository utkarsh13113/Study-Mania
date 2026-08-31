/**
 * STUDY MANIA — STUDY SESSION SERVICE
 * CRUD operations and queries for recorded study sessions and durations.
 */

window.StudySessionService = {
  async getAll(userId, options = {}) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    let query = supabase
      .from('study_sessions')
      .select('*, subjects(id, name, color)')
      .eq('user_id', userId)
      .order('started_at', { ascending: false });

    if (options.startDate) {
      query = query.gte('started_at', options.startDate);
    }
    if (options.endDate) {
      query = query.lte('started_at', options.endDate);
    }
    if (options.subjectId) {
      query = query.eq('subject_id', options.subjectId);
    }
    if (options.limit) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async create(userId, sessionData) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const duration = Math.max(0, parseInt(sessionData.duration_seconds, 10) || 0);

    const { data, error } = await supabase
      .from('study_sessions')
      .insert({
        user_id: userId,
        subject_id: sessionData.subject_id || null,
        topic: sessionData.topic ? sessionData.topic.trim() : null,
        goal: sessionData.goal ? sessionData.goal.trim() : null,
        started_at: sessionData.started_at,
        ended_at: sessionData.ended_at || new Date().toISOString(),
        duration_seconds: duration,
        productivity_rating: sessionData.productivity_rating ? parseInt(sessionData.productivity_rating, 10) : null,
        notes: sessionData.notes ? sessionData.notes.trim() : null,
        timer_mode: sessionData.timer_mode || 'stopwatch'
      })
      .select('*, subjects(id, name, color)')
      .single();

    if (error) throw error;
    return data;
  },

  async update(id, userId, updates) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('study_sessions')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*, subjects(id, name, color)')
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id, userId) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { error } = await supabase
      .from('study_sessions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    return true;
  }
};
