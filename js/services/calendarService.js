/**
 * STUDY MANIA — CALENDAR SERVICE
 * CRUD operations for calendar events, deadlines, exams, and scheduled study sessions.
 */

window.CalendarService = {
  async getAll(userId, startDate = null, endDate = null) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    let query = supabase
      .from('calendar_events')
      .select('*, subjects(id, name, color)')
      .eq('user_id', userId)
      .order('start_time', { ascending: true });

    if (startDate) {
      query = query.gte('start_time', startDate);
    }
    if (endDate) {
      query = query.lte('start_time', endDate);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async create(userId, { subject_id, title, description, event_type, start_time, end_time, all_day }) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('calendar_events')
      .insert({
        user_id: userId,
        subject_id: subject_id || null,
        title: title.trim(),
        description: description ? description.trim() : null,
        event_type: event_type || 'event',
        start_time,
        end_time: end_time || start_time,
        all_day: Boolean(all_day)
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
      .from('calendar_events')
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
      .from('calendar_events')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    return true;
  }
};
