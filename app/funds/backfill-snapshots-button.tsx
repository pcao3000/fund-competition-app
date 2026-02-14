"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function BackfillSnapshotsButton({
  startDate,
  endDate,
}: {
  startDate: string;
  endDate: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const run = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(
        `/api/snapshots/backfill?start=${encodeURIComponent(startDate)}&end=${encodeURIComponent(endDate)}`
      );
      const json = await res.json();
      if (!res.ok) {
        setMessage(json.error ?? "取得に失敗しました");
        return;
      }
      setMessage(`${json.filled}日分のスナップショットを取得しました。`);
      router.refresh();
    } catch (e) {
      setMessage("エラーが発生しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <button
        type="button"
        onClick={run}
        disabled={loading}
        className="text-sm px-3 py-1.5 rounded border border-tv-border bg-tv-panel text-tv-text hover:border-tv-border-hover disabled:opacity-50"
      >
        {loading ? "取得中…" : "過去データを取得"}
      </button>
      {message && <span className="text-xs text-tv-muted">{message}</span>}
    </div>
  );
}
