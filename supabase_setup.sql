-- ===== Настройка базы данных для мониторинга Minecraft =====
-- Вставь весь этот текст в Supabase -> SQL Editor -> New query и нажми RUN.
-- Скрипт можно запускать повторно — он ничего не сломает.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null,
  created_at timestamptz default now()
);

create table if not exists public.servers (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users on delete set null,
  name text not null,
  address text not null unique,
  version text not null default '1.16.5',
  description text default '',
  tags text default '',
  banner_url text default '',
  icon_url text default '',
  created_at timestamptz default now()
);

create table if not exists public.votes (
  user_id uuid not null references auth.users on delete cascade,
  server_id bigint not null references public.servers on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, server_id)
);

-- Безопасность (RLS)
alter table public.profiles enable row level security;
alter table public.servers  enable row level security;
alter table public.votes    enable row level security;

drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select using (true);
drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update using (auth.uid() = id);

drop policy if exists "servers read" on public.servers;
create policy "servers read" on public.servers for select using (true);
drop policy if exists "servers insert" on public.servers;
create policy "servers insert" on public.servers for insert with check (true);
drop policy if exists "servers update own" on public.servers;
create policy "servers update own" on public.servers for update using (auth.uid() = owner_id);
drop policy if exists "servers delete own" on public.servers;
create policy "servers delete own" on public.servers for delete using (auth.uid() = owner_id);

drop policy if exists "votes read" on public.votes;
create policy "votes read" on public.votes for select using (true);
drop policy if exists "votes insert own" on public.votes;
create policy "votes insert own" on public.votes for insert with check (auth.uid() = user_id);
drop policy if exists "votes delete own" on public.votes;
create policy "votes delete own" on public.votes for delete using (auth.uid() = user_id);

-- Демо-сервер, чтобы список не был пустым
insert into public.servers (name, address, version, description, tags)
values ('Hypixel', 'mc.hypixel.net', '1.20', 'Крупнейший сервер Minecraft: мини-игры и режимы на любой вкус.', 'мини-игры, выживание')
on conflict (address) do nothing;
