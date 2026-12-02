const supabase = require('../config/supabase');
const { run } = require('../utils/db');

const LIST = 'id, document_id, name, created_at, author:users(id, name)';

exports.listForDocument = (documentId) =>
  run(supabase.from('document_versions').select(LIST).eq('document_id', documentId).order('created_at', { ascending: false }).limit(200));

exports.latest = (documentId) =>
  run(supabase.from('document_versions').select('id, created_at').eq('document_id', documentId).order('created_at', { ascending: false }).limit(1).maybeSingle());

exports.findById = (id) => run(supabase.from('document_versions').select(`${LIST}, ydoc, snapshot`).eq('id', id).maybeSingle());

exports.create = (row) => run(supabase.from('document_versions').insert(row).select(LIST).single());

exports.rename = (id, name) => run(supabase.from('document_versions').update({ name }).eq('id', id).select(LIST).single());
