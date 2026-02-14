import type { SupabaseClient } from "@supabase/supabase-js";
import { getCostBasis, getCashAt } from "@/lib/fund-calc";
import { computeValuationAt } from "@/lib/valuation";
import { getYtdBaseDate } from "@/lib/ytd";

export type ReportFundRow = {
  fund_id: string;
  fund_name: string;
  fund_short_name: string;
  base_currency: string;
  valuation: number;
  return_pct: number | null;
  ytd_return_pct: number | null;
};

/** 現在時点の全ファンド成績一覧を返す（レポート添付用） */
export async function getFundsSnapshotForReport(
  supabase: SupabaseClient
): Promise<ReportFundRow[]> {
  const asOfDate = new Date().toISOString().slice(0, 10);

  const { data: funds } = await supabase
    .from("funds")
    .select("id, name, short_name, principal, base_currency, owner_user_id, created_at")
    .order("created_at", { ascending: false });

  if (!funds?.length) return [];

  const fundIds = funds.map((f) => f.id);
  const { data: txRows } = await supabase
    .from("transactions")
    .select("fund_id, security_master_id, type, quantity, price_per_unit, fee, price_currency, settlement_date, payment_base_amount")
    .in("fund_id", fundIds);

  const rowsByFund = new Map<string, typeof txRows>();
  const allSecIds = new Set<string>();
  const costBasisByFund = new Map<string, ReturnType<typeof getCostBasis>>();
  const cashByFund = new Map<string, { jpy: number; usd: number }>();

  for (const fund of funds) {
    const list = (txRows ?? []).filter((t) => t.fund_id === fund.id);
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
    const costBasis = getCostBasis(rows, asOfDate);
    const cash = getCashAt(rows, Number(fund.principal), fund.base_currency, asOfDate);
    costBasisByFund.set(fund.id, costBasis);
    cashByFund.set(fund.id, cash);
    Array.from(costBasis.keys()).forEach((id) => allSecIds.add(id));
  }

  const secIdList = Array.from(allSecIds);
  const { data: securities } =
    secIdList.length > 0
      ? await supabase.from("security_master").select("id, currency").in("id", secIdList)
      : { data: [] as { id: string; currency: string }[] };
  const secCurrencyMap = new Map((securities ?? []).map((s) => [s.id, s.currency]));

  const { data: priceRows } =
    secIdList.length > 0
      ? await supabase
          .from("security_price_snapshot")
          .select("security_master_id, price")
          .eq("snapshot_date", asOfDate)
          .in("security_master_id", secIdList)
      : { data: [] };
  const allPricesMap = new Map((priceRows ?? []).map((p) => [p.security_master_id, Number(p.price)]));

  const { data: fxRow } = await supabase
    .from("fx_snapshot")
    .select("rate")
    .eq("snapshot_date", asOfDate)
    .eq("from_currency", "USD")
    .eq("to_currency", "JPY")
    .maybeSingle();
  const fxRate = fxRow?.rate != null ? Number(fxRow.rate) : 0;

  const valuationByFund = new Map<string, { value: number; returnPct: number | null; ytdReturnPct: number | null }>();

  for (const fund of funds) {
    const costBasis = costBasisByFund.get(fund.id)!;
    const cash = cashByFund.get(fund.id)!;
    const secIds = Array.from(costBasis.keys());
    const pricesMap = new Map(secIds.filter((id) => allPricesMap.has(id)).map((id) => [id, allPricesMap.get(id)!]));
    const fundSecCurrencyMap = new Map(secIds.map((id) => [id, secCurrencyMap.get(id) ?? "JPY"]));
    const allPricesPresent = secIds.length === 0 || secIds.every((id) => pricesMap.has(id));
    const needFx = cash.usd !== 0 || secIds.some((id) => secCurrencyMap.get(id) === "USD");
    if (allPricesPresent && (!needFx || fxRate > 0)) {
      const val = computeValuationAt(
        cash,
        costBasis,
        pricesMap,
        fxRate || 1,
        fund.base_currency as "JPY" | "USD",
        fundSecCurrencyMap,
        Number(fund.principal)
      );
      valuationByFund.set(fund.id, {
        value: val.totalValueBase,
        returnPct: val.totalReturnPct,
        ytdReturnPct: null,
      });
    }
  }

  const uniqueBaseDates = [...new Set(funds.map((f) => getYtdBaseDate(f.created_at)))];
  const baseDateData = new Map<string, { pricesMap: Map<string, number>; fxRate: number }>();
  for (const baseDate of uniqueBaseDates) {
    const { data: basePriceRows } =
      secIdList.length > 0
        ? await supabase
            .from("security_price_snapshot")
            .select("security_master_id, price")
            .eq("snapshot_date", baseDate)
            .in("security_master_id", secIdList)
        : { data: [] };
    const { data: baseFxRow } = await supabase
      .from("fx_snapshot")
      .select("rate")
      .eq("snapshot_date", baseDate)
      .eq("from_currency", "USD")
      .eq("to_currency", "JPY")
      .maybeSingle();
    const pricesMap = new Map((basePriceRows ?? []).map((p) => [p.security_master_id, Number(p.price)]));
    const bFx = baseFxRow?.rate != null ? Number(baseFxRow.rate) : 0;
    baseDateData.set(baseDate, { pricesMap, fxRate: bFx });
  }

  for (const fund of funds) {
    const current = valuationByFund.get(fund.id);
    if (current == null) continue;
    const baseDate = getYtdBaseDate(fund.created_at);
    const baseData = baseDateData.get(baseDate);
    if (!baseData) continue;
    const costBasis = costBasisByFund.get(fund.id)!;
    const cash = cashByFund.get(fund.id)!;
    const secIds = Array.from(costBasis.keys());
    const pricesMap = new Map(secIds.filter((id) => baseData.pricesMap.has(id)).map((id) => [id, baseData.pricesMap.get(id)!]));
    const needFx = cash.usd !== 0 || secIds.some((id) => secCurrencyMap.get(id) === "USD");
    if (secIds.some((id) => !pricesMap.has(id)) || (needFx && baseData.fxRate <= 0)) continue;
    const baseVal = computeValuationAt(
      cash,
      costBasis,
      pricesMap,
      baseData.fxRate || 1,
      fund.base_currency as "JPY" | "USD",
      new Map(secIds.map((id) => [id, secCurrencyMap.get(id) ?? "JPY"])),
      Number(fund.principal)
    );
    const ytdReturnPct =
      baseVal.totalValueBase > 0
        ? (current.value - baseVal.totalValueBase) / baseVal.totalValueBase
        : null;
    valuationByFund.set(fund.id, { ...current, ytdReturnPct });
  }

  return funds.map((f) => {
    const val = valuationByFund.get(f.id);
    return {
      fund_id: f.id,
      fund_name: f.name,
      fund_short_name: (f.short_name && f.short_name.trim()) ? f.short_name.trim() : f.name,
      base_currency: f.base_currency,
      valuation: val?.value ?? 0,
      return_pct: val?.returnPct ?? null,
      ytd_return_pct: val?.ytdReturnPct ?? null,
    };
  });
}
