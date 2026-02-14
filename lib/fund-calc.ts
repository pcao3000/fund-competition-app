/**
 * 取引履歴から任意の日付時点の保有・現金を算出する
 */

export type TransactionRow = {
  security_master_id: string;
  type: "buy" | "sell";
  quantity: number;
  price_per_unit: number;
  fee: number;
  price_currency: string;
  settlement_date: string;
  /** ファンドの base_currency で支払った合計額（円建てファンドがドル建て購入した場合の支払円額など）。あるときは現金をこの金額で控除する。 */
  payment_base_amount?: number | null;
};

/** 日付 D 時点の銘柄別保有数量 */
export function getHoldingsAt(
  transactions: TransactionRow[],
  asOfDate: string
): Map<string, number> {
  const map = new Map<string, number>();
  for (const t of transactions) {
    if (t.settlement_date > asOfDate) continue;
    const q = Number(t.quantity);
    const current = map.get(t.security_master_id) ?? 0;
    if (t.type === "buy") {
      map.set(t.security_master_id, current + q);
    } else {
      map.set(t.security_master_id, current - q);
    }
  }
  return map;
}

/** 日付 D 時点の現金残高（円換算は呼び出し元で行う。ここでは price_currency ごとの合計） */
export function getCashAt(
  transactions: TransactionRow[],
  principal: number,
  baseCurrency: string,
  asOfDate: string
): { jpy: number; usd: number } {
  let jpy = baseCurrency === "JPY" ? principal : 0;
  let usd = baseCurrency === "USD" ? principal : 0;
  for (const t of transactions) {
    if (t.settlement_date > asOfDate) continue;
    const amount = Number(t.price_per_unit) * Number(t.quantity);
    const fee = Number(t.fee);
    const payBase = t.payment_base_amount != null ? Number(t.payment_base_amount) : null;
    if (t.type === "buy") {
      if (payBase != null) {
        if (baseCurrency === "JPY") jpy -= payBase;
        else usd -= payBase;
      } else {
        if (t.price_currency === "JPY") jpy -= amount + fee;
        else usd -= amount + fee;
      }
    } else {
      if (t.price_currency === "JPY") jpy += amount - fee;
      else usd += amount - fee;
    }
  }
  return { jpy, usd };
}

export type CostBasisRow = {
  quantity: number;
  totalCost: number;
  totalFee: number;
  avgPrice: number;
  /** 円建てファンドがドル建て購入した場合の支払円額の合計。あるときは取得金額を円で表示する。 */
  totalPaymentBase: number;
};

/** 銘柄ごとの平均取得単価・取得額（手数料込）・保有数量（buy のみで計算） */
export function getCostBasis(
  transactions: TransactionRow[],
  asOfDate: string
): Map<string, CostBasisRow> {
  const bySecurity = new Map<
    string,
    { buyQty: number; buyCost: number; buyFee: number; buyPaymentBase: number; sellQty: number }
  >();
  for (const t of transactions) {
    if (t.settlement_date > asOfDate) continue;
    const q = Number(t.quantity);
    const amount = Number(t.price_per_unit) * q;
    const fee = Number(t.fee);
    const payBase = t.payment_base_amount != null ? Number(t.payment_base_amount) : 0;
    const cur = bySecurity.get(t.security_master_id) ?? {
      buyQty: 0,
      buyCost: 0,
      buyFee: 0,
      buyPaymentBase: 0,
      sellQty: 0,
    };
    if (t.type === "buy") {
      cur.buyQty += q;
      cur.buyCost += amount;
      cur.buyFee += fee;
      cur.buyPaymentBase += payBase;
    } else {
      cur.sellQty += q;
    }
    bySecurity.set(t.security_master_id, cur);
  }
  const result = new Map<string, CostBasisRow>();
  for (const [secId, v] of bySecurity) {
    const quantity = v.buyQty - v.sellQty;
    if (quantity <= 0) continue;
    const totalCost = v.buyCost;
    const totalFee = v.buyFee;
    const avgPrice = v.buyQty > 0 ? totalCost / v.buyQty : 0;
    result.set(secId, {
      quantity,
      totalCost,
      totalFee,
      avgPrice,
      totalPaymentBase: v.buyPaymentBase,
    });
  }
  return result;
}
