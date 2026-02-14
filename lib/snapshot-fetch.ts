import YahooFinance from "yahoo-finance2";
import { createAdminClient } from "@/lib/supabase/admin";

const FX_SYMBOL = "USDJPY=X";
const yf = new YahooFinance();

function toYahooSymbol(symbol: string, currency: string): string {
  const s = symbol.trim();
  if (currency === "JPY" && /^\d{4}$/.test(s)) return `${s}.T`;
  return s;
}

export type SnapshotResult = {
  date: string;
  prices: number;
  errors: number;
  fx: boolean;
};

type QuoteLike = { date?: Date; close?: number | null };

/** 対象日以前で最も新しい終値を採用 */
function pickCloseOnOrBefore(quotes: QuoteLike[], dateStr: string): number | undefined {
  const targetEnd = new Date(dateStr + "T23:59:59.999Z").getTime();
  const withClose = quotes.filter((q) => q.date != null && q.close != null && q.close >= 0);
  const onOrBefore = withClose.filter((q) => new Date(q.date!).getTime() <= targetEnd);
  if (onOrBefore.length === 0) return withClose[0]?.close ?? undefined;
  onOrBefore.sort((a, b) => new Date(b.date!).getTime() - new Date(a.date!).getTime());
  const c = onOrBefore[0].close;
  return c != null ? c : undefined;
}

/** 指定日の終値: まず UTC 日付が一致する足を採用し、なければ対象日以前の最新終値 */
function pickCloseForDate(quotes: QuoteLike[], dateStr: string): number | undefined {
  const withClose = quotes.filter((q) => q.date != null && q.close != null && q.close >= 0);
  const exact = withClose.find((q) => new Date(q.date!).toISOString().slice(0, 10) === dateStr);
  if (exact?.close != null && exact.close >= 0) return exact.close;
  return pickCloseOnOrBefore(quotes, dateStr);
}

/** 指定日 YYYY-MM-DD の株価・為替を取得し DB に保存する */
export async function fetchAndSaveSnapshot(dateStr: string): Promise<SnapshotResult> {
  const targetDate = new Date(dateStr + "T12:00:00Z");
  const supabase = createAdminClient();

  const { data: securities } = await supabase
    .from("security_master")
    .select("id, symbol, currency");
  if (!securities?.length) {
    return { date: dateStr, prices: 0, errors: 0, fx: false };
  }

  const period1 = new Date(targetDate);
  period1.setUTCDate(period1.getUTCDate() - 5);
  period1.setUTCHours(0, 0, 0, 0);
  const period2 = new Date(targetDate);
  period2.setUTCDate(period2.getUTCDate() + 2);
  period2.setUTCHours(0, 0, 0, 0);

  const results: { id: string; symbol: string; price: number }[] = [];

  for (const sec of securities) {
    const yahooSymbol = toYahooSymbol(sec.symbol, sec.currency);
    try {
      const chart = await yf.chart(yahooSymbol, {
        period1: period1.toISOString().slice(0, 10),
        period2: period2.toISOString().slice(0, 10),
        interval: "1d",
      });
      const quotes = chart.quotes ?? [];
      const close = pickCloseForDate(quotes, dateStr);
      if (close != null && close >= 0) {
        results.push({ id: sec.id, symbol: sec.symbol, price: close });
      }
    } catch {
      // skip
    }
  }

  for (const r of results) {
    await supabase.from("security_price_snapshot").upsert(
      {
        security_master_id: r.id,
        snapshot_date: dateStr,
        price: r.price,
        source: "api",
      },
      { onConflict: "security_master_id,snapshot_date" }
    );
  }

  let fxRate: number | null = null;
  try {
    const fxChart = await yf.chart(FX_SYMBOL, {
      period1: period1.toISOString().slice(0, 10),
      period2: period2.toISOString().slice(0, 10),
      interval: "1d",
    });
    const fxQuotes = fxChart.quotes ?? [];
    const close = pickCloseForDate(fxQuotes, dateStr);
    if (close != null && close > 0) {
      fxRate = close;
      await supabase.from("fx_snapshot").upsert(
        {
          snapshot_date: dateStr,
          from_currency: "USD",
          to_currency: "JPY",
          rate: close,
        },
        { onConflict: "snapshot_date,from_currency,to_currency" }
      );
    }
  } catch {
    // skip
  }

  return {
    date: dateStr,
    prices: results.length,
    errors: securities.length - results.length,
    fx: fxRate != null,
  };
}
