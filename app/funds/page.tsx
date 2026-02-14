import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCostBasis, getCashAt } from "@/lib/fund-calc";
import { computeValuationAt } from "@/lib/valuation";
import { getYtdBaseDate } from "@/lib/ytd";
import { formatPrincipalInt, formatPct } from "@/lib/format";
import { RefreshValuationButton } from "./refresh-valuation-button";

export default async function FundsListPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: funds } = await supabase
    .from("funds")
    .select("id, name, short_name, principal, base_currency, owner_user_id, created_at")
    .order("created_at", { ascending: false });

  const ownerIds = [...new Set((funds ?? []).map((f) => f.owner_user_id))];
  const { data: profiles } =
    ownerIds.length > 0
      ? await supabase.from("profiles").select("id, display_name").in("id", ownerIds)
      : { data: [] as { id: string; display_name: string | null }[] };
  const ownerNameMap = new Map((profiles ?? []).map((p) => [p.id, p.display_name ?? undefined]));

  const asOfDate = new Date().toISOString().slice(0, 10);
  const fundIds = funds?.map((f) => f.id) ?? [];
  const valuationByFund = new Map<string, { value: number; returnPct: number | null; ytdReturnPct: number | null }>();

  if (fundIds.length > 0) {
    const { data: txRows } = await supabase
      .from("transactions")
      .select("fund_id, security_master_id, type, quantity, price_per_unit, fee, price_currency, settlement_date, payment_base_amount")
      .in("fund_id", fundIds);

    const rowsByFund = new Map<string, typeof txRows>();
    for (const t of txRows ?? []) {
      const list = rowsByFund.get(t.fund_id) ?? [];
      list.push(t);
      rowsByFund.set(t.fund_id, list);
    }

    const allSecIds = new Set<string>();
    const fundSecIds = new Map<string, string[]>();
    const costBasisByFund = new Map<string, ReturnType<typeof getCostBasis>>();
    const cashByFund = new Map<string, { jpy: number; usd: number }>();

    for (const fund of funds ?? []) {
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
      const costBasis = getCostBasis(rows, asOfDate);
      const cash = getCashAt(rows, Number(fund.principal), fund.base_currency, asOfDate);
      costBasisByFund.set(fund.id, costBasis);
      cashByFund.set(fund.id, cash);
      const secIds = Array.from(costBasis.keys());
      fundSecIds.set(fund.id, secIds);
      secIds.forEach((id) => allSecIds.add(id));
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

    for (const fund of funds ?? []) {
      const costBasis = costBasisByFund.get(fund.id)!;
      const cash = cashByFund.get(fund.id)!;
      const secIds = fundSecIds.get(fund.id) ?? [];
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

    const minBaseDate = (funds ?? []).reduce(
      (a, f) => (getYtdBaseDate(f.created_at) < a ? getYtdBaseDate(f.created_at) : a),
      "9999-12-31"
    );
    const { data: availFxDates } = await supabase
      .from("fx_snapshot")
      .select("snapshot_date")
      .gte("snapshot_date", minBaseDate)
      .lte("snapshot_date", asOfDate)
      .order("snapshot_date", { ascending: true });
    const sortedAvailDates = [...new Set((availFxDates ?? []).map((r) => r.snapshot_date))];

    const uniqueEffectiveBaseDates = new Set<string>();
    for (const fund of funds ?? []) {
      const baseDate = getYtdBaseDate(fund.created_at);
      const firstAvail = sortedAvailDates.find((d) => d >= baseDate);
      if (firstAvail) uniqueEffectiveBaseDates.add(firstAvail);
    }
    const baseDateData = new Map<string, { pricesMap: Map<string, number>; fxRate: number }>();
    for (const baseDate of uniqueEffectiveBaseDates) {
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
      const fxRate = baseFxRow?.rate != null ? Number(baseFxRow.rate) : 0;
      baseDateData.set(baseDate, { pricesMap, fxRate });
    }

    const fundCreatedDates = new Map((funds ?? []).map((f) => [f.id, f.created_at?.slice(0, 10) ?? ""]));
    for (const fund of funds ?? []) {
      const current = valuationByFund.get(fund.id);
      if (current == null) continue;
      const baseDate = getYtdBaseDate(fund.created_at);
      const createdDate = fundCreatedDates.get(fund.id) ?? "";
      if (baseDate === createdDate) {
        valuationByFund.set(fund.id, { ...current, ytdReturnPct: current.returnPct });
        continue;
      }
      const effectiveBaseDate = sortedAvailDates.find((d) => d >= baseDate);
      if (!effectiveBaseDate) continue;
      const baseData = baseDateData.get(effectiveBaseDate);
      if (!baseData) continue;
      const costBasis = costBasisByFund.get(fund.id)!;
      const cash = cashByFund.get(fund.id)!;
      const secIds = fundSecIds.get(fund.id) ?? [];
      const pricesMap = new Map(secIds.filter((id) => baseData.pricesMap.has(id)).map((id) => [id, baseData.pricesMap.get(id)!]));
      const allPresent = secIds.length === 0 || secIds.every((id) => pricesMap.has(id));
      const needFx = cash.usd !== 0 || secIds.some((id) => secCurrencyMap.get(id) === "USD");
      if (!allPresent || (needFx && baseData.fxRate <= 0)) continue;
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
  }

  const pctClass = (pct: number | null) =>
    pct == null ? "text-tv-muted" : pct >= 0 ? "text-tv-up" : "text-tv-down";

  type FundRow = NonNullable<typeof funds>[number];
  const FundCard = ({
    f,
    baseCurrency,
  }: {
    f: FundRow;
    baseCurrency: string;
  }) => {
    const val = valuationByFund.get(f.id);
    const ytdPct = val?.ytdReturnPct ?? null;
    const itdPct = val?.returnPct ?? null;
    const ownerName = ownerNameMap.get(f.owner_user_id);
    return (
      <Link
        href={`/funds/${f.id}`}
        className="flex items-center justify-between gap-2 rounded-lg border border-tv-border bg-tv-panel px-2.5 py-1.5 hover:border-tv-border-hover"
      >
        <div className="min-w-0 flex-1">
          <span className="font-medium text-tv-text text-sm">{(f.short_name && f.short_name.trim()) ? f.short_name.trim() : f.name}</span>
          <span className="block text-xs text-tv-muted truncate">
            {f.name} | {ownerName ?? "—"}
          </span>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-sm font-medium text-tv-text tabular-nums">
            {val ? formatPrincipalInt(val.value, baseCurrency) : "—"}
          </div>
          <div className="flex justify-end gap-3 text-xs mt-0.5">
            <span className="text-tv-muted">YTD</span>
            <span className={`w-14 text-right tabular-nums ${pctClass(ytdPct)}`}>{formatPct(ytdPct)}</span>
            <span className="text-tv-muted">ITD</span>
            <span className={`w-14 text-right tabular-nums ${pctClass(itdPct)}`}>{formatPct(itdPct)}</span>
          </div>
        </div>
      </Link>
    );
  };

  return (
    <main className="min-h-screen flex flex-col p-4 pb-20">
      <div className="max-w-lg mx-auto w-full">
        <header className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-tv-text">
            ファンドリスト
          </h1>
          <div className="flex items-center gap-2">
            <RefreshValuationButton />
            <Link
              href="/funds/new"
              className="rounded bg-tv-up px-3 py-2 text-sm font-medium text-white hover:bg-tv-up-hover"
            >
              ＋ 新規
            </Link>
          </div>
        </header>

        <ul className="mt-3 space-y-1">
          {(funds ?? []).map((f) => (
            <li key={f.id}>
              <FundCard f={f} baseCurrency={f.base_currency} />
            </li>
          ))}
        </ul>

        {funds?.length === 0 && (
          <p className="mt-8 text-center text-sm text-tv-muted">
            ファンドがありません。新規作成してください。
          </p>
        )}
      </div>
    </main>
  );
}
