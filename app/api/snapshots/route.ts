import { NextRequest, NextResponse } from "next/server";
import { fetchAndSaveSnapshot } from "@/lib/snapshot-fetch";

/**
 * GET /api/snapshots?date=YYYY-MM-DD
 * 指定日の株価・為替を取得し DB に保存する。
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get("date");
    const targetDate = dateParam
      ? new Date(dateParam + "T12:00:00Z")
      : new Date();
    const dateStr = targetDate.toISOString().slice(0, 10);

    const result = await fetchAndSaveSnapshot(dateStr);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    console.error("Snapshots API error:", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
