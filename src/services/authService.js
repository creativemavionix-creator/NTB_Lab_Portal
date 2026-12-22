
import { supabase, isSupabaseConfigured } from './supabaseClient';

/**
 * NTB Lab Portal Authentication Service
 * Supabase is the source of truth for employee authentication and profiles.
 */

export const authService = {
  async signUp(email, password, fullName = '', role = 'Technical Manager', section = 'Mechanical') {
    if (!isSupabaseConfigured) {
      return { user: null, profile: null, error: 'Supabase is not configured.' };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, role, section }
        }
      });

      if (error) throw error;

      return { user: data.user, session: data.session, error: null };
    } catch (error) {
      console.error('[AuthService] Sign-up error:', error);
      return { user: null, session: null, error: error.message };
    }
  },

  async signIn(email, password) {
    if (!isSupabaseConfigured) {
      return { user: null, session: null, error: 'Supabase is not configured.' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      });

      if (error) throw error;

      return { user: data.user, session: data.session, error: null };
    } catch (error) {
      console.error('[AuthService] Sign-in error:', error);
      return { user: null, session: null, error: error.message };
    }
  },

  /**
   * Resolve an Employee ID to its official email.
   * The profiles table must allow the necessary lookup under RLS.
   */
  async getEmailByEmployeeId(personnelCode) {
    if (!isSupabaseConfigured) {
      return { email: null, error: 'Supabase is not configured.' };
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('email')
        .eq('personnel_code', personnelCode.trim().toUpperCase())
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;

      return { email: data?.email || null, error: null };
    } catch (error) {
      console.error('[AuthService] Employee lookup error:', error);
      return { email: null, error: error.message };
    }
  },

  /**
   * Fetch the authenticated employee's profile.
   */
  async getProfile(userId) {
    if (!isSupabaseConfigured || !userId) {
      return { profile: null, error: 'Invalid Supabase configuration or user ID.' };
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, personnel_code, role, section_name, is_active')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;

      return { profile: data || null, error: null };
    } catch (error) {
      console.error('[AuthService] Profile retrieval error:', error);
      return { profile: null, error: error.message };
    }
  },

  async signOut() {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase is not configured.' };
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('[AuthService] Sign-out error:', error);
      return { error: error.message };
    }
  },

  async getSession() {
    if (!isSupabaseConfigured) {
      return { session: null, user: null };
    }

    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;

      const session = data.session;
      return { session, user: session?.user || null };
    } catch (error) {
      console.error('[AuthService] Session error:', error);
      return { session: null, user: null };
    }
  },

  async signInWithOAuth(provider = 'google') {
    if (!isSupabaseConfigured) {
      return { data: null, error: 'Supabase is not configured.' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin }
      });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error: error.message };
    }
  },

  async resetPassword(email) {
    if (!isSupabaseConfigured) {
      return { data: null, error: 'Supabase is not configured.' };
    }

    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: `${window.location.origin}/reset-password` }
      );

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error: error.message };
    }
  },

  onAuthStateChange(callback) {
    if (!isSupabaseConfigured) {
      return { unsubscribe: () => {} };
    }

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(callback);

    return subscription;
  }
};
