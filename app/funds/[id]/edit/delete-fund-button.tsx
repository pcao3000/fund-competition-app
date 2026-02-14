"use client";

import { useState } from "react";

export function DeleteFundButton({
  fundId,
  deleteFund,
}: {
  fundId: string;
  deleteFund: (fundId: string) => Promise<{ error?: string }>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setError(null);
    const result = await deleteFund(fundId);
    if (result.error) {
      setError(result.error);
      setConfirming(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-sm text-tv-down hover:text-tv-down-hover"
      >
        ファンドを削除する
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm text-tv-muted">
        本当に削除しますか？ファンドのデータがすべて消えます。
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleDelete}
          className="rounded bg-tv-down px-3 py-1.5 text-sm text-white hover:bg-tv-down-hover"
        >
          削除する
        </button>
        <button
          type="button"
          onClick={() => { setConfirming(false); setError(null); }}
          className="tv-btn-ghost"
        >
          キャンセル
        </button>
      </div>
      {error && <p className="text-sm text-tv-down">{error}</p>}
    </div>
  );
}
