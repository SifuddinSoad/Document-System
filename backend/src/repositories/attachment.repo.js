const supabase = require('../config/supabase');
const { run } = require('../utils/db');

const FIELDS = 'id, document_id, original_name, mime_type, size_bytes, storage_path, created_at, uploaded_by, uploader:users(id, name)';

exports.listForDocument = (documentId) =>
  run(supabase.from('attachments').select(FIELDS).eq('document_id', documentId).order('created_at', { ascending: false }));

exports.findById = (id) => run(supabase.from('attachments').select(FIELDS).eq('id', id).maybeSingle());

exports.create = (row) => run(supabase.from('attachments').insert(row).select(FIELDS).single());

exports.remove = (id) => run(supabase.from('attachments').delete().eq('id', id));
