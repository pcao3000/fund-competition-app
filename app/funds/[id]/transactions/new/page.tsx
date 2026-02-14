import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth";
import { NewTransactionClient } from "./transaction-form";

export default async function NewTransactionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string }>;
}) {
  const { id: fundId } = await params;
  const { type } = await searchParams;
  const txType = type === "sell" ? "sell" : "buy";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: fund } = await supabase
    .from("funds")
    .select("id, name, short_name, owner_user_id, base_currency")
    .eq("id", fundId)
    .single();

  if (!fund) notFound();

  const canEdit = fund.owner_user_id === user.id || isAdmin(user.email);
  if (!canEdit) {
    return (
      <main className="min-h-screen flex flex-col p-4 pb-20">
        <div className="max-w-lg mx-auto w-full">
          <p className="text-tv-down">取引を追加する権限がありません。</p>
          <Link href={`/funds/${fundId}`} className="mt-4 inline-block text-tv-up">
            ← ファンド詳細へ
          </Link>
        </div>
      </main>
    );
  }

  const { data: securities } = await supabase
    .from("security_master")
    .select("id, symbol, name_ja, currency")
    .order("symbol");

  const displayName = (fund.short_name && fund.short_name.trim()) ? fund.short_name.trim() : fund.name;

  return (
    <main className="min-h-screen flex flex-col p-4 pb-28 overflow-y-auto">
      <div className="max-w-lg mx-auto w-full min-h-0">
        <div className="flex items-center gap-2 shrink-0">
          <Link href={`/funds/${fundId}`} className="text-tv-muted hover:text-tv-text">
            ←
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-tv-text">
            {txType === "buy" ? "購入" : "売却"} — {displayName}
          </h1>
        </div>

        <NewTransactionClient
          fundId={fundId}
          txType={txType}
          baseCurrency={fund.base_currency}
          securities={securities ?? []}
        />
      </div>
    </main>
  );
}
