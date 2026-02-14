-- 招待制廃止（008）に伴い fund_members を削除する

-- profiles: fund_members 参照ポリシーを削除（008 で profiles_select_authenticated が付与済み）
drop policy if exists "profiles_select_fund_members" on public.profiles;

-- 招待用 RPC を削除
drop function if exists public.invite_member(uuid, text);

-- fund_members のポリシーとテーブルを削除
drop policy if exists "fund_members_select_fund_related" on public.fund_members;
drop policy if exists "fund_members_insert_owner" on public.fund_members;
drop policy if exists "fund_members_delete_owner" on public.fund_members;
drop table if exists public.fund_members;
