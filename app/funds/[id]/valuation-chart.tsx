"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const COLORS = ["#2962ff", "#26a69a", "#ff9800", "#ab47bc", "#ef5350", "#66bb6a"];

type DataPoint = { date: string; total: number; [key: string]: string | number };
type SeriesItem = { id: string; name: string };

export function ValuationChart({
  data,
  series,
  baseCurrency,
}: {
  data: DataPoint[];
  series: SeriesItem[];
  baseCurrency: string;
}) {
  if (data.length === 0) {
    return (
      <p className="text-sm text-tv-muted py-8 text-center">
        スナップショットがまだありません。
      </p>
    );
  }

  const formatValue = (v: number) =>
    baseCurrency === "JPY" ? `¥${Math.round(v).toLocaleString()}` : `$${Math.round(v).toLocaleString()}`;

  return (
    <div className="w-full h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2e39" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: "#787b86" }}
            tickFormatter={(v) => v.slice(5)}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#787b86" }}
            tickFormatter={(v) => formatValue(v)}
            domain={["auto", "auto"]}
          />
          <Tooltip
            contentStyle={{ backgroundColor: "#1e222d", border: "1px solid #2a2e39" }}
            labelStyle={{ color: "#787b86" }}
            formatter={(value: number | undefined, name?: string) => {
              const label = series.find((s) => s.id === name)?.name ?? name;
              return [value != null ? formatValue(value) : "—", label];
            }}
            labelFormatter={(label) => label}
          />
          <Legend wrapperStyle={{ fontSize: 10 }} formatter={(id) => series.find((s) => s.id === id)?.name ?? id} />
          {series.map((s, i) => (
            <Line
              key={s.id}
              type="linear"
              dataKey={s.id}
              name={s.id}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={s.id === "total" ? 2.5 : 1.5}
              dot={false}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
