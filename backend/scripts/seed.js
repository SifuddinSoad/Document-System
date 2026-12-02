/* Seed demo users, documents and one share. Safe to re-run. Usage: npm run seed */
const bcrypt = require('bcryptjs');
const supabase = require('../src/config/supabase');

const PASSWORD = 'password123';
const USERS = [
  { name: 'Rahim Uddin', email: 'rahim@example.com' },
  { name: 'Karim Hasan', email: 'karim@example.com' },
  { name: 'Nusrat Jahan', email: 'nusrat@example.com' },
];

const must = ({ data, error }) => {
  if (error) throw error;
  return data;
};

(async () => {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const users = must(
    await supabase
      .from('users')
      .upsert(USERS.map((u) => ({ ...u, password_hash: passwordHash })), { onConflict: 'email' })
      .select('id, email')
  );
  const id = Object.fromEntries(users.map((u) => [u.email, u.id]));

  const existing = must(await supabase.from('documents').select('id').eq('owner_id', id['rahim@example.com']));
  if (!existing.length) {
    const [proposal] = must(
      await supabase
        .from('documents')
        .insert([
          {
            owner_id: id['rahim@example.com'],
            title: 'Project proposal — Q1',
            content:
              '<h1>Project proposal — Q1</h1><p>This document outlines the plan for a <strong>lightweight collaborative editor</strong>.</p><h2>Goals</h2><ul><li><p>Create, rename and reopen documents</p></li><li><p>Rich-text formatting</p></li><li><p>Share with other users</p></li></ul>',
          },
          { owner_id: id['rahim@example.com'], title: 'Meeting notes — Dec 1', content: '<p>Notes go here.</p>' },
          {
            owner_id: id['karim@example.com'],
            title: 'Marketing plan 2027',
            content: '<h1>Marketing plan 2027</h1><ol><li><p>Research</p></li><li><p>Launch</p></li></ol>',
          },
        ])
        .select('id, title')
    );
    const marketing = must(await supabase.from('documents').select('id').eq('owner_id', id['karim@example.com']).limit(1))[0];
    must(
      await supabase.from('document_shares').upsert([
        { document_id: proposal.id, user_id: id['karim@example.com'], role: 'editor' },
        { document_id: marketing.id, user_id: id['rahim@example.com'], role: 'viewer' },
      ])
    );
  }

  console.log(`Seeded ${users.length} users (password: ${PASSWORD}):`);
  USERS.forEach((u) => console.log(`  - ${u.email}`));
  process.exit(0);
})().catch((err) => {
  console.error('Seed failed:', err.message || err);
  process.exit(1);
});
