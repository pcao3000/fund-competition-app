/**
 * 日付 D 時点の評価額・騰落率をスナップショットから算出する
 */

import type { CostBasisRow } from "./fund-calc";

export type PositionValuation = {
  securityId: string;
  quantity: number;
  /** 取得額（表示用：円建てで買っていれば円、そうでなければ銘柄通貨） */
  costInBase: number;
  /** 評価額（base 通貨換算） */
  valueInBase: number;
  /** 騰落率 0-1 (10% = 0.1)。取得額が0のときは null */
  returnPct: number | null;
  /** 銘柄通貨 */
  currency: string;
};

export type ValuationResult = {
  /** 評価額（ファンドの base 通貨） */
  totalValueBase: number;
  /** 現金（円） */
  cashJpy: number;
  /** 現金（ドル） */
  cashUsd: number;
  /** USD/JPY レート（1 USD = x JPY）。無い日は 0 で呼ばない想定 */
  fxRateUsdJpy: number;
  /** 銘柄別の評価・騰落率 */
  positions: PositionValuation[];
  /** 基準日（元手）からの騰落率。principal が 0 のときは null */
  totalReturnPct: number | null;
};

/**
 * 日付 D 時点の評価額を計算する。
 * pricesMap: 銘柄ID -> 1株あたりの時価（銘柄の通貨）
 * fxRateUsdJpy: その日の 1 USD = ? JPY（無い場合は 0 を渡さず呼び出し側で補完）
 */
export function computeValuationAt(
  cash: { jpy: number; usd: number },
  costBasis: Map<string, CostBasisRow>,
  pricesMap: Map<string, number>,
  fxRateUsdJpy: number,
  baseCurrency: "JPY" | "USD",
  secCurrencyMap: Map<string, string>,
  principal: number
): ValuationResult {
  const positions: PositionValuation[] = [];
  let totalValueJpy = cash.jpy + cash.usd * (fxRateUsdJpy || 0);

  for (const [secId, row] of costBasis) {
    const price = pricesMap.get(secId);
    const currency = secCurrencyMap.get(secId) || "JPY";
    if (price == null || price <= 0) continue;

    const valueInSecCurrency = row.quantity * price;
    const valueInJpy =
      currency === "USD" ? valueInSecCurrency * (fxRateUsdJpy || 0) : valueInSecCurrency;
    totalValueJpy += valueInJpy;

    const costInBase =
      row.totalPaymentBase > 0
        ? row.totalPaymentBase
        : currency === "USD"
          ? (row.totalCost + row.totalFee) * (fxRateUsdJpy || 0)
          : row.totalCost + row.totalFee;
    const valueInBase = baseCurrency === "JPY" ? valueInJpy : valueInJpy / (fxRateUsdJpy || 1);
    const returnPct =
      costInBase > 0 ? (valueInBase - costInBase) / costInBase : null;

    positions.push({
      securityId: secId,
      quantity: row.quantity,
      costInBase,
      valueInBase,
      returnPct,
      currency,
    });
  }

  const totalValueBase =
    baseCurrency === "JPY" ? totalValueJpy : totalValueJpy / (fxRateUsdJpy || 1);
  const totalReturnPct =
    principal > 0 ? (totalValueBase - principal) / principal : null;

  return {
    totalValueBase,
    cashJpy: cash.jpy,
    cashUsd: cash.usd,
    fxRateUsdJpy,
    positions,
    totalReturnPct,
  };
}
