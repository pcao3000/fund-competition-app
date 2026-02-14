import { createClient } from "@/lib/supabase/server";
import { ChartClient } from "./chart-client";

export default async function ChartPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  return (
    <main className="h-[calc(100dvh-2.5rem)] max-h-[calc(100dvh-2.5rem)] flex flex-col overflow-hidden pb-20">
      <div className="max-w-lg mx-auto w-full flex flex-col flex-1 min-h-0 p-2 sm:p-3">
        <h1 className="text-base font-semibold tracking-tight text-tv-text shrink-0">
          チャート比較
        </h1>
        <p className="text-xs text-tv-muted shrink-0">評価額（円換算）</p>

        <section className="flex-1 min-h-0 flex flex-col mt-1">
          <ChartClient />
        </section>
      </div>
    </main>
  );
}
