import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPrincipalInt } from "@/lib/format";

export default async function FeedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: txRows } = await supabase
    .from("transactions")
    .select("id, fund_id, security_master_id, type, quantity, price_per_unit, price_currency, settlement_date, created_at, comment")
    .order("created_at", { ascending: false })
    .limit(100);

  if (!txRows || txRows.length === 0) {
    return (
      <main className="min-h-screen flex flex-col p-4 pb-20">
        <div className="max-w-lg mx-auto w-full">
          <h1 className="text-xl font-semibold text-tv-text">フィード</h1>
          <p className="mt-4 text-sm text-tv-muted">まだ取引がありません。</p>
        </div>
      </main>
    );
  }

  const fundIds = [...new Set(txRows.map((t) => t.fund_id))];
  const secIds = [...new Set(txRows.map((t) => t.security_master_id))];

  const { data: funds } = await supabase
    .from("funds")
    .select("id, name, short_name, owner_user_id")
    .in("id", fundIds);
  const fundMap = new Map((funds ?? []).map((f) => [f.id, f]));

  const ownerIds = [...new Set((funds ?? []).map((f) => f.owner_user_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", ownerIds);
  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  const { data: securities } = await supabase
    .from("security_master")
    .select("id, symbol")
    .in("id", secIds);
  const secMap = new Map((securities ?? []).map((s) => [s.id, s]));

  return (
    <main className="min-h-screen flex flex-col p-4 pb-20">
      <div className="max-w-lg mx-auto w-full">
        <h1 className="text-xl font-semibold tracking-tight text-tv-text">フィード</h1>
        <p className="mt-1 text-xs text-tv-muted">みんなの売買がここに表示されます</p>
        <ul className="mt-4 space-y-2">
          {txRows.map((t) => {
            const fund = fundMap.get(t.fund_id);
            const ownerName = fund ? profileMap.get(fund.owner_user_id)?.display_name ?? "—" : "—";
            const fundName = fund ? (fund.short_name?.trim() || fund.name) : "—";
            const sec = secMap.get(t.security_master_id);
            const symbol = sec?.symbol ?? "—";
            const typeLabel = t.type === "buy" ? "購入" : "売却";
            const qty = Math.round(Number(t.quantity));
            const price = Math.round(Number(t.price_per_unit));
            const amount = price * qty;
            const currency = t.price_currency === "JPY" ? "JPY" : "USD";
            return (
              <li key={t.id}>
                <Link
                  href={`/funds/${t.fund_id}`}
                  className="block rounded-lg border border-tv-border bg-tv-panel px-3 py-2.5 hover:border-tv-border-hover"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-tv-muted text-xs">{ownerName}</span>
                      <span className="text-tv-muted text-xs mx-1">／</span>
                      <span className="text-tv-text text-sm font-medium">{fundName}</span>
                      <p className="mt-1 text-sm text-tv-text">
                        {typeLabel} {symbol} {qty}株
                        <span className="ml-1 text-tv-muted text-xs">
                          {formatPrincipalInt(amount, currency)}
                        </span>
                      </p>
                      <p className="text-xs text-tv-muted mt-0.5">
                        {t.settlement_date} 約定
                      </p>
                      {t.comment && (
                        <p className="text-sm text-tv-text mt-1 italic">「{t.comment}」</p>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
