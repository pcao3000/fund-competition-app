-- ファンド略称（表示用・全半角とも4文字まで）
alter table public.funds
  add column if not exists short_name text;

comment on column public.funds.short_name is '表示用略称。全角・半角とも4文字まで。';

-- 既存行は short_name が null のまま可。新規はアプリで必須入力。
-- 4文字制限はアプリ側で検証。DB では check (char_length(trim(short_name)) <= 4) を付けてもよい
alter table public.funds
  add constraint funds_short_name_length check (short_name is null or char_length(trim(short_name)) <= 4);
