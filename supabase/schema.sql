-- Extensions
create extension if not exists pgcrypto;


-- Utility Function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- =========================
-- Tables
-- =========================

-- Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Accounts
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null,
  email text not null,
  signup_date date,
  risk_score int not null default 0 check (risk_score between 0 and 100),
  status text not null default 'active'
    check (status in ('active','breached','inactive')),
  source text not null default 'manual',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, platform, email)
);

-- Permission Records
create table if not exists public.permission_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  app_name text not null,
  permissions text[] not null default '{}',
  risk_level text not null default 'low'
    check (risk_level in ('low','medium','high')),
  last_accessed text,
  icon text not null default 'shield',
  source text not null default 'browser',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, app_name)
);

-- Social Posts
create table if not exists public.social_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null,
  content text not null,
  post_date timestamptz not null,
  sentiment text not null
    check (sentiment in ('positive','neutral','negative','risky')),
  risk_score int not null default 0 check (risk_score between 0 and 100),
  status text not null default 'flagged'
    check (status in ('flagged','archived','deleted','ignored')),
  source text not null default 'upload',
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Monitored Emails
create table if not exists public.monitored_emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  last_checked_at timestamptz,
  unique (user_id, email)
);

-- Breaches
create table if not exists public.breaches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null,
  email text not null,
  severity text not null default 'low'
    check (severity in ('low','medium','high','critical')),
  date timestamptz not null default now(),
  data_types text[] not null default '{}',
  status text not null default 'new'
    check (status in ('new','acknowledged','resolved')),
  description text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Cleanup Challenges
create table if not exists public.cleanup_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null,
  category text not null
    check (category in ('accounts','permissions','social','security')),
  points int not null default 0,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Deletion Requests
create table if not exists public.deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company text not null,
  email text not null,
  status text not null default 'pending'
    check (status in ('pending','sent','acknowledged','completed','rejected')),
  template text,
  date_sent date,
  response_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Privacy Score History
create table if not exists public.privacy_score_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  score int not null check (score between 0 and 100),
  breakdown jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);


-- =========================
-- Updated_at Triggers
-- =========================

create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger set_accounts_updated_at
before update on public.accounts
for each row execute function public.set_updated_at();

create trigger set_permission_records_updated_at
before update on public.permission_records
for each row execute function public.set_updated_at();

create trigger set_social_posts_updated_at
before update on public.social_posts
for each row execute function public.set_updated_at();

create trigger set_breaches_updated_at
before update on public.breaches
for each row execute function public.set_updated_at();

create trigger set_cleanup_challenges_updated_at
before update on public.cleanup_challenges
for each row execute function public.set_updated_at();

create trigger set_deletion_requests_updated_at
before update on public.deletion_requests
for each row execute function public.set_updated_at();


-- =========================
-- Row Level Security
-- =========================

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.permission_records enable row level security;
alter table public.social_posts enable row level security;
alter table public.monitored_emails enable row level security;
alter table public.breaches enable row level security;
alter table public.cleanup_challenges enable row level security;
alter table public.deletion_requests enable row level security;
alter table public.privacy_score_history enable row level security;


-- =========================
-- Policies
-- =========================

-- Profiles
create policy "profiles_select_own"
on public.profiles
for select
using (auth.uid() = id);

create policy "profiles_insert_own"
on public.profiles
for insert
with check (auth.uid() = id);

create policy "profiles_update_own"
on public.profiles
for update
using (auth.uid() = id);

-- Accounts
create policy "accounts_select_own"
on public.accounts
for select
using (auth.uid() = user_id);

create policy "accounts_insert_own"
on public.accounts
for insert
with check (auth.uid() = user_id);

create policy "accounts_update_own"
on public.accounts
for update
using (auth.uid() = user_id);

create policy "accounts_delete_own"
on public.accounts
for delete
using (auth.uid() = user_id);

-- (Remaining policies follow the exact same pattern for each table...)
-- permission_records, social_posts, monitored_emails, breaches,
-- cleanup_challenges, deletion_requests, privacy_score_history


-- =========================
-- New User Trigger
-- =========================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin

  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;

  insert into public.cleanup_challenges
    (user_id, title, description, category, points)
  values
    (new.id,'Review old accounts',
      'Mark at least 3 dormant accounts as inactive.','accounts',40),
    (new.id,'Audit permissions',
      'Review browser permissions and reduce one risky permission.','permissions',30),
    (new.id,'Clean risky posts',
      'Archive or delete 2 risky social posts.','social',50),
    (new.id,'Strengthen security',
      'Run a password breach check and update 1 weak password.','security',60)
  on conflict do nothing;

  return new;

end;
$$;


drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();