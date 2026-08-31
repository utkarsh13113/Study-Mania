/**
 * STUDY MANIA — SUPABASE CLIENT WRAPPER & REALTIME MANAGER
 * Initializes the official Supabase JS Client via CDN and manages connectivity & channels.
 */

window.SupabaseManager = {
  client: null,
  realtimeChannel: null,

  /**
   * Initializes or re-initializes the Supabase client
   */
  init() {
    const url = window.APP_CONFIG.getSupabaseUrl();
    const key = window.APP_CONFIG.getSupabaseAnonKey();

    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      console.error('Supabase CDN library is not loaded in window.supabase.');
      return null;
    }

    if (!window.APP_CONFIG.isConfigured()) {
      console.warn('Study Mania is not yet configured with valid Supabase credentials.');
      return null;
    }

    try {
      this.client = window.supabase.createClient(url, key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
      return this.client;
    } catch (err) {
      console.error('Error creating Supabase client:', err);
      return null;
    }
  },

  /**
   * Returns active Supabase client instance or initializes if possible
   */
  getClient() {
    if (!this.client) {
      this.init();
    }
    return this.client;
  },

  /**
   * Tests connection to Supabase database
   */
  async testConnection() {
    const client = this.getClient();
    if (!client) {
      return { success: false, message: 'Supabase client is not configured.' };
    }

    try {
      // Fast check: get session or query profiles
      const { data, error } = await client.auth.getSession();
      if (error) {
        return { success: false, message: error.message };
      }
      return { success: true, session: data?.session };
    } catch (err) {
      return { success: false, message: err.message };
    }
  },

  /**
   * Subscribes to real-time changes on timer_state for multi-tab synchronization
   */
  subscribeToTimerState(userId, onUpdateCallback) {
    const client = this.getClient();
    if (!client || !userId) return;

    if (this.realtimeChannel) {
      client.removeChannel(this.realtimeChannel);
    }

    try {
      this.realtimeChannel = client
        .channel(`timer_state_sync_${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'timer_state',
            filter: `user_id=eq.${userId}`
          },
          (payload) => {
            if (typeof onUpdateCallback === 'function') {
              onUpdateCallback(payload.new);
            }
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            console.log('Realtime timer_state channel subscribed.');
          }
        });
    } catch (err) {
      console.warn('Realtime subscription error:', err);
    }
  },

  /**
   * Cleans up all active subscriptions on logout
   */
  cleanupSubscriptions() {
    if (this.client && this.realtimeChannel) {
      this.client.removeChannel(this.realtimeChannel);
      this.realtimeChannel = null;
    }
  }
};
