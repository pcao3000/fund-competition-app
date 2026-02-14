-- レポート: 誰でも作成・閲覧。作成者は編集可能。作成時点のファンド成績一覧を JSON で保存。

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  summary text not null default '',
  detail text not null default '',
  funds_snapshot jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "reports_select" on public.reports for select to authenticated using (true);
create policy "reports_insert" on public.reports for insert to authenticated with check (auth.uid() = author_id);
create policy "reports_update_author" on public.reports for update using (auth.uid() = author_id);

create index if not exists idx_reports_author on public.reports (author_id);
create index if not exists idx_reports_created on public.reports (created_at desc);
