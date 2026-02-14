import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchAndSaveSnapshot } from "@/lib/snapshot-fetch";

/**
 * GET /api/snapshots/backfill?start=YYYY-MM-DD&end=YYYY-MM-DD
 * 指定範囲の日付で、まだ fx_snapshot に無い日のみスナップショットを取得する。
 * ファンド設立日以降の推移を表示したい場合に使用。日数が多いと時間がかかります。
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startParam = searchParams.get("start");
    const endParam = searchParams.get("end");
    if (!startParam || !endParam) {
      return NextResponse.json(
        { ok: false, error: "start と end を YYYY-MM-DD で指定してください。" },
        { status: 400 }
      );
    }
    const start = new Date(startParam + "T12:00:00Z");
    const end = new Date(endParam + "T12:00:00Z");
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return NextResponse.json(
        { ok: false, error: "無効な日付範囲です。" },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: existing } = await supabase
      .from("fx_snapshot")
      .select("snapshot_date")
      .gte("snapshot_date", startParam)
      .lte("snapshot_date", endParam);
    const existingSet = new Set((existing ?? []).map((r) => r.snapshot_date));

    const dates: string[] = [];
    const d = new Date(start);
    while (d <= end) {
      const dateStr = d.toISOString().slice(0, 10);
      if (!existingSet.has(dateStr)) dates.push(dateStr);
      d.setUTCDate(d.getUTCDate() + 1);
    }

    const results: { date: string; prices: number; fx: boolean }[] = [];
    for (const dateStr of dates) {
      const r = await fetchAndSaveSnapshot(dateStr);
      results.push({ date: r.date, prices: r.prices, fx: r.fx });
    }

    return NextResponse.json({
      ok: true,
      filled: results.length,
      results: results.slice(-30),
    });
  } catch (e) {
    console.error("Backfill error:", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
