"use client";

import { useEffect, useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { addTransaction, createSecurity } from "@/app/funds/actions";

type Security = { id: string; symbol: string; name_ja: string | null; currency: string };

type TransactionState = { error?: string; success?: boolean };
type SecurityState = { error?: string; id?: string };

export function NewTransactionClient({
  fundId,
  txType,
  baseCurrency,
  securities,
}: {
  fundId: string;
  txType: "buy" | "sell";
  baseCurrency: string;
  securities: Security[];
}) {
  const router = useRouter();
  const [defaultSelectedId, setDefaultSelectedId] = useState<string | null>(null);
  const [selectedSecurityId, setSelectedSecurityId] = useState<string>("");

  const selectedSecurity = securities.find((s) => s.id === selectedSecurityId);
  const priceUnit = selectedSecurity?.currency === "USD" ? "ドル" : "円";

  const actionWithFundId = (prev: TransactionState | null, formData: FormData) =>
    addTransaction(fundId, formData);
  const [txState, txFormAction] = useActionState(actionWithFundId, null);
  const [secState, secFormAction] = useActionState(createSecurity, null);

  useEffect(() => {
    if (txState?.success) {
      router.push(`/funds/${fundId}`);
    }
  }, [txState?.success, fundId, router]);

  useEffect(() => {
    if (secState?.id) {
      setDefaultSelectedId(secState.id);
      setSelectedSecurityId(secState.id);
      router.refresh();
    }
  }, [secState?.id, router]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="mt-6 space-y-8">
      {/* 銘柄を追加（折りたたみ的） */}
      <details className="rounded-lg border border-tv-border bg-tv-panel">
        <summary className="px-4 py-3 text-sm font-medium text-tv-muted cursor-pointer list-none">
          + 新しい銘柄を追加
        </summary>
        <div className="px-4 pb-4 pt-1 border-t border-tv-border">
          <form action={secFormAction} className="space-y-3">
            <div>
              <label htmlFor="symbol" className="block text-xs font-medium text-tv-muted mb-1">
                シンボル（必須）
              </label>
              <input
                id="symbol"
                name="symbol"
                type="text"
                required
                placeholder="例: 7203, AAPL"
                className="tv-input w-full"
              />
            </div>
            <div>
              <label htmlFor="name_ja" className="block text-xs font-medium text-tv-muted mb-1">
                銘柄名（任意）
              </label>
              <input
                id="name_ja"
                name="name_ja"
                type="text"
                placeholder="例: トヨタ、Apple Inc."
                className="tv-input w-full"
              />
            </div>
            <div>
              <label htmlFor="security_type" className="block text-xs font-medium text-tv-muted mb-1">
                種別
              </label>
              <select id="security_type" name="security_type" className="tv-input w-full">
                <option value="domestic_stock">国内株</option>
                <option value="foreign_stock">外国株</option>
                <option value="etf">ETF</option>
                <option value="fund">投信</option>
              </select>
            </div>
            <div>
              <label htmlFor="currency" className="block text-xs font-medium text-tv-muted mb-1">
                通貨
              </label>
              <select id="currency" name="currency" className="tv-input w-full">
                <option value="JPY">円（JPY）</option>
                <option value="USD">ドル（USD）</option>
              </select>
            </div>
            {secState?.error && (
              <p className="text-sm text-tv-down" role="alert">
                {secState.error}
              </p>
            )}
            {secState?.id && (
              <p className="text-sm text-tv-up">銘柄を追加しました。下の一覧から選択してください。</p>
            )}
            <button type="submit" className="tv-btn-primary">
              銘柄を追加
            </button>
          </form>
        </div>
      </details>

      {/* 取引入力 */}
      <form action={txFormAction} className="space-y-4">
        <input type="hidden" name="type" value={txType} />

        <div>
          <label htmlFor="security_master_id" className="block text-xs font-medium text-tv-muted mb-1.5">
            銘柄
          </label>
          <select
            id="security_master_id"
            name="security_master_id"
            required
            className="tv-input w-full"
            key={defaultSelectedId ?? "initial"}
            value={selectedSecurityId || defaultSelectedId || ""}
            onChange={(e) => setSelectedSecurityId(e.target.value)}
          >
            <option value="">選択してください</option>
            {securities.map((s) => (
              <option key={s.id} value={s.id}>
                {s.symbol} {s.name_ja ? `（${s.name_ja}）` : ""} — {s.currency === "USD" ? "ドル建て" : "円建て"}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-tv-muted">
            日本株は円、米国株はドル建てです。約定単価・手数料の単位がこれで決まります。
          </p>
        </div>

        <div>
          <label htmlFor="quantity" className="block text-xs font-medium text-tv-muted mb-1.5">
            数量
          </label>
          <input
            id="quantity"
            name="quantity"
            type="number"
            required
            min={0.0001}
            step="any"
            placeholder="例: 100"
            className="tv-input w-full"
          />
        </div>

        <div>
          <label htmlFor="price_per_unit" className="block text-xs font-medium text-tv-muted mb-1.5">
            約定単価（{selectedSecurity ? priceUnit : "銘柄を選ぶと表示" }）
          </label>
          <input
            id="price_per_unit"
            name="price_per_unit"
            type="number"
            required
            min={0}
            step="any"
            placeholder={priceUnit === "ドル" ? "例: 165" : "例: 2500"}
            className="tv-input w-full"
          />
          {selectedSecurity && (
            <p className="mt-1 text-xs text-tv-muted">
              {priceUnit === "ドル" ? "1株あたりのドル建て価格。" : "1株あたりの円建て価格。"}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="fee" className="block text-xs font-medium text-tv-muted mb-1.5">
            手数料（{selectedSecurity ? priceUnit : "約定単価と同じ" }・0でも可）
          </label>
          <input
            id="fee"
            name="fee"
            type="number"
            min={0}
            step="any"
            defaultValue={0}
            className="tv-input w-full"
          />
          {selectedSecurity && (
            <p className="mt-1 text-xs text-tv-muted">
              約定単価と同じ通貨で入力。領収書の手数料をそのまま。
            </p>
          )}
        </div>

        {baseCurrency === "JPY" && txType === "buy" && selectedSecurity?.currency === "USD" && (
          <div>
            <label htmlFor="settlement_fx_rate" className="block text-xs font-medium text-tv-muted mb-1.5">
              約定日の為替レート（1 USD = ? 円）
            </label>
            <input
              id="settlement_fx_rate"
              name="settlement_fx_rate"
              type="number"
              required
              min={0}
              step="any"
              placeholder="例: 151.52"
              className="tv-input w-full"
            />
            <p className="mt-1 text-xs text-tv-muted">
              （約定単価×数量＋手数料）× 為替レートで取得金額を自動計算します。
            </p>
          </div>
        )}

        <div>
          <label htmlFor="settlement_date" className="block text-xs font-medium text-tv-muted mb-1.5">
            約定日
          </label>
          <input
            id="settlement_date"
            name="settlement_date"
            type="date"
            required
            defaultValue={today}
            className="tv-input w-full"
          />
        </div>

        <div>
          <label htmlFor="comment" className="block text-xs font-medium text-tv-muted mb-1.5">
            コメント（任意）
          </label>
          <input
            id="comment"
            name="comment"
            type="text"
            placeholder="例: 底値圏で追加"
            className="tv-input w-full"
          />
        </div>

        {txState?.error && (
          <p className="text-sm text-tv-down" role="alert">
            {txState.error}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" className="tv-btn-primary flex-1">
            {txType === "buy" ? "購入を登録" : "売却を登録"}
          </button>
          <Link href={`/funds/${fundId}`} className="tv-btn-ghost flex-1 text-center">
            キャンセル
          </Link>
        </div>
      </form>
    </div>
  );
}
