"use client";

import { useEffect, useState } from "react";
import { ChartWithGranularity } from "./chart-with-granularity";

type ChartDataPoint = { date: string; [fundId: string]: string | number | null };
type ChartFund = { id: string; name: string };

const BASE_CURRENCY = "JPY";

export function ChartClient() {
  const [data, setData] = useState<ChartDataPoint[] | null>(null);
  const [funds, setFunds] = useState<ChartFund[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/funds/chart-data")
      .then((res) => {
        if (!res.ok) throw new Error(res.status === 401 ? "認証が必要です" : "取得に失敗しました");
        return res.json();
      })
      .then((json: { data: ChartDataPoint[]; funds: ChartFund[] }) => {
        if (!cancelled) {
          setData(json.data ?? []);
          setFunds(json.funds ?? []);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <p className="text-sm text-tv-down py-6">
        {error}
      </p>
    );
  }

  if (data === null) {
    return (
      <div className="py-12 text-center text-sm text-tv-muted">
        チャート情報を読み込んでいます…
      </div>
    );
  }

  if (data.length === 0 || funds.length === 0) {
    return (
      <p className="text-sm text-tv-muted py-6 text-center">
        表示できるデータがありません。
      </p>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <ChartWithGranularity
        data={data}
        funds={funds}
        baseCurrency={BASE_CURRENCY}
      />
    </div>
  );
}
