-- Enable UUID extension
create extension if not exists "pgcrypto";

-- Departments: URLs submitted by users
create table public.departments (
  id           uuid primary key default gen_random_uuid(),
  url          text not null,
  name         text,
  submitted_by uuid references auth.users(id) on delete set null,
  created_at   timestamptz default now()
);

alter table public.departments enable row level security;

-- Anyone authenticated can read departments
create policy "Authenticated users can read departments"
  on public.departments for select
  to authenticated
  using (true);

-- Authenticated users can insert their own departments
create policy "Authenticated users can insert departments"
  on public.departments for insert
  to authenticated
  with check (auth.uid() = submitted_by);

-- Swipes: left or right per user per department
create table public.swipes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete cascade not null,
  department_id uuid references public.departments(id) on delete cascade not null,
  direction     text not null check (direction in ('left', 'right')),
  created_at    timestamptz default now(),
  unique (user_id, department_id)
);

alter table public.swipes enable row level security;

-- Users can read their own swipes
create policy "Users can read own swipes"
  on public.swipes for select
  to authenticated
  using (auth.uid() = user_id);

-- Users can insert their own swipes
create policy "Users can insert own swipes"
  on public.swipes for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Matches: created when two users both swipe right on the same department
create table public.matches (
  id            uuid primary key default gen_random_uuid(),
  department_id uuid references public.departments(id) on delete cascade not null,
  user1_id      uuid references auth.users(id) on delete cascade not null,
  user2_id      uuid references auth.users(id) on delete cascade not null,
  created_at    timestamptz default now()
);

alter table public.matches enable row level security;

-- Users can read matches they are part of
create policy "Users can read own matches"
  on public.matches for select
  to authenticated
  using (auth.uid() = user1_id or auth.uid() = user2_id);

-- Service role inserts matches (via server action)
create policy "Service role can insert matches"
  on public.matches for insert
  to service_role
  with check (true);

-- Enable Realtime on matches table
alter publication supabase_realtime add table public.matches;
