const supabase = require('../config/supabase');
const { run } = require('../utils/db');

const OWNER = 'owner:users!documents_owner_id_fkey(id, name, email)';
const LIST_FIELDS = `id, title, owner_id, created_at, updated_at, ${OWNER}`;
const DETAIL_FIELDS = `id, title, content, owner_id, link_access, link_token, restrict_copy, created_at, updated_at, ${OWNER}`;

exports.findById = (id) => run(supabase.from('documents').select(DETAIL_FIELDS).eq('id', id).maybeSingle());

// Document plus the given user's share row (if any) in a single round trip.
exports.findWithShare = async (id, userId) => {
  const doc = await run(
    supabase
      .from('documents')
      .select(`${DETAIL_FIELDS}, shares:document_shares(role)`)
      .eq('id', id)
      .eq('shares.user_id', userId)
      .maybeSingle()
  );
  if (!doc) return null;
  const { shares, ...rest } = doc;
  return { document: rest, shareRole: shares?.[0]?.role || null };
};

exports.listOwned = (userId, q) => {
  let query = supabase.from('documents').select(LIST_FIELDS).eq('owner_id', userId);
  if (q) query = query.ilike('title', `%${q}%`);
  return run(query.order('updated_at', { ascending: false }));
};

// Documents shared with the user, with their role, in one query.
exports.listShared = async (userId, q) => {
  let query = supabase
    .from('document_shares')
    .select(`role, document:documents!inner(${LIST_FIELDS})`)
    .eq('user_id', userId);
  if (q) query = query.ilike('document.title', `%${q}%`);
  const rows = await run(query);
  return rows.map((r) => ({ ...r.document, role: r.role }));
};

exports.create = ({ ownerId, title, content }) =>
  run(
    supabase
      .from('documents')
      .insert({ owner_id: ownerId, ...(title && { title }), ...(content && { content }) })
      .select(DETAIL_FIELDS)
      .single()
  );

exports.update = (id, fields) =>
  run(supabase.from('documents').update(fields).eq('id', id).select(DETAIL_FIELDS).single());

exports.remove = (id) => run(supabase.from('documents').delete().eq('id', id));

// Yjs state (base64) for the realtime server.
exports.findState = (id) => run(supabase.from('documents').select('id, ydoc').eq('id', id).maybeSingle());
exports.saveState = (id, ydoc) => run(supabase.from('documents').update({ ydoc }).eq('id', id));
