"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const today = () => new Date().toISOString().slice(0, 10);

export function RefreshValuationButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClick = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/snapshots?date=${today()}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "取得に失敗しました");
        return;
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "取得に失敗しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="rounded border border-tv-border bg-tv-panel px-3 py-2 text-sm font-medium text-tv-text hover:bg-tv-panel-hover disabled:opacity-60"
      >
        {loading ? "更新中…" : "評価額を更新"}
      </button>
      {error && <p className="mt-1 text-xs text-tv-down">{error}</p>}
    </div>
  );
}
