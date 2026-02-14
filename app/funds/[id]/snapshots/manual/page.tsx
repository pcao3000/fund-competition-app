import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth";
import { getCostBasis, getCashAt } from "@/lib/fund-calc";
import { ManualPriceForm } from "./manual-price-form";

export default async function ManualSnapshotPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { id: fundId } = await params;
  const { date: dateParam } = await searchParams;
  const asOfDate = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : new Date().toISOString().slice(0, 10);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: fund } = await supabase
    .from("funds")
    .select("id, name, short_name, owner_user_id")
    .eq("id", fundId)
    .single();
  if (!fund) notFound();

  const canEdit = fund.owner_user_id === user.id || isAdmin(user.email);
  if (!canEdit) {
    return (
      <main className="min-h-screen flex flex-col p-4">
        <div className="max-w-lg mx-auto w-full">
          <p className="text-tv-down">時価を入力する権限がありません。</p>
          <Link href={`/funds/${fundId}`} className="mt-4 inline-block text-tv-up">
            ← ファンド詳細へ
          </Link>
        </div>
      </main>
    );
  }

  const { data: txRows } = await supabase
    .from("transactions")
    .select("security_master_id, type, quantity, price_per_unit, fee, price_currency, settlement_date, payment_base_amount")
    .eq("fund_id", fundId);
  const rows = (txRows ?? []).map((t) => ({
    security_master_id: t.security_master_id,
    type: t.type as "buy" | "sell",
    quantity: Number(t.quantity),
    price_per_unit: Number(t.price_per_unit),
    fee: Number(t.fee),
    price_currency: t.price_currency,
    settlement_date: t.settlement_date,
    payment_base_amount: t.payment_base_amount != null ? Number(t.payment_base_amount) : null,
  }));
  const costBasis = getCostBasis(rows, asOfDate);
  const securityIds = Array.from(costBasis.keys());
  if (securityIds.length === 0) {
    return (
      <main className="min-h-screen flex flex-col p-4">
        <div className="max-w-lg mx-auto w-full">
          <p className="text-tv-muted">保有銘柄がありません。</p>
          <Link href={`/funds/${fundId}`} className="mt-4 inline-block text-tv-up">
            ← ファンド詳細へ
          </Link>
        </div>
      </main>
    );
  }

  const { data: existing } = await supabase
    .from("security_price_snapshot")
    .select("security_master_id")
    .eq("snapshot_date", asOfDate)
    .in("security_master_id", securityIds);
  const haveIds = new Set((existing ?? []).map((r) => r.security_master_id));
  const missingIds = securityIds.filter((sid) => !haveIds.has(sid));

  const { data: securities } = await supabase
    .from("security_master")
    .select("id, symbol, name_ja, currency")
    .in("id", missingIds);
  const displayName = (fund.short_name && fund.short_name.trim()) ? fund.short_name.trim() : fund.name;

  return (
    <main className="min-h-screen flex flex-col p-4">
      <div className="max-w-lg mx-auto w-full">
        <div className="flex items-center gap-2">
          <Link href={`/funds/${fundId}`} className="text-tv-muted hover:text-tv-text">
            ←
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-tv-text">
            時価を手動入力 — {displayName}
          </h1>
        </div>
        <p className="mt-1 text-xs text-tv-muted">
          {asOfDate} のスナップショットが未取得の銘柄に時価を入力します。API取得に失敗した場合に利用してください。
        </p>

        {missingIds.length === 0 ? (
          <p className="mt-6 text-sm text-tv-up">
            未取得の銘柄はありません。ファンド詳細で評価額が表示されます。
          </p>
        ) : (
          <div className="mt-6 space-y-4">
            {securities?.map((sec) => (
              <ManualPriceForm
                key={sec.id}
                fundId={fundId}
                securityId={sec.id}
                securityLabel={`${sec.symbol}${sec.name_ja ? ` ${sec.name_ja}` : ""}`}
                currency={sec.currency}
                snapshotDate={asOfDate}
              />
            ))}
          </div>
        )}

        <Link href={`/funds/${fundId}`} className="mt-6 inline-block text-sm text-tv-up">
          ← ファンド詳細へ
        </Link>
      </div>
    </main>
  );
}
