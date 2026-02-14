-- 円建てファンドがドル建てで購入した場合に、実際に支払った円額を保存する。
-- price_per_unit / price_currency は常に銘柄の通貨（例: 米国株はドル）で記録し、
-- 評価・取得単価の追跡に使う。現金残高の計算では payment_base_amount を円から控除する。
alter table public.transactions
  add column if not exists payment_base_amount numeric check (payment_base_amount >= 0);

comment on column public.transactions.payment_base_amount is 'ファンドの base_currency で支払った合計額（円建てファンドがドル建て購入した場合の支払円額など）。null のときは price_per_unit * quantity + fee を price_currency で現金から控除する。';
