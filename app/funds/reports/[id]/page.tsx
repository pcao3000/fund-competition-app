import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatPrincipalInt, formatPct } from "@/lib/format";
import type { ReportFundRow } from "@/lib/report-snapshot";

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: report } = await supabase
    .from("reports")
    .select("id, title, summary, detail, funds_snapshot, author_id, created_at, updated_at")
    .eq("id", id)
    .single();

  if (!report) notFound();

  const { data: author } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", report.author_id)
    .single();

  const snapshot = (report.funds_snapshot ?? []) as ReportFundRow[];

  return (
    <main className="min-h-screen flex flex-col p-4 pb-20">
      <div className="max-w-lg mx-auto w-full">
        <div className="flex items-center gap-2">
          <Link href="/funds/reports" className="text-tv-muted hover:text-tv-text">
            ←
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-tv-text">レポート</h1>
        </div>

        <article className="mt-6 rounded-lg border border-tv-border bg-tv-panel p-5 space-y-5">
          <div>
            <h2 className="text-lg font-medium text-tv-text">{report.title}</h2>
            <p className="text-xs text-tv-muted mt-1">
              {author?.display_name ?? "—"} · {new Date(report.created_at).toLocaleDateString("ja-JP")}
            </p>
          </div>
          {report.summary && (
            <p className="text-sm text-tv-text whitespace-pre-wrap">{report.summary}</p>
          )}
          {report.detail && (
            <div className="pt-4 border-t border-tv-border">
              <h3 className="text-sm font-medium text-tv-text mb-2">詳細</h3>
              <p className="text-sm text-tv-text whitespace-pre-wrap">{report.detail}</p>
            </div>
          )}

          <div className="pt-4 border-t border-tv-border">
            <h3 className="text-sm font-medium text-tv-text mb-2">レポート作成時点のファンド成績一覧</h3>
            {snapshot.length === 0 ? (
              <p className="text-sm text-tv-muted">データがありません。</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="text-left text-tv-muted border-b border-tv-border">
                      <th className="py-1.5 font-medium">ファンド</th>
                      <th className="py-1.5 font-medium text-right">評価額</th>
                      <th className="py-1.5 font-medium text-right">YTD</th>
                      <th className="py-1.5 font-medium text-right">ITD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.map((row) => (
                      <tr key={row.fund_id} className="border-b border-tv-border/50">
                        <td className="py-2 text-tv-text">
                          {row.fund_short_name}
                        </td>
                        <td className="py-2 text-right text-tv-text">
                          {formatPrincipalInt(row.valuation, row.base_currency)}
                        </td>
                        <td className={`py-2 text-right ${row.ytd_return_pct != null ? (row.ytd_return_pct >= 0 ? "text-tv-up" : "text-tv-down") : "text-tv-muted"}`}>
                          {row.ytd_return_pct != null ? formatPct(row.ytd_return_pct) : "—"}
                        </td>
                        <td className={`py-2 text-right ${row.return_pct != null ? (row.return_pct >= 0 ? "text-tv-up" : "text-tv-down") : "text-tv-muted"}`}>
                          {row.return_pct != null ? formatPct(row.return_pct) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {report.author_id === user.id && (
            <Link
              href={`/funds/reports/${id}/edit`}
              className="inline-block tv-btn-ghost"
            >
              編集
            </Link>
          )}
        </article>

        <Link href="/funds/reports" className="mt-6 inline-block text-sm font-medium text-tv-up hover:text-tv-up-hover">
          ← 一覧へ
        </Link>
      </div>
    </main>
  );
}
