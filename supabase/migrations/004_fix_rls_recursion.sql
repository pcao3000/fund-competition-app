-- RLS の無限再帰を解消: funds と fund_members が互いを参照しているため、
-- オーナー判定を SECURITY DEFINER 関数に寄せて循環を切る。

-- 現在のユーザーが指定ファンドのオーナーかどうか（definer 権限で funds を読むため RLS 再帰しない）
create or replace function public.is_fund_owner(p_fund_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.funds where id = p_fund_id and owner_user_id = auth.uid())
$$;

grant execute on function public.is_fund_owner(uuid) to authenticated;

-- fund_members のポリシーを、funds を直接読まず is_fund_owner を使うように差し替え
drop policy if exists "fund_members_select_fund_related" on public.fund_members;
create policy "fund_members_select_fund_related" on public.fund_members
  for select using (auth.uid() = user_id or public.is_fund_owner(fund_id));

drop policy if exists "fund_members_insert_owner" on public.fund_members;
create policy "fund_members_insert_owner" on public.fund_members
  for insert with check (public.is_fund_owner(fund_id));

drop policy if exists "fund_members_delete_owner" on public.fund_members;
create policy "fund_members_delete_owner" on public.fund_members
  for delete using (public.is_fund_owner(fund_id));
