-- Doc System v2: realtime (Yjs state), document tabs, comments, versions, richer roles.
-- Run once in the Supabase SQL Editor AFTER schema.sql. Safe to re-run.

-- Documents: Yjs state (base64), link sharing, copy/download restriction.
alter table documents add column if not exists ydoc text;
alter table documents add column if not exists link_access text not null default 'restricted';
alter table documents add column if not exists link_token uuid not null default gen_random_uuid();
alter table documents add column if not exists restrict_copy boolean not null default false;
alter table documents drop constraint if exists documents_link_access_check;
alter table documents add constraint documents_link_access_check
  check (link_access in ('restricted', 'viewer', 'commenter', 'editor'));

-- Roles: editor > suggester > commenter > viewer (owner = documents.owner_id).
alter table document_shares drop constraint if exists document_shares_role_check;
alter table document_shares add constraint document_shares_role_check
  check (role in ('editor', 'suggester', 'commenter', 'viewer'));

-- Tabs inside a document. content_html = last rendered HTML (for export/preview).
create table if not exists document_tabs (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  title text not null default 'Untitled tab',
  position integer not null default 0,
  content_html text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_tabs_document on document_tabs(document_id, position);
drop trigger if exists trg_tabs_updated on document_tabs;
create trigger trg_tabs_updated before update on document_tabs for each row execute function set_updated_at();

-- Existing documents: their content becomes Tab 1.
insert into document_tabs (document_id, title, position, content_html)
select d.id, 'Tab 1', 0, d.content from documents d
where not exists (select 1 from document_tabs t where t.document_id = d.id);

create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  tab_id uuid references document_tabs(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  parent_id uuid references comments(id) on delete cascade,
  body text not null,
  quote text,
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_comments_document on comments(document_id, created_at);
drop trigger if exists trg_comments_updated on comments;
create trigger trg_comments_updated before update on comments for each row execute function set_updated_at();

create table if not exists document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  name text,
  ydoc text not null,
  snapshot jsonb not null default '[]'::jsonb, -- [{ id, title, html }] per tab
  created_at timestamptz not null default now()
);
create index if not exists idx_versions_document on document_versions(document_id, created_at desc);

alter table document_tabs enable row level security;
alter table comments enable row level security;
alter table document_versions enable row level security;

grant all on all tables in schema public to service_role;
