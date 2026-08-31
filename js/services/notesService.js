/**
 * STUDY MANIA — NOTES SERVICE
 * CRUD operations and search for general and session-linked notes.
 */

window.NotesService = {
  async getAll(userId, options = {}) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    let query = supabase
      .from('notes')
      .select('*, subjects(id, name, color), study_sessions(id, topic, duration_seconds)')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (options.subjectId) {
      query = query.eq('subject_id', options.subjectId);
    }
    if (options.studySessionId) {
      query = query.eq('study_session_id', options.studySessionId);
    }
    if (options.search) {
      const term = `%${options.search.trim()}%`;
      query = query.or(`title.ilike.${term},content.ilike.${term}`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async create(userId, { subject_id, study_session_id, title, content }) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('notes')
      .insert({
        user_id: userId,
        subject_id: subject_id || null,
        study_session_id: study_session_id || null,
        title: title.trim(),
        content: content.trim()
      })
      .select('*, subjects(id, name, color), study_sessions(id, topic, duration_seconds)')
      .single();

    if (error) throw error;
    return data;
  },

  async update(id, userId, updates) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('notes')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*, subjects(id, name, color), study_sessions(id, topic, duration_seconds)')
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id, userId) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    return true;
  }
};
