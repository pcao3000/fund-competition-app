-- 招待制を廃止し、アカウントを持つ全員が全ファンドの成績を見れるようにする。
-- フィード・チャート・一覧で他ユーザーのファンド・取引・表示名を参照するため、
-- 認証済みユーザーは funds / transactions / profiles を全件参照可能にする。

-- funds: 認証済みなら誰でも select 可能（編集・削除は既存のオーナーのみのまま）
drop policy if exists "funds_select_owner" on public.funds;
drop policy if exists "funds_select_member" on public.funds;
create policy "funds_select_authenticated" on public.funds
  for select to authenticated using (true);

-- transactions: 認証済みなら誰でも select 可能（フィード表示用）。insert/update/delete は従来どおりオーナーのみ
drop policy if exists "transactions_select" on public.transactions;
create policy "transactions_select_authenticated" on public.transactions
  for select to authenticated using (true);

-- profiles: 認証済みなら誰でも select 可能（ファンド一覧のオーナー名・フィードの表示名用）
create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated using (true);
