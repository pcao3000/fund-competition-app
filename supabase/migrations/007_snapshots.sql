-- 時価・為替スナップショット（フェーズ4）

-- 証券価格スナップショット（銘柄・日付ごとの終値など）
create table if not exists public.security_price_snapshot (
  id uuid primary key default gen_random_uuid(),
  security_master_id uuid not null references public.security_master (id) on delete cascade,
  snapshot_date date not null,
  price numeric not null check (price >= 0),
  source text not null check (source in ('api', 'manual')),
  created_at timestamptz not null default now(),
  unique(security_master_id, snapshot_date)
);

create index if not exists idx_security_price_snapshot_date on public.security_price_snapshot (snapshot_date);
create index if not exists idx_security_price_snapshot_security on public.security_price_snapshot (security_master_id);

alter table public.security_price_snapshot enable row level security;

create policy "security_price_snapshot_select" on public.security_price_snapshot
  for select to authenticated using (true);
create policy "security_price_snapshot_insert" on public.security_price_snapshot
  for insert to authenticated with check (true);
create policy "security_price_snapshot_update" on public.security_price_snapshot
  for update to authenticated using (true);

-- 為替スナップショット（日付ごとのレート）
create table if not exists public.fx_snapshot (
  id uuid primary key default gen_random_uuid(),
  snapshot_date date not null,
  from_currency text not null check (from_currency in ('USD', 'JPY')),
  to_currency text not null check (to_currency in ('USD', 'JPY')),
  rate numeric not null check (rate > 0),
  created_at timestamptz not null default now(),
  unique(snapshot_date, from_currency, to_currency)
);

create index if not exists idx_fx_snapshot_date on public.fx_snapshot (snapshot_date);

alter table public.fx_snapshot enable row level security;

create policy "fx_snapshot_select" on public.fx_snapshot for select to authenticated using (true);
create policy "fx_snapshot_insert" on public.fx_snapshot for insert to authenticated with check (true);
create policy "fx_snapshot_update" on public.fx_snapshot for update to authenticated using (true);
