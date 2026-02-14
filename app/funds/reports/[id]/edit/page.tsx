import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateReport, deleteReport } from "../../actions";
import { ReportForm } from "../../report-form";
import { DeleteReportButton } from "../../delete-report-button";

export default async function ReportEditPage({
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
    .select("id, title, summary, detail, author_id")
    .eq("id", id)
    .single();

  if (!report || report.author_id !== user.id) notFound();

  return (
    <main className="min-h-screen flex flex-col p-4 pb-20">
      <div className="max-w-lg mx-auto w-full">
        <div className="flex items-center gap-2">
          <Link href={`/funds/reports/${id}`} className="text-tv-muted hover:text-tv-text">
            ←
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-tv-text">レポート編集</h1>
        </div>
        <p className="mt-1 text-xs text-tv-muted">タイトル・サマリ・詳細のみ編集できます。添付の成績一覧は作成時点のままです。</p>
        <ReportForm
          action={updateReport.bind(null, id)}
          initialTitle={report.title}
          initialSummary={report.summary ?? ""}
          initialDetail={report.detail ?? ""}
        />
        <div className="mt-8 pt-6 border-t border-tv-border">
          <DeleteReportButton reportId={id} deleteReport={deleteReport} />
        </div>
      </div>
    </main>
  );
}
