-- LuminaCards Flashcard Quiz App - Supabase PostgreSQL Schema
-- Run this script in your Supabase SQL Editor if setting up a fresh project.

create schema if not exists private;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  avatar_color text not null default '#7C3AED',
  daily_goal integer not null default 20 check (daily_goal >= 1 and daily_goal <= 500),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. Subjects
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  description text not null default '',
  color text not null default '#7C3AED',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists subjects_user_id_idx on public.subjects (user_id);
create unique index if not exists subjects_user_lower_name_uidx on public.subjects (user_id, lower(trim(name)));

-- 3. Flashcards
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  subject_id uuid references public.subjects(id) on delete set null,
  question text not null check (char_length(trim(question)) between 1 and 2000),
  answer text not null check (char_length(trim(answer)) between 1 and 4000),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists flashcards_user_id_idx on public.flashcards (user_id);
create index if not exists flashcards_subject_id_idx on public.flashcards (subject_id);
create index if not exists flashcards_user_created_idx on public.flashcards (user_id, created_at desc);

-- 4. Study Progress
create table if not exists public.study_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  flashcard_id uuid not null references public.flashcards(id) on delete cascade,
  status text not null check (status in ('known', 'need_practice')),
  times_studied integer not null default 1 check (times_studied >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  incorrect_count integer not null default 0 check (incorrect_count >= 0),
  last_mode text not null default 'study' check (last_mode in ('study', 'quiz')),
  last_studied_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint study_progress_user_flashcard_unique unique (user_id, flashcard_id)
);

create index if not exists study_progress_user_id_idx on public.study_progress (user_id);
create index if not exists study_progress_flashcard_id_idx on public.study_progress (flashcard_id);
create index if not exists study_progress_user_last_studied_idx on public.study_progress (user_id, last_studied_at desc);

-- 5. Study Sessions (History log for Study & Quiz modes)
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  subject_id uuid references public.subjects(id) on delete set null,
  mode text not null check (mode in ('study', 'quiz')),
  total_cards integer not null check (total_cards >= 1),
  correct_count integer not null default 0 check (correct_count >= 0),
  score_percentage integer not null default 0 check (score_percentage >= 0 and score_percentage <= 100),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists study_sessions_user_id_idx on public.study_sessions (user_id, created_at desc);
create index if not exists study_sessions_subject_id_idx on public.study_sessions (subject_id);

-- Triggers
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists subjects_set_updated_at on public.subjects;
create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function private.set_updated_at();

drop trigger if exists flashcards_set_updated_at on public.flashcards;
create trigger flashcards_set_updated_at
  before update on public.flashcards
  for each row execute function private.set_updated_at();

drop trigger if exists study_progress_set_updated_at on public.study_progress;
create trigger study_progress_set_updated_at
  before update on public.study_progress
  for each row execute function private.set_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, 'Student'), '@', 1)
    )
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Permissions
revoke all on public.profiles from anon;
revoke all on public.subjects from anon;
revoke all on public.flashcards from anon;
revoke all on public.study_progress from anon;
revoke all on public.study_sessions from anon;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.subjects to authenticated;
grant select, insert, update, delete on public.flashcards to authenticated;
grant select, insert, update, delete on public.study_progress to authenticated;
grant select, insert, update, delete on public.study_sessions to authenticated;

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.flashcards enable row level security;
alter table public.study_progress enable row level security;
alter table public.study_sessions enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "profiles_delete_own" on public.profiles for delete to authenticated using ((select auth.uid()) = id);

create policy "subjects_select_own" on public.subjects for select to authenticated using ((select auth.uid()) = user_id);
create policy "subjects_insert_own" on public.subjects for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "subjects_update_own" on public.subjects for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "subjects_delete_own" on public.subjects for delete to authenticated using ((select auth.uid()) = user_id);

create policy "flashcards_select_own" on public.flashcards for select to authenticated using ((select auth.uid()) = user_id);
create policy "flashcards_insert_own" on public.flashcards for insert to authenticated with check (
  (select auth.uid()) = user_id
  and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
);
create policy "flashcards_update_own" on public.flashcards for update to authenticated using ((select auth.uid()) = user_id) with check (
  (select auth.uid()) = user_id
  and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
);
create policy "flashcards_delete_own" on public.flashcards for delete to authenticated using ((select auth.uid()) = user_id);

create policy "study_progress_select_own" on public.study_progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "study_progress_insert_own" on public.study_progress for insert to authenticated with check (
  (select auth.uid()) = user_id
  and exists (select 1 from public.flashcards f where f.id = flashcard_id and f.user_id = (select auth.uid()))
);
create policy "study_progress_update_own" on public.study_progress for update to authenticated using ((select auth.uid()) = user_id) with check (
  (select auth.uid()) = user_id
  and exists (select 1 from public.flashcards f where f.id = flashcard_id and f.user_id = (select auth.uid()))
);
create policy "study_progress_delete_own" on public.study_progress for delete to authenticated using ((select auth.uid()) = user_id);

create policy "study_sessions_select_own" on public.study_sessions for select to authenticated using ((select auth.uid()) = user_id);
create policy "study_sessions_insert_own" on public.study_sessions for insert to authenticated with check (
  (select auth.uid()) = user_id
  and (subject_id is null or exists (select 1 from public.subjects s where s.id = subject_id and s.user_id = (select auth.uid())))
);
create policy "study_sessions_update_own" on public.study_sessions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "study_sessions_delete_own" on public.study_sessions for delete to authenticated using ((select auth.uid()) = user_id);
