const supabase = require('../config/supabase');
const { run } = require('../utils/db');

exports.findRole = async (documentId, userId) => {
  const row = await run(
    supabase.from('document_shares').select('role').eq('document_id', documentId).eq('user_id', userId).maybeSingle()
  );
  return row ? row.role : null;
};

exports.listForDocument = (documentId) =>
  run(
    supabase
      .from('document_shares')
      .select('role, created_at, user:users(id, name, email)')
      .eq('document_id', documentId)
      .order('created_at', { ascending: true })
  );

exports.upsert = (documentId, userId, role) =>
  run(
    supabase
      .from('document_shares')
      .upsert({ document_id: documentId, user_id: userId, role }, { onConflict: 'document_id,user_id' })
      .select('role, user:users(id, name, email)')
      .single()
  );

exports.remove = (documentId, userId) =>
  run(supabase.from('document_shares').delete().eq('document_id', documentId).eq('user_id', userId).select('user_id'));
