const supabase = require('../config/supabase');
const { run } = require('../utils/db');

const FIELDS = 'id, document_id, title, position, content_html, updated_at';

exports.listForDocument = (documentId) =>
  run(supabase.from('document_tabs').select(FIELDS).eq('document_id', documentId).order('position').order('created_at'));

exports.findById = (id) => run(supabase.from('document_tabs').select(FIELDS).eq('id', id).maybeSingle());

exports.create = (row) => run(supabase.from('document_tabs').insert(row).select(FIELDS).single());

exports.upsertMany = (rows) => run(supabase.from('document_tabs').upsert(rows).select(FIELDS));

exports.update = (id, fields) => run(supabase.from('document_tabs').update(fields).eq('id', id).select(FIELDS).single());

exports.remove = (id) => run(supabase.from('document_tabs').delete().eq('id', id));
