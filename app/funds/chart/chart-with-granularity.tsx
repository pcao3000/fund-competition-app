"use client";

import { useMemo, useState } from "react";
import { CompareChart, type DataPoint } from "./compare-chart";

type FundSeries = { id: string; name: string };
type Granularity = "day" | "week" | "month";

function aggregate(data: DataPoint[], funds: FundSeries[], gran: Granularity): DataPoint[] {
  if (gran === "day") return data;

  const keyFn = (dateStr: string) => {
    const d = new Date(dateStr + "T12:00:00Z");
    if (gran === "week") {
      const sun = new Date(d);
      sun.setUTCDate(sun.getUTCDate() - sun.getUTCDay());
      return sun.toISOString().slice(0, 10);
    }
    return dateStr.slice(0, 7);
  };

  const byKey = new Map<string, DataPoint[]>();
  for (const row of data) {
    const k = keyFn(row.date);
    const list = byKey.get(k) ?? [];
    list.push(row);
    byKey.set(k, list);
  }

  const out: DataPoint[] = [];
  for (const [, list] of byKey) {
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    const last = sorted[sorted.length - 1];
    const point: DataPoint = { date: last.date };
    for (const f of funds) {
      const v = last[f.id];
      if (v !== undefined) point[f.id] = v;
    }
    out.push(point);
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  return out;
}

export function ChartWithGranularity({
  data,
  funds,
  baseCurrency,
}: {
  data: DataPoint[];
  funds: FundSeries[];
  baseCurrency: string;
}) {
  const [granularity, setGranularity] = useState<Granularity>("day");
  const displayData = useMemo(
    () => aggregate(data, funds, granularity),
    [data, funds, granularity]
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex gap-2 mb-1.5 shrink-0">
        {(["day", "week", "month"] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGranularity(g)}
            className={`px-2.5 py-1 text-xs rounded border ${
              granularity === g
                ? "bg-tv-up text-white border-tv-up"
                : "bg-tv-panel border-tv-border text-tv-text hover:border-tv-border-hover"
            }`}
          >
            {g === "day" ? "日" : g === "week" ? "週" : "月"}
          </button>
        ))}
      </div>
      <div className="flex-1 min-h-0">
        <CompareChart data={displayData} funds={funds} baseCurrency={baseCurrency} />
      </div>
    </div>
  );
}
