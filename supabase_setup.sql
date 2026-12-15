-- ===== Настройка базы Supabase (можно запускать повторно) =====
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  nickname text,
  created_at timestamptz default now()
);

create table if not exists servers (
  id bigint generated always as identity primary key,
  name text not null,
  description text,
  address text,
  version text,
  tags text,
  owner_id uuid references auth.users on delete set null,
  created_at timestamptz default now()
);

create table if not exists votes (
  id bigint generated always as identity primary key,
  server_id bigint references servers on delete cascade,
  user_id uuid references auth.users on delete cascade,
  created_at timestamptz default now()
);

alter table servers enable row level security;
alter table votes enable row level security;
alter table profiles enable row level security;

drop policy if exists "servers_public_read" on servers;
create policy "servers_public_read" on servers for select using (true);
drop policy if exists "servers_insert_auth" on servers;
create policy "servers_insert_auth" on servers for insert to authenticated with check (true);
drop policy if exists "servers_owner_update" on servers;
create policy "servers_owner_update" on servers for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "servers_owner_delete" on servers;
create policy "servers_owner_delete" on servers for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "votes_public_read" on votes;
create policy "votes_public_read" on votes for select using (true);
drop policy if exists "votes_insert_auth" on votes;
create policy "votes_insert_auth" on votes for insert to authenticated with check (true);

drop policy if exists "profiles_public_read" on profiles;
create policy "profiles_public_read" on profiles for select using (true);
drop policy if exists "profiles_self_update" on profiles;
create policy "profiles_self_update" on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Права для ролей
grant usage on schema public to anon, authenticated;
grant select on public.servers to anon, authenticated;
grant select on public.votes to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert, update, delete on public.servers to authenticated;
grant insert on public.votes to authenticated;
grant update on public.profiles to authenticated;
grant all on all sequences in schema public to anon, authenticated;

-- Демо-сервер, если таблица пустая
insert into servers (name, description, address, version, tags)
select 'Hypixel', 'Крупнейший сервер Minecraft: мини-игры, BedWars, SkyBlock', 'hypixel.net', '1.20+', 'мини-игры,pvp'
where not exists (select 1 from servers);
