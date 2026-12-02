const supabase = require('../config/supabase');
const { run } = require('../utils/db');

const PUBLIC_FIELDS = 'id, name, email, created_at';

exports.findByEmail = (email) =>
  run(supabase.from('users').select('*').eq('email', email.toLowerCase()).maybeSingle());

exports.findById = (id) =>
  run(supabase.from('users').select(PUBLIC_FIELDS).eq('id', id).maybeSingle());

exports.create = ({ name, email, passwordHash }) =>
  run(
    supabase
      .from('users')
      .insert({ name, email: email.toLowerCase(), password_hash: passwordHash })
      .select(PUBLIC_FIELDS)
      .single()
  );
