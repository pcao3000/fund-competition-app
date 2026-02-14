"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFundsSnapshotForReport } from "@/lib/report-snapshot";

export async function createReport(_prev: unknown, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const title = (formData.get("title") as string)?.trim();
  const summary = (formData.get("summary") as string)?.trim() ?? "";
  const detail = (formData.get("detail") as string)?.trim() ?? "";

  if (!title) return { error: "タイトルを入力してください。" };

  const fundsSnapshot = await getFundsSnapshotForReport(supabase);

  const { data, error } = await supabase
    .from("reports")
    .insert({
      author_id: user.id,
      title,
      summary,
      detail,
      funds_snapshot: fundsSnapshot,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };
  revalidatePath("/funds/reports");
  redirect(`/funds/reports/${data.id}`);
}

export async function updateReport(
  reportId: string,
  _prev: unknown,
  formData: FormData
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: report } = await supabase
    .from("reports")
    .select("author_id")
    .eq("id", reportId)
    .single();
  if (!report || report.author_id !== user.id) return { error: "編集権限がありません。" };

  const title = (formData.get("title") as string)?.trim();
  const summary = (formData.get("summary") as string)?.trim() ?? "";
  const detail = (formData.get("detail") as string)?.trim() ?? "";

  if (!title) return { error: "タイトルを入力してください。" };

  const { error } = await supabase
    .from("reports")
    .update({
      title,
      summary,
      detail,
      updated_at: new Date().toISOString(),
    })
    .eq("id", reportId);

  if (error) return { error: error.message };
  revalidatePath("/funds/reports");
  revalidatePath(`/funds/reports/${reportId}`);
  redirect(`/funds/reports/${reportId}`);
}

export async function deleteReport(reportId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: report } = await supabase
    .from("reports")
    .select("author_id")
    .eq("id", reportId)
    .single();
  if (!report || report.author_id !== user.id) return { error: "削除権限がありません。" };

  const { error } = await supabase.from("reports").delete().eq("id", reportId);
  if (error) return { error: error.message };
  revalidatePath("/funds/reports");
  redirect("/funds/reports");
}
