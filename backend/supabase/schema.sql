-- Doc System schema. Run once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Untitled document',
  content text not null default '',
  owner_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists document_shares (
  document_id uuid not null references documents(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null check (role in ('editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (document_id, user_id)
);

create table if not exists attachments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  uploaded_by uuid references users(id) on delete set null,
  original_name text not null,
  mime_type text not null,
  size_bytes integer not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_documents_owner on documents(owner_id);
create index if not exists idx_shares_user on document_shares(user_id);
create index if not exists idx_attachments_document on attachments(document_id);

create or replace function set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

drop trigger if exists trg_users_updated on users;
create trigger trg_users_updated before update on users for each row execute function set_updated_at();
drop trigger if exists trg_documents_updated on documents;
create trigger trg_documents_updated before update on documents for each row execute function set_updated_at();

-- Lock tables from the public anon/authenticated API; only the backend (service role) uses them.
alter table users enable row level security;
alter table documents enable row level security;
alter table document_shares enable row level security;
alter table attachments enable row level security;

-- Private storage bucket for attachments.
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', false)
on conflict (id) do nothing;

-- Backend uses the service_role (secret key). Make sure it can use the tables.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
