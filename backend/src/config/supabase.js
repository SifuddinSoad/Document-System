const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

// Service-role client: bypasses RLS, so every query must be access-checked in services.
const supabase = createClient(env.supabaseUrl, env.supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

module.exports = supabase;
