-- ─────────────────────────────────────────────────────────────
--  Al-Ashhad International Taleem-ul-Quran Academy
--  Supabase schema (run once in Supabase → SQL Editor)
-- ─────────────────────────────────────────────────────────────

create extension if not exists "pgcrypto";

-- ── Profiles (one per auth user) ─────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role text not null default 'student' check (role in ('student', 'teacher', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Students (a parent can have several) ─────────────────────
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  full_name text not null,
  age_group text,
  course text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists students_owner_idx on public.students (owner_id);

-- ── Website form submissions ─────────────────────────────────
create table if not exists public.trial_requests (
  id uuid primary key default gen_random_uuid(),
  reference text,
  student_name text,
  parent_name text,
  email text,
  phone text,
  country text,
  student_age text,
  course text,
  preferred_time text,
  message text,
  status text not null default 'new' check (status in ('new', 'contacted', 'scheduled', 'converted', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists trial_requests_created_idx on public.trial_requests (created_at desc);

create table if not exists public.plan_requests (
  id uuid primary key default gen_random_uuid(),
  reference text,
  plan_id text,
  plan_name text,
  price text,
  full_name text,
  email text,
  phone text,
  country text,
  message text,
  status text not null default 'new' check (status in ('new', 'contacted', 'paid', 'active', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists plan_requests_created_idx on public.plan_requests (created_at desc);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text,
  email text,
  phone text,
  subject text,
  message text,
  status text not null default 'new' check (status in ('new', 'read', 'replied', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);

-- ── Row Level Security ───────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.trial_requests enable row level security;
alter table public.plan_requests enable row level security;
alter table public.contact_messages enable row level security;

-- Profiles: users can read and update only their own row.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- Students: owners manage their own students.
drop policy if exists "students_select_own" on public.students;
create policy "students_select_own" on public.students
  for select using (auth.uid() = owner_id);

drop policy if exists "students_insert_own" on public.students;
create policy "students_insert_own" on public.students
  for insert with check (auth.uid() = owner_id);

drop policy if exists "students_update_own" on public.students;
create policy "students_update_own" on public.students
  for update using (auth.uid() = owner_id);

drop policy if exists "students_delete_own" on public.students;
create policy "students_delete_own" on public.students
  for delete using (auth.uid() = owner_id);

-- Requests: a signed-in user may read their own submissions by email.
drop policy if exists "trial_requests_select_own" on public.trial_requests;
create policy "trial_requests_select_own" on public.trial_requests
  for select using (auth.jwt() ->> 'email' = email);

drop policy if exists "plan_requests_select_own" on public.plan_requests;
create policy "plan_requests_select_own" on public.plan_requests
  for select using (auth.jwt() ->> 'email' = email);

-- Public anonymous inserts are intentionally not allowed.
-- The website writes through the service-role key on the server only.
