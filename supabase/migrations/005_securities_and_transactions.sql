-- 証券マスタ・取引（フェーズ3）

-- 証券マスタ（銘柄）
create table if not exists public.security_master (
  id uuid primary key default gen_random_uuid(),
  symbol text not null,
  name_ja text,
  name_en text,
  security_type text not null check (security_type in ('domestic_stock', 'foreign_stock', 'fund', 'etf')),
  currency text not null check (currency in ('JPY', 'USD')),
  created_at timestamptz not null default now(),
  unique(symbol)
);

alter table public.security_master enable row level security;

-- 認証済みユーザーは全員参照・追加可能（共通銘柄リスト）
create policy "security_master_select" on public.security_master for select to authenticated using (true);
create policy "security_master_insert" on public.security_master for insert to authenticated with check (true);

-- 取引（購入・売却）
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  fund_id uuid not null references public.funds (id) on delete cascade,
  security_master_id uuid not null references public.security_master (id) on delete restrict,
  type text not null check (type in ('buy', 'sell')),
  quantity numeric not null check (quantity > 0),
  price_per_unit numeric not null check (price_per_unit >= 0),
  fee numeric not null default 0 check (fee >= 0),
  price_currency text not null check (price_currency in ('JPY', 'USD')),
  settlement_date date not null,
  created_at timestamptz not null default now()
);

alter table public.transactions enable row level security;

-- ファンドのオーナー or 招待メンバーは取引を参照可能
create policy "transactions_select" on public.transactions
  for select using (
    public.is_fund_owner(fund_id) or exists (select 1 from public.fund_members fm where fm.fund_id = transactions.fund_id and fm.user_id = auth.uid())
  );

-- 取引の追加・更新・削除はオーナー or 開発者のみ（admin はアプリ側で判定）
create policy "transactions_insert" on public.transactions
  for insert with check (public.is_fund_owner(fund_id));

create policy "transactions_update" on public.transactions
  for update using (public.is_fund_owner(fund_id));

create policy "transactions_delete" on public.transactions
  for delete using (public.is_fund_owner(fund_id));

create index if not exists idx_transactions_fund on public.transactions (fund_id);
create index if not exists idx_transactions_settlement on public.transactions (fund_id, settlement_date);
