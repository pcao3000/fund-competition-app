-- 招待用 RPC: メールでユーザーを検索し fund_members に追加（オーナーのみ）
-- profiles: 同一ファンドのメンバー同士は表示名・メールを閲覧可能にする

-- 同一ファンドのメンバーが profiles を読めるようにする（招待一覧で表示名を出すため）
create policy "profiles_select_fund_members" on public.profiles
  for select using (
    exists (
      select 1 from public.fund_members fm1
      join public.fund_members fm2 on fm1.fund_id = fm2.fund_id and fm2.user_id = auth.uid()
      where fm1.user_id = profiles.id
    )
    or exists (
      select 1 from public.funds f where f.owner_user_id = auth.uid() and f.owner_user_id = profiles.id
    )
    or exists (
      select 1 from public.funds f
      join public.fund_members fm on fm.fund_id = f.id and fm.user_id = auth.uid()
      where f.owner_user_id = profiles.id
    )
  );

-- invite_member: オーナーがメールアドレスでユーザーを招待
create or replace function public.invite_member(p_fund_id uuid, p_email text)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_owner_id uuid;
  v_invited_id uuid;
begin
  select owner_user_id into v_owner_id from public.funds where id = p_fund_id;
  if v_owner_id is null or v_owner_id != auth.uid() then
    raise exception 'Not the fund owner';
  end if;
  select id into v_invited_id from auth.users where email = trim(lower(p_email)) limit 1;
  if v_invited_id is null then
    raise exception 'User not found with this email';
  end if;
  if v_invited_id = auth.uid() then
    raise exception 'Cannot invite yourself';
  end if;
  insert into public.fund_members (fund_id, user_id, role) values (p_fund_id, v_invited_id, 'member')
  on conflict (fund_id, user_id) do nothing;
  return v_invited_id;
end;
$$;

grant execute on function public.invite_member(uuid, text) to authenticated;
grant execute on function public.invite_member(uuid, text) to service_role;
