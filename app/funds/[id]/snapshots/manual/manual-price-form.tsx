"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { saveManualPrice } from "@/app/funds/actions";

export function ManualPriceForm({
  fundId,
  securityId,
  securityLabel,
  currency,
  snapshotDate,
}: {
  fundId: string;
  securityId: string;
  securityLabel: string;
  currency: string;
  snapshotDate: string;
}) {
  const router = useRouter();
  const action = (_prev: { error?: string; success?: boolean } | null, fd: FormData) =>
    saveManualPrice(fundId, securityId, snapshotDate, Number(fd.get("price")));
  const [state, formAction] = useActionState(action, null);

  if (state?.success) {
    router.refresh();
  }

  return (
    <form action={formAction} className="rounded-lg border border-tv-border bg-tv-panel p-4">
      <p className="text-sm font-medium text-tv-text mb-2">{securityLabel}</p>
      <p className="text-xs text-tv-muted mb-2">
        {snapshotDate} の時価（{currency === "USD" ? "ドル" : "円"}）
      </p>
      <div className="flex gap-2 items-end">
        <input
          type="number"
          name="price"
          min={0}
          step="any"
          required
          placeholder={currency === "USD" ? "例: 165" : "例: 2500"}
          className="tv-input flex-1"
        />
        <button type="submit" className="tv-btn-primary">
          保存
        </button>
      </div>
      {state?.error && <p className="mt-2 text-sm text-tv-down">{state.error}</p>}
      {state?.success && <p className="mt-2 text-sm text-tv-up">保存しました。</p>}
    </form>
  );
}
