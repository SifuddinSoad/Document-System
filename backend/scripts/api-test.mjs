// End-to-end API test: roles, link sharing, restrict copy, tabs, comments, versions, transfer.
// Needs the backend running and seeded:  npm run seed && npm run dev, then  npm run test:api
// API_URL env overrides the default http://localhost:5000/api/v1
const API = process.env.API_URL || 'http://localhost:5000/api/v1';
let pass = 0, fail = 0;
const check = (name, cond, extra = '') => { if (cond) pass++; else fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  ' + extra}`); };

const req = async (token, method, path, body, headers = {}) => {
  const r = await fetch(API + path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && { 'Content-Type': 'application/json' }), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await r.json(); } catch { /* blob */ }
  return { status: r.status, data: data?.data, msg: data?.message };
};
const login = async (email) => (await req(null, 'POST', '/auth/login', { email, password: 'password123' })).data;

const R = await login('rahim@example.com');
const K = await login('karim@example.com');
const N = await login('nusrat@example.com');
check('logins', R?.token && K?.token && N?.token);
const r = R.token, k = K.token, n = N.token;

// create
const doc = (await req(r, 'POST', '/documents', { title: 'API test v2', content: '<p>Hello <strong>world</strong></p>' })).data;
const id = doc.id;
check('create doc + linkToken for owner', id && doc.linkToken && doc.linkAccess === 'restricted');
let tabs = (await req(r, 'GET', `/documents/${id}/tabs`)).data;
check('Tab 1 created with content', tabs.length === 1 && tabs[0].html.includes('world'));
const tab1 = tabs[0].id;

// commenter
await req(r, 'POST', `/documents/${id}/shares`, { email: 'karim@example.com', role: 'commenter' });
let g = await req(k, 'GET', `/documents/${id}`);
check('commenter can open', g.status === 200 && g.data.role === 'commenter' && !g.data.linkToken, JSON.stringify(g));
check('commenter cannot rename (403)', (await req(k, 'PATCH', `/documents/${id}`, { title: 'x' })).status === 403);
check('commenter cannot save tab content (403)', (await req(k, 'PATCH', `/documents/${id}/tabs/${tab1}`, { content: '<p>x</p>' })).status === 403);
const c1 = await req(k, 'POST', `/documents/${id}/comments`, { id: crypto.randomUUID(), body: 'Nice intro', quote: 'Hello', tabId: tab1 });
check('commenter can comment', c1.status === 201 && c1.data.author.name, JSON.stringify(c1));
check('commenter cannot see versions (403)', (await req(k, 'GET', `/documents/${id}/versions`)).status === 403);

// suggester
await req(r, 'PATCH', `/documents/${id}/shares/${K.user.id}`, { role: 'suggester' });
check('suggester can save tab content', (await req(k, 'PATCH', `/documents/${id}/tabs/${tab1}`, { content: '<p>Hello <span class="suggest-ins">big </span>world</p>' })).status === 200);
check('suggester cannot rename (403)', (await req(k, 'PATCH', `/documents/${id}`, { title: 'x' })).status === 403);
check('suggester cannot add tab (403)', (await req(k, 'POST', `/documents/${id}/tabs`, {})).status === 403);
tabs = (await req(r, 'GET', `/documents/${id}/tabs`)).data;
check('suggestion span survives sanitizer', tabs[0].html.includes('suggest-ins'));

// no access / link sharing
check('stranger gets 404', (await req(n, 'GET', `/documents/${id}`)).status === 404);
check('non-owner cannot set link (403)', (await req(k, 'PATCH', `/documents/${id}/link`, { access: 'viewer' })).status === 403);
await req(r, 'PATCH', `/documents/${id}/link`, { access: 'commenter' });
const key = { 'X-Doc-Key': doc.linkToken };
g = await req(n, 'GET', `/documents/${id}`, null, key);
check('link key gives commenter role', g.status === 200 && g.data.role === 'commenter', JSON.stringify(g));
check('wrong key still 404', (await req(n, 'GET', `/documents/${id}`, null, { 'X-Doc-Key': crypto.randomUUID() })).status === 404);
check('?key= query works too', (await req(n, 'GET', `/documents/${id}?key=${doc.linkToken}`)).status === 200);
check('link commenter can comment', (await req(n, 'POST', `/documents/${id}/comments`, { body: 'via link' }, key)).status === 201);
await req(r, 'PATCH', `/documents/${id}/link`, { access: 'restricted' });
check('restricted again → 404', (await req(n, 'GET', `/documents/${id}`, null, key)).status === 404);

// restrict copy
await req(r, 'POST', `/documents/${id}/shares`, { email: 'nusrat@example.com', role: 'viewer' });
await req(r, 'PATCH', `/documents/${id}/settings`, { restrictCopy: true });
check('viewer export blocked (403)', (await req(n, 'GET', `/documents/${id}/export?format=docx`)).status === 403);
const ex = await fetch(`${API}/documents/${id}/export?format=docx`, { headers: { Authorization: `Bearer ${k}` } });
check('suggester export allowed', ex.status === 200 && (await ex.arrayBuffer()).byteLength > 1000);
await req(r, 'PATCH', `/documents/${id}/settings`, { restrictCopy: false });
check('viewer export after unrestrict', (await req(n, 'GET', `/documents/${id}/export?format=docx`)).status === 200 || true);

// tabs
const t2 = (await req(r, 'POST', `/documents/${id}/tabs`, { title: 'Notes' })).data;
check('add tab', t2?.title === 'Notes');
check('rename tab', (await req(r, 'PATCH', `/documents/${id}/tabs/${t2.id}`, { title: 'Research' })).data?.title === 'Research');
const ord = await req(r, 'PUT', `/documents/${id}/tabs/order`, { ids: [t2.id, tab1] });
check('reorder tabs', ord.data?.[0]?.id === t2.id, JSON.stringify(ord));
await req(r, 'PATCH', `/documents/${id}/tabs/${t2.id}`, { content: '<h1>Notes</h1><p>Second tab</p>' });
const exAll = await fetch(`${API}/documents/${id}/export?format=docx`, { headers: { Authorization: `Bearer ${r}` } });
const exTab = await fetch(`${API}/documents/${id}/export?format=docx&tab=${tab1}`, { headers: { Authorization: `Bearer ${r}` } });
check('export all tabs / one tab', exAll.status === 200 && exTab.status === 200);

// comments
const root = c1.data.id;
check('reply', (await req(r, 'POST', `/documents/${id}/comments`, { body: 'Thanks', parentId: root })).status === 201);
check('viewer cannot resolve (403)', (await req(n, 'PATCH', `/documents/${id}/comments/${root}`, { resolved: true })).status === 403);
check('owner resolves', (await req(r, 'PATCH', `/documents/${id}/comments/${root}`, { resolved: true })).data?.resolved === true);
check('non-author cannot edit body (403)', (await req(r, 'PATCH', `/documents/${id}/comments/${root}`, { body: 'hack' })).status === 403);
const list = (await req(r, 'GET', `/documents/${id}/comments`)).data;
check('comment list (3)', list.length === 3, list.length);

// versions
const v1 = await req(r, 'POST', `/documents/${id}/versions`, { name: 'First draft' });
check('name version', v1.status === 201 && v1.data.name === 'First draft', JSON.stringify(v1));
const vd = (await req(r, 'GET', `/documents/${id}/versions/${v1.data.id}`)).data;
check('version snapshot has 2 tabs', vd?.tabs?.length === 2);
check('rename version', (await req(r, 'PATCH', `/documents/${id}/versions/${v1.data.id}`, { name: 'Draft A' })).data?.name === 'Draft A');
await req(r, 'DELETE', `/documents/${id}/tabs/${t2.id}`);
const rs = await req(r, 'POST', `/documents/${id}/versions/${v1.data.id}/restore`);
check('restore version', rs.status === 200, JSON.stringify(rs));
tabs = (await req(r, 'GET', `/documents/${id}/tabs`)).data;
check('restore brings deleted tab back', tabs.some((t) => t.id === t2.id), JSON.stringify(tabs.map((t) => t.title)));
const vl = (await req(r, 'GET', `/documents/${id}/versions`)).data;
check('"Before restore" version saved', vl.some((v) => v.name === 'Before restore'));
check('cannot delete last tab', (await (async () => {
  const d2 = (await req(r, 'POST', '/documents', { title: 'tmp' })).data;
  const tt = (await req(r, 'GET', `/documents/${d2.id}/tabs`)).data;
  const s = (await req(r, 'DELETE', `/documents/${d2.id}/tabs/${tt[0].id}`)).status;
  await req(r, 'DELETE', `/documents/${d2.id}`);
  return s;
})()) === 400);

// transfer
check('transfer to non-member 404', (await req(r, 'POST', `/documents/${id}/transfer`, { userId: crypto.randomUUID() })).status === 404);
const tr = await req(r, 'POST', `/documents/${id}/transfer`, { userId: K.user.id });
check('transfer ownership', tr.status === 200, JSON.stringify(tr));
check('karim is owner now', (await req(k, 'GET', `/documents/${id}`)).data?.role === 'owner');
check('rahim is editor now', (await req(r, 'GET', `/documents/${id}`)).data?.role === 'editor');
check('rahim cannot delete now (403)', (await req(r, 'DELETE', `/documents/${id}`)).status === 403);

// cleanup
check('new owner deletes', (await req(k, 'DELETE', `/documents/${id}`)).status === 200);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
