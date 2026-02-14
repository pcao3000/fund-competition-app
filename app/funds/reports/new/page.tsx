import { createReport } from "../actions";
import { ReportForm } from "../report-form";

export default function NewReportPage() {
  return (
    <main className="min-h-screen flex flex-col p-4 pb-20">
      <div className="max-w-lg mx-auto w-full">
        <h1 className="text-xl font-semibold tracking-tight text-tv-text">レポート作成</h1>
        <p className="mt-1 text-xs text-tv-muted">
          作成時点の全ファンド成績一覧が自動で添付されます。
        </p>
        <ReportForm action={createReport} />
      </div>
    </main>
  );
}
