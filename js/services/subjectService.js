/**
 * STUDY MANIA — SUBJECT SERVICE
 * CRUD operations for academic subjects linked to the authenticated user.
 */

window.SubjectService = {
  async getAll(userId) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('subjects')
      .select('*')
      .eq('user_id', userId)
      .order('name', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async create(userId, { name, color }) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('subjects')
      .insert({
        user_id: userId,
        name: name.trim(),
        color: color || '#3b82f6'
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id, userId, updates) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { data, error } = await supabase
      .from('subjects')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id, userId) {
    const supabase = window.SupabaseManager.getClient();
    if (!supabase) throw new Error('Supabase is not initialized');

    const { error } = await supabase
      .from('subjects')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    return true;
  }
};
