import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function ReportsListPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: reports } = await supabase
    .from("reports")
    .select("id, title, summary, author_id, created_at")
    .order("created_at", { ascending: false });

  const authorIds = [...new Set((reports ?? []).map((r) => r.author_id))];
  const { data: profiles } =
    authorIds.length > 0
      ? await supabase.from("profiles").select("id, display_name").in("id", authorIds)
      : { data: [] as { id: string; display_name: string | null }[] };
  const authorMap = new Map((profiles ?? []).map((p) => [p.id, p.display_name ?? "—"]));

  return (
    <main className="min-h-screen flex flex-col p-4 pb-20">
      <div className="max-w-lg mx-auto w-full">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-tv-text">レポート</h1>
          <Link
            href="/funds/reports/new"
            className="rounded bg-tv-up px-3 py-2 text-sm font-medium text-white hover:bg-tv-up-hover"
          >
            新規作成
          </Link>
        </div>
        <p className="mt-1 text-xs text-tv-muted">任意のタイミングでレポートを作成し、作成時点の成績一覧を添付できます。</p>

        <ul className="mt-4 space-y-2">
          {(reports ?? []).map((r) => (
            <li key={r.id}>
              <Link
                href={`/funds/reports/${r.id}`}
                className="block rounded-lg border border-tv-border bg-tv-panel px-3 py-3 hover:border-tv-border-hover"
              >
                <span className="font-medium text-tv-text">{r.title}</span>
                {r.summary && (
                  <p className="mt-1 text-sm text-tv-muted line-clamp-2">{r.summary}</p>
                )}
                <p className="mt-1 text-xs text-tv-muted">
                  {authorMap.get(r.author_id)} · {new Date(r.created_at).toLocaleDateString("ja-JP")}
                </p>
              </Link>
            </li>
          ))}
        </ul>

        {(reports ?? []).length === 0 && (
          <p className="mt-8 text-center text-sm text-tv-muted">レポートはまだありません。</p>
        )}
      </div>
    </main>
  );
}
