-- フェーズ0・1・2 用 初期スキーマ
-- Supabase ダッシュボードの SQL Editor で実行するか、supabase db push で適用

-- profiles: Auth のユーザーと紐づく表示名（auth.users は Supabase が管理）
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS: profiles は本人のみ読み書き
alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- 新規サインアップ時に profiles を自動作成するトリガー
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- funds
create table if not exists public.funds (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  base_currency text not null check (base_currency in ('JPY', 'USD')),
  principal numeric not null check (principal >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.funds enable row level security;

-- オーナーのみ select（招待メンバー用の select は fund_members 作成後に追加）
create policy "funds_select_owner" on public.funds
  for select using (auth.uid() = owner_user_id);
create policy "funds_insert_own" on public.funds
  for insert with check (auth.uid() = owner_user_id);
create policy "funds_update_owner" on public.funds
  for update using (auth.uid() = owner_user_id);
create policy "funds_delete_owner" on public.funds
  for delete using (auth.uid() = owner_user_id);

-- fund_members（招待メンバー）
create table if not exists public.fund_members (
  id uuid primary key default gen_random_uuid(),
  fund_id uuid not null references public.funds (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member',
  created_at timestamptz not null default now(),
  unique(fund_id, user_id)
);

alter table public.fund_members enable row level security;

create policy "fund_members_select_fund_related" on public.fund_members
  for select using (
    auth.uid() = user_id or exists (select 1 from public.funds f where f.id = fund_id and f.owner_user_id = auth.uid())
  );
create policy "fund_members_insert_owner" on public.fund_members
  for insert with check (
    exists (select 1 from public.funds f where f.id = fund_id and f.owner_user_id = auth.uid())
  );
create policy "fund_members_delete_owner" on public.fund_members
  for delete using (
    exists (select 1 from public.funds f where f.id = fund_id and f.owner_user_id = auth.uid())
  );

-- 招待メンバーも funds を閲覧可能
create policy "funds_select_member" on public.funds
  for select using (
    exists (select 1 from public.fund_members where fund_id = funds.id and user_id = auth.uid())
  );

-- インデックス
create index if not exists idx_funds_owner on public.funds (owner_user_id);
create index if not exists idx_fund_members_fund on public.fund_members (fund_id);
create index if not exists idx_fund_members_user on public.fund_members (user_id);
