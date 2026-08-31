/**
 * STUDY MANIA — CONFIGURATION MODULE
 * 
 * Instructions:
 * 1. Create a free project at https://supabase.com
 * 2. In your Supabase Dashboard, go to Project Settings -> API
 * 3. Copy the "Project URL" and "anon / public" key below.
 * 
 * Note: The anon key is safe for public GitHub Pages because Row Level Security (RLS)
 * strictly enforces that users can only access their own data.
 * NEVER put your service_role key here!
 */

window.APP_CONFIG = {
  // Replace these with your actual Supabase credentials, or use the In-App Setup Wizard:
  SUPABASE_URL: "https://iqrphgtftsjvhvcqbuhr.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_b8XSlxyEu8eIzJgaYROVCg_IfKRct8I",

  // Helpers to check and retrieve active credentials (supports in-app runtime configuration)
  getSupabaseUrl() {
    const customUrl = localStorage.getItem("sm_custom_supabase_url");
    if (customUrl && customUrl.startsWith("http")) return customUrl.trim();
    return this.SUPABASE_URL;
  },

  getSupabaseAnonKey() {
    const customKey = localStorage.getItem("sm_custom_supabase_anon_key");
    if (customKey && customKey.length > 20) return customKey.trim();
    return this.SUPABASE_ANON_KEY;
  },

  isConfigured() {
    const url = this.getSupabaseUrl();
    const key = this.getSupabaseAnonKey();
    return (
      url && 
      !url.includes("xyzcompany") && 
      url.startsWith("https://") &&
      key && 
      !key.includes("...") && 
      key.length > 20
    );
  },

  saveCustomConfig(url, key) {
    if (!url || !key) throw new Error("Both Supabase URL and Anon Key are required.");
    if (!url.startsWith("https://")) throw new Error("Supabase URL must start with https://");
    if (key.length < 20) throw new Error("Invalid Supabase Anon Key format.");
    localStorage.setItem("sm_custom_supabase_url", url.trim());
    localStorage.setItem("sm_custom_supabase_anon_key", key.trim());
  },

  clearCustomConfig() {
    localStorage.removeItem("sm_custom_supabase_url");
    localStorage.removeItem("sm_custom_supabase_anon_key");
  }
};
