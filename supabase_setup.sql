-- =====================================================
-- Выполни этот скрипт в Supabase: SQL Editor -> New query
-- -> вставь весь текст -> кнопка RUN
-- =====================================================

create table if not exists servers (
  id uuid primary key default gen_random_uuid(),
  address text not null unique,
  name text not null,
  version text,
  description text,
  tags text,
  banner_url text,
  icon_url text,
  owner_id uuid,
  owner_name text,
  created_at timestamptz default now()
);

create table if not exists votes (
  server_id uuid references servers(id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz default now(),
  primary key (server_id, user_id)
);

alter table servers enable row level security;
alter table votes enable row level security;

create policy "Все читают серверы" on servers for select using (true);
create policy "Любой может добавить сервер" on servers for insert to public
  with check (owner_id is null or owner_id = auth.uid());
create policy "Владелец меняет сервер" on servers for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Владелец удаляет сервер" on servers for delete
  using (owner_id = auth.uid());

create policy "Все читают голоса" on votes for select using (true);
create policy "Свой голос можно поставить" on votes for insert to authenticated
  with check (user_id = auth.uid());
create policy "Свой голос можно снять" on votes for delete to authenticated
  using (user_id = auth.uid());

insert into servers (address, name, version, description, tags) values
  ('mc.hypixel.net', 'Hypixel', '1.20.1', 'Самый известный сервер в мире', 'С мини играми, Bed Wars, SkyBlock')
on conflict (address) do nothing;
