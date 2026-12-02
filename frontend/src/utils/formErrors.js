// Turn an API error's field list into { field: message }.
export const fieldErrors = (err) =>
  Object.fromEntries((err?.errors || []).map((e) => [e.field, e.message.charAt(0).toUpperCase() + e.message.slice(1)]));

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
