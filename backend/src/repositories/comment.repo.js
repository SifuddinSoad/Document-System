const supabase = require('../config/supabase');
const { run } = require('../utils/db');

const FIELDS = 'id, document_id, tab_id, parent_id, body, quote, resolved, created_at, updated_at, author_id, author:users(id, name, email)';

exports.listForDocument = (documentId) =>
  run(supabase.from('comments').select(FIELDS).eq('document_id', documentId).order('created_at'));

exports.findById = (id) => run(supabase.from('comments').select(FIELDS).eq('id', id).maybeSingle());

exports.create = (row) => run(supabase.from('comments').insert(row).select(FIELDS).single());

exports.update = (id, fields) => run(supabase.from('comments').update(fields).eq('id', id).select(FIELDS).single());

exports.remove = (id) => run(supabase.from('comments').delete().eq('id', id));
