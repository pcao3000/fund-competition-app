-- 取引にコメント（任意）を追加。購入・売却どちらでも保存可能。フィードで表示する。

alter table public.transactions
  add column if not exists comment text;
