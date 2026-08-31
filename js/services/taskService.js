/**
 * STUDY MANIA — TASK SERVICE
 * CRUD operations and filtering for tasks and to-dos.
 */

window.TaskService = {
  async getAll(userId) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('tasks')
      .select('*, subjects(id, name, color)')
      .eq('user_id', userId)
      .order('completed', { ascending: true })
      .order('priority', { ascending: true })
      .order('due_date', { ascending: true, nullsFirst: false });

    if (error) throw error;
    return data || [];
  },

  async create(userId, { subject_id, title, priority, notes, due_date }) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('tasks')
      .insert({
        user_id: userId,
        subject_id: subject_id || null,
        title: title.trim(),
        priority: priority ? parseInt(priority, 10) : 3,
        notes: notes ? notes.trim() : null,
        due_date: due_date || null,
        completed: false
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
      .from('tasks')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*, subjects(id, name, color)')
      .single();

    if (error) throw error;
    return data;
  },

  async toggleComplete(id, userId, completed) {
    const updates = {
      completed,
      completed_at: completed ? new Date().toISOString() : null
    };
    return this.update(id, userId, updates);
  },

  async delete(id, userId) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    return true;
  }
};
