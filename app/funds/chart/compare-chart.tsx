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
  ReferenceLine,
} from "recharts";

const REFERENCE_Y = 100000; // 10万の基準線

const COLORS = ["#2962ff", "#26a69a", "#ff9800", "#ab47bc", "#ef5350", "#66bb6a"];

// データの実範囲に合わせてY軸の domain と ticks を算出（変化がわかりやすいように都度調整）
function buildYAxisDomainAndTicks(
  data: DataPoint[],
  fundIds: string[]
): { domain: [number, number]; ticks: number[] } {
  let dataMin = Infinity;
  let dataMax = -Infinity;
  for (const row of data) {
    for (const id of fundIds) {
      const v = row[id];
      if (typeof v === "number" && Number.isFinite(v)) {
        if (v < dataMin) dataMin = v;
        if (v > dataMax) dataMax = v;
      }
    }
  }
  if (dataMin === Infinity) dataMin = REFERENCE_Y;
  if (dataMax === -Infinity) dataMax = REFERENCE_Y;

  const range = Math.max(dataMax - dataMin, 5000);
  const padding = range * 0.08;
  let low = dataMin - padding;
  let high = dataMax + padding;
  if (REFERENCE_Y >= low && REFERENCE_Y <= high) {
    low = Math.min(low, REFERENCE_Y - range * 0.1);
    high = Math.max(high, REFERENCE_Y + range * 0.1);
  }

  const steps = [5000, 10000, 20000, 50000, 100000];
  const step = steps.find((s) => (high - low) / s <= 10) ?? 100000;
  const niceMin = Math.floor(low / step) * step;
  const niceMax = Math.ceil(high / step) * step;
  const domainMin = Math.max(0, niceMin);
  const domainMax = niceMax;

  const ticks: number[] = [];
  for (let y = domainMin; y <= domainMax; y += step) {
    ticks.push(y);
  }
  if (ticks.length === 0) ticks.push(domainMin, domainMax);
  if (REFERENCE_Y >= domainMin && REFERENCE_Y <= domainMax && !ticks.includes(REFERENCE_Y)) {
    ticks.push(REFERENCE_Y);
    ticks.sort((a, b) => a - b);
  }

  return { domain: [domainMin, domainMax], ticks };
}

type FundSeries = { id: string; name: string };
export type DataPoint = { date: string; [fundId: string]: string | number | null };

export function CompareChart({
  data,
  funds,
  baseCurrency,
}: {
  data: DataPoint[];
  funds: FundSeries[];
  baseCurrency: string;
}) {
  if (data.length === 0 || funds.length === 0) {
    return (
      <p className="text-sm text-tv-muted py-8 text-center">
        表示できるデータがありません。
      </p>
    );
  }

  const formatValue = (v: number) =>
    baseCurrency === "JPY" ? `¥${Math.round(v).toLocaleString()}` : `$${Math.round(v).toLocaleString()}`;

  const fundIds = funds.map((f) => f.id);
  const { domain: yDomain, ticks: yTicks } = buildYAxisDomainAndTicks(data, fundIds);

  return (
    <div className="w-full h-full min-h-0" style={{ minHeight: "200px" }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2e39" />
          {REFERENCE_Y >= yDomain[0] && REFERENCE_Y <= yDomain[1] && (
            <ReferenceLine y={REFERENCE_Y} stroke="#2a2e39" strokeDasharray="3 3" />
          )}
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: "#787b86" }}
            tickFormatter={(v) => v.slice(5)}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#787b86" }}
            tickFormatter={(v) => formatValue(v)}
            domain={yDomain}
            ticks={yTicks}
          />
          <Tooltip
            contentStyle={{ backgroundColor: "#1e222d", border: "1px solid #2a2e39" }}
            labelStyle={{ color: "#787b86" }}
            labelFormatter={(label) => label}
            formatter={(value: number | undefined, name?: string) => {
              const key = name ?? "";
              const f = funds.find((x) => x.id === key);
              return [value != null ? formatValue(value) : "—", f?.name ?? key];
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: 11 }}
            formatter={(value) => {
              const f = funds.find((x) => x.id === value);
              return f?.name ?? value;
            }}
          />
          {funds.map((f, i) => (
            <Line
              key={f.id}
              type="linear"
              dataKey={f.id}
              name={f.id}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={false}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
