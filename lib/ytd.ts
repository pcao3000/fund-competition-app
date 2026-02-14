/**
 * 年初来騰落率の基準日を算出する
 * 要件: 当年1月1日 or ファンド開始日の遅い方
 */

/** ファンドの年初来基準日 (YYYY-MM-DD) */
export function getYtdBaseDate(fundCreatedAt: string | null): string {
  const thisYear = new Date().getFullYear();
  const yearStart = `${thisYear}-01-01`;
  if (!fundCreatedAt) return yearStart;
  const created = fundCreatedAt.slice(0, 10);
  return created > yearStart ? created : yearStart;
}
