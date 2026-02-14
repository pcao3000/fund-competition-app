/** 通貨付きで整数表示（小数点なし） */
export function formatPrincipalInt(n: number, currency: string): string {
  const v = Math.round(n);
  return currency === "JPY" ? `¥${v.toLocaleString()}` : `$${v.toLocaleString()}`;
}

/** 騰落率を小数点2桁％で表示（プラスは +5.00%、マイナスは -3.00%）。null は "—" */
export function formatPct(pct: number | null): string {
  if (pct == null) return "—";
  const v = (pct * 100).toFixed(2);
  const n = Number(v);
  return n >= 0 ? `+${v}%` : `${v}%`;
}
