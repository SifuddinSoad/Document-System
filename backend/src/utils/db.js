const mapSupabaseError = require('./mapSupabaseError');

// Await a Supabase query; throw a mapped AppError on failure, return data otherwise.
exports.run = async (query, notFoundMessage) => {
  const { data, error } = await query;
  if (error) throw mapSupabaseError(error, notFoundMessage);
  return data;
};
