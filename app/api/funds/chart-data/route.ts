import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCostBasis, getCashAt } from "@/lib/fund-calc";
import { computeValuationAt } from "@/lib/valuation";

export type ChartDataPoint = { date: string; [fundId: string]: string | number | null };
export type ChartFund = { id: string; name: string };

/**
 * GET /api/funds/chart-data
 * チャート比較用の評価額時系列を返す。認証必須。
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: funds } = await supabase
    .from("funds")
    .select("id, name, short_name, principal, base_currency, created_at")
    .order("created_at", { ascending: false });

  if (!funds?.length) {
    return NextResponse.json({ data: [], funds: [] });
  }

  const asOfDate = new Date().toISOString().slice(0, 10);
  const earliestCreated = funds.reduce(
    (a, f) => (f.created_at?.slice(0, 10) ?? "9999-12-31") < a ? (f.created_at!.slice(0, 10)) : a,
    "9999-12-31"
  );

  const { data: dateRows } = await supabase
    .from("fx_snapshot")
    .select("snapshot_date")
    .gte("snapshot_date", earliestCreated)
    .lte("snapshot_date", asOfDate)
    .order("snapshot_date", { ascending: true });
  const snapshotDates = [...new Set((dateRows ?? []).map((r) => r.snapshot_date))];

  const fundIds = funds.map((f) => f.id);
  const { data: txRows } = await supabase
    .from("transactions")
    .select("fund_id, security_master_id, type, quantity, price_per_unit, fee, price_currency, settlement_date, payment_base_amount")
    .in("fund_id", fundIds);

  const rowsByFund = new Map<string, typeof txRows>();
  const allSecIds = new Set<string>();
  for (const t of txRows ?? []) {
    const list = rowsByFund.get(t.fund_id) ?? [];
    list.push(t);
    rowsByFund.set(t.fund_id, list);
    allSecIds.add(t.security_master_id);
  }

  const secIdList = Array.from(allSecIds);
  const { data: securities } =
    secIdList.length > 0
      ? await supabase.from("security_master").select("id, currency").in("id", secIdList)
      : { data: [] as { id: string; currency: string }[] };
  const secCurrencyMap = new Map((securities ?? []).map((s) => [s.id, s.currency]));

  const pricesByDateSec = new Map<string, Map<string, number>>();
  const fxByDate = new Map<string, number>();

  if (snapshotDates.length > 0 && secIdList.length > 0) {
    const { data: allPriceRows } = await supabase
      .from("security_price_snapshot")
      .select("snapshot_date, security_master_id, price")
      .gte("snapshot_date", earliestCreated)
      .lte("snapshot_date", asOfDate)
      .in("security_master_id", secIdList);
    for (const r of allPriceRows ?? []) {
      let m = pricesByDateSec.get(r.snapshot_date);
      if (!m) {
        m = new Map();
        pricesByDateSec.set(r.snapshot_date, m);
      }
      m.set(r.security_master_id, Number(r.price));
    }
  }

  const { data: allFxRows } = await supabase
    .from("fx_snapshot")
    .select("snapshot_date, rate")
    .gte("snapshot_date", earliestCreated)
    .lte("snapshot_date", asOfDate)
    .eq("from_currency", "USD")
    .eq("to_currency", "JPY");
  for (const r of allFxRows ?? []) {
    fxByDate.set(r.snapshot_date, Number(r.rate));
  }

  const chartData: ChartDataPoint[] = [];

  for (const date of snapshotDates) {
    const point: ChartDataPoint = { date };
    const pricesMap = pricesByDateSec.get(date) ?? new Map();
    const fxRate = fxByDate.get(date) ?? 0;

    for (const fund of funds) {
      const list = rowsByFund.get(fund.id) ?? [];
      const rows = list.map((t) => ({
        security_master_id: t.security_master_id,
        type: t.type as "buy" | "sell",
        quantity: Number(t.quantity),
        price_per_unit: Number(t.price_per_unit),
        fee: Number(t.fee),
        price_currency: t.price_currency,
        settlement_date: t.settlement_date,
        payment_base_amount: t.payment_base_amount != null ? Number(t.payment_base_amount) : null,
      }));
      const costBasis = getCostBasis(rows, date);
      const cash = getCashAt(rows, Number(fund.principal), fund.base_currency, date);
      const secIds = Array.from(costBasis.keys());
      const needFx = cash.usd !== 0 || secIds.some((sid) => secCurrencyMap.get(sid) === "USD");
      const allPresent = secIds.length === 0 || secIds.every((sid) => pricesMap.has(sid));

      if (allPresent && (!needFx || fxRate > 0)) {
        const val = computeValuationAt(
          cash,
          costBasis,
          pricesMap,
          fxRate || 1,
          fund.base_currency as "JPY" | "USD",
          new Map(secIds.map((sid) => [sid, secCurrencyMap.get(sid) ?? "JPY"])),
          Number(fund.principal)
        );
        const valueInJpy =
          fund.base_currency === "JPY"
            ? val.totalValueBase
            : val.totalValueBase * (fxRate || 1);
        point[fund.id] = valueInJpy;
      } else {
        point[fund.id] = null;
      }
    }
    chartData.push(point);
  }

  const fundsSeries: ChartFund[] = funds.map((f) => ({
    id: f.id,
    name: (f.short_name && f.short_name.trim()) ? f.short_name.trim() : f.name,
  }));

  return NextResponse.json({ data: chartData, funds: fundsSeries });
}
