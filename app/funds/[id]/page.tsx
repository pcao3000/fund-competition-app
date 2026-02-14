import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCostBasis, getCashAt } from "@/lib/fund-calc";
import { computeValuationAt } from "@/lib/valuation";
import { getYtdBaseDate } from "@/lib/ytd";
import { formatPrincipalInt, formatPct } from "@/lib/format";
import { ValuationChart } from "./valuation-chart";

export default async function FundDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: fund } = await supabase
    .from("funds")
    .select("id, name, short_name, principal, base_currency, owner_user_id, created_at")
    .eq("id", id)
    .single();

  if (!fund) notFound();

  const { data: txRows } = await supabase
    .from("transactions")
    .select("security_master_id, type, quantity, price_per_unit, fee, price_currency, settlement_date, payment_base_amount")
    .eq("fund_id", id);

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

  const asOfDate = new Date().toISOString().slice(0, 10);
  const costBasis = getCostBasis(rows, asOfDate);
  const cash = getCashAt(rows, Number(fund.principal), fund.base_currency, asOfDate);
  const secIds = Array.from(costBasis.keys());

  const { data: securities } =
    secIds.length > 0
      ? await supabase.from("security_master").select("id, currency, symbol, name_ja, name_en").in("id", secIds)
      : { data: [] as { id: string; currency: string; symbol: string; name_ja: string | null; name_en: string | null }[] };
  const secCurrencyMap = new Map((securities ?? []).map((s) => [s.id, s.currency]));
  const secDisplayName = new Map(
    (securities ?? []).map((s) => [
      s.id,
      (s.name_ja && s.name_ja.trim()) || (s.name_en && s.name_en.trim()) || s.symbol || s.id,
    ])
  );

  const { data: priceRows } =
    secIds.length > 0
      ? await supabase
          .from("security_price_snapshot")
          .select("security_master_id, price")
          .eq("snapshot_date", asOfDate)
          .in("security_master_id", secIds)
      : { data: [] };
  const pricesMap = new Map((priceRows ?? []).map((p) => [p.security_master_id, Number(p.price)]));

  const { data: fxRow } = await supabase
    .from("fx_snapshot")
    .select("rate")
    .eq("snapshot_date", asOfDate)
    .eq("from_currency", "USD")
    .eq("to_currency", "JPY")
    .maybeSingle();
  const fxRate = fxRow?.rate != null ? Number(fxRow.rate) : 0;

  let currentValuation: {
    totalValueBase: number;
    totalReturnPct: number | null;
    positions: { securityId: string; costInBase: number; valueInBase: number; returnPct: number | null }[];
  } | null = null;
  const allPricesPresent = secIds.length === 0 || secIds.every((sid) => pricesMap.has(sid));
  const needFx = cash.usd !== 0 || secIds.some((sid) => secCurrencyMap.get(sid) === "USD");
  if (allPricesPresent && (!needFx || fxRate > 0)) {
    const val = computeValuationAt(
      cash,
      costBasis,
      pricesMap,
      fxRate || 1,
      fund.base_currency as "JPY" | "USD",
      new Map(secIds.map((sid) => [sid, secCurrencyMap.get(sid) ?? "JPY"])),
      Number(fund.principal)
    );
    currentValuation = {
      totalValueBase: val.totalValueBase,
      totalReturnPct: val.totalReturnPct,
      positions: val.positions.map((p) => ({
        securityId: p.securityId,
        costInBase: p.costInBase,
        valueInBase: p.valueInBase,
        returnPct: p.returnPct,
      })),
    };
  }

  const fundCreated = fund.created_at?.slice(0, 10) ?? "";
  const { data: dateRows } = await supabase
    .from("fx_snapshot")
    .select("snapshot_date")
    .gte("snapshot_date", fundCreated)
    .lte("snapshot_date", asOfDate)
    .order("snapshot_date", { ascending: true });
  const snapshotDates = [...new Set((dateRows ?? []).map((r) => r.snapshot_date))];

  const baseDate = getYtdBaseDate(fund.created_at);
  let ytdReturnPct: number | null = null;
  const candidateBaseDates = snapshotDates.filter((d) => d >= baseDate && d < asOfDate);
  if (currentValuation && candidateBaseDates.length > 0) {
    for (const tryDate of candidateBaseDates) {
      const { data: basePriceRows } =
        secIds.length > 0
          ? await supabase
              .from("security_price_snapshot")
              .select("security_master_id, price")
              .eq("snapshot_date", tryDate)
              .in("security_master_id", secIds)
          : { data: [] };
      const { data: baseFxRow } = await supabase
        .from("fx_snapshot")
        .select("rate")
        .eq("snapshot_date", tryDate)
        .eq("from_currency", "USD")
        .eq("to_currency", "JPY")
        .maybeSingle();
      const basePricesMap = new Map((basePriceRows ?? []).map((p) => [p.security_master_id, Number(p.price)]));
      const baseFx = baseFxRow?.rate != null ? Number(baseFxRow.rate) : 0;
      const baseCostBasis = getCostBasis(rows, tryDate);
      const baseCash = getCashAt(rows, Number(fund.principal), fund.base_currency, tryDate);
      const baseAllPresent = secIds.length === 0 || secIds.every((sid) => basePricesMap.has(sid));
      if (baseAllPresent && (!needFx || baseFx > 0)) {
        const baseVal = computeValuationAt(
          baseCash,
          baseCostBasis,
          basePricesMap,
          baseFx || 1,
          fund.base_currency as "JPY" | "USD",
          new Map(secIds.map((sid) => [sid, secCurrencyMap.get(sid) ?? "JPY"])),
          Number(fund.principal)
        );
        if (baseVal.totalValueBase > 0) {
          ytdReturnPct =
            (currentValuation.totalValueBase - baseVal.totalValueBase) / baseVal.totalValueBase;
          break;
        }
      }
    }
  }
  if (currentValuation && ytdReturnPct === null) {
    ytdReturnPct = currentValuation.totalReturnPct;
  }

  const pricesByDate = new Map<string, Map<string, number>>();
  const fxByDate = new Map<string, number>();
  if (snapshotDates.length > 0 && secIds.length > 0) {
    const { data: allPr } = await supabase
      .from("security_price_snapshot")
      .select("snapshot_date, security_master_id, price")
      .gte("snapshot_date", fundCreated)
      .lte("snapshot_date", asOfDate)
      .in("security_master_id", secIds);
    for (const r of allPr ?? []) {
      let m = pricesByDate.get(r.snapshot_date);
      if (!m) {
        m = new Map();
        pricesByDate.set(r.snapshot_date, m);
      }
      m.set(r.security_master_id, Number(r.price));
    }
  }
  const { data: allFx } = await supabase
    .from("fx_snapshot")
    .select("snapshot_date, rate")
    .gte("snapshot_date", fundCreated)
    .lte("snapshot_date", asOfDate)
    .eq("from_currency", "USD")
    .eq("to_currency", "JPY");
  for (const r of allFx ?? []) {
    fxByDate.set(r.snapshot_date, Number(r.rate));
  }

  type ChartPoint = { date: string; total: number; [key: string]: string | number };
  const chartData: ChartPoint[] = [];
  for (const date of snapshotDates) {
    const cb = getCostBasis(rows, date);
    const c = getCashAt(rows, Number(fund.principal), fund.base_currency, date);
    const secs = Array.from(cb.keys());
    const pm = pricesByDate.get(date) ?? new Map();
    const fx = fxByDate.get(date) ?? 0;
    const needFx = c.usd !== 0 || secs.some((sid) => secCurrencyMap.get(sid) === "USD");
    if (secs.every((sid) => pm.has(sid)) && (!needFx || fx > 0)) {
      const v = computeValuationAt(
        c,
        cb,
        pm,
        fx || 1,
        fund.base_currency as "JPY" | "USD",
        new Map(secs.map((sid) => [sid, secCurrencyMap.get(sid) ?? "JPY"])),
        Number(fund.principal)
      );
      const point: ChartPoint = { date, total: v.totalValueBase };
      for (const p of v.positions) {
        point[p.securityId] = p.valueInBase;
      }
      chartData.push(point);
    }
  }

  const chartSeries = [
    { id: "total", name: "合計" },
    ...Array.from(secDisplayName.entries()).map(([sid, name]) => ({ id: sid, name })),
  ].filter((s) => s.id === "total" || secIds.includes(s.id));

  const displayName = (fund.short_name && fund.short_name.trim()) ? fund.short_name.trim() : fund.name;
  const pctClass = (pct: number | null) =>
    pct == null ? "text-tv-muted" : pct >= 0 ? "text-tv-up" : "text-tv-down";

  return (
    <main className="min-h-screen flex flex-col p-4 pb-20 overflow-y-auto">
      <div className="max-w-lg mx-auto w-full">
        <div className="flex items-center gap-2">
          <Link href="/funds" className="text-tv-muted hover:text-tv-text">
            ←
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-tv-text truncate">
            {displayName}
          </h1>
        </div>
        <p className="mt-0.5 text-sm text-tv-muted">{fund.name}</p>

        <section className="mt-4 p-3 rounded-lg border border-tv-border bg-tv-panel">
          <div className="text-sm text-tv-muted">元手</div>
          <div className="text-lg font-medium text-tv-text">
            {formatPrincipalInt(Number(fund.principal), fund.base_currency)}
          </div>
          {currentValuation && (
            <>
              <div className="mt-2 text-sm text-tv-muted">評価額</div>
              <div className="text-lg font-medium text-tv-text">
                {formatPrincipalInt(currentValuation.totalValueBase, fund.base_currency)}
              </div>
              <div className="mt-2 flex gap-4 text-sm">
                <span className={pctClass(ytdReturnPct)}>
                  YTD {formatPct(ytdReturnPct)}
                </span>
                <span className={pctClass(currentValuation.totalReturnPct)}>
                  ITD {formatPct(currentValuation.totalReturnPct)}
                </span>
              </div>
            </>
          )}
          {!currentValuation && (
            <p className="mt-2 text-sm text-tv-muted">スナップショットがありません。</p>
          )}
          <div className="mt-2 text-sm text-tv-muted">現金残高</div>
          <div className="text-sm text-tv-text">
            円 {formatPrincipalInt(cash.jpy, "JPY")} / ドル {formatPrincipalInt(cash.usd, "USD")}
          </div>
        </section>

        <section className="mt-4">
          <h2 className="text-sm font-medium text-tv-text mb-2">評価額推移</h2>
          <ValuationChart
            data={chartData}
            series={chartSeries}
            baseCurrency={fund.base_currency}
          />
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-medium text-tv-text mb-2">保有銘柄</h2>
          {currentValuation && currentValuation.positions.length > 0 ? (
            <div className="rounded-lg border border-tv-border bg-tv-panel overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-tv-border text-left text-tv-muted">
                    <th className="px-3 py-2 font-medium">銘柄</th>
                    <th className="px-3 py-2 font-medium text-right">取得額</th>
                    <th className="px-3 py-2 font-medium text-right">評価額</th>
                    <th className="px-3 py-2 font-medium text-right">騰落率</th>
                  </tr>
                </thead>
                <tbody>
                  {currentValuation.positions.map((p) => (
                    <tr key={p.securityId} className="border-b border-tv-border last:border-0">
                      <td className="px-3 py-2 text-tv-text">
                        {secDisplayName.get(p.securityId) ?? p.securityId}
                      </td>
                      <td className="px-3 py-2 text-right text-tv-text">
                        {formatPrincipalInt(p.costInBase, fund.base_currency)}
                      </td>
                      <td className="px-3 py-2 text-right text-tv-text">
                        {formatPrincipalInt(p.valueInBase, fund.base_currency)}
                      </td>
                      <td className={`px-3 py-2 text-right ${pctClass(p.returnPct)}`}>
                        {formatPct(p.returnPct)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-tv-muted py-3 px-3 rounded-lg border border-tv-border bg-tv-panel">
              保有銘柄がありません。
            </p>
          )}
        </section>

        {fund.owner_user_id === user.id && (
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href={`/funds/${id}/transactions/new?type=buy`}
              className="rounded bg-tv-up px-3 py-2 text-sm font-medium text-white hover:bg-tv-up-hover"
            >
              購入
            </Link>
            <Link
              href={`/funds/${id}/transactions/new?type=sell`}
              className="rounded border border-tv-border px-3 py-2 text-sm font-medium text-tv-text hover:border-tv-border-hover"
            >
              売却
            </Link>
            <Link
              href={`/funds/${id}/edit`}
              className="rounded border border-tv-border px-3 py-2 text-sm font-medium text-tv-text hover:border-tv-border-hover"
            >
              ファンド情報を編集
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
