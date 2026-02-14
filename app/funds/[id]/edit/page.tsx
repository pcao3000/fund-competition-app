import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth";
import { updateFund, deleteFund } from "../../actions";
import { FundEditForm } from "./fund-edit-form";
import { DeleteFundButton } from "./delete-fund-button";

export default async function FundEditPage({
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

  const { data: fund } = await supabase
    .from("funds")
    .select("id, name, short_name, principal, base_currency, owner_user_id")
    .eq("id", id)
    .single();

  if (!fund) notFound();

  const isOwner = fund.owner_user_id === user.id;
  const canEdit = isOwner || isAdmin(user.email);
  if (!canEdit) notFound();

  return (
    <main className="min-h-screen flex flex-col p-4 pb-20">
      <div className="max-w-lg mx-auto w-full">
        <div className="flex items-center gap-2">
          <Link href={`/funds/${id}`} className="text-tv-muted hover:text-tv-text">
            ←
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-tv-text">
            ファンドを編集
          </h1>
        </div>

        <FundEditForm fundId={id} fund={fund} updateFund={updateFund} />

        <section className="mt-8 pt-6 border-t border-tv-border">
          <DeleteFundButton fundId={id} deleteFund={deleteFund} />
        </section>

        <Link
          href={`/funds/${id}`}
          className="mt-6 inline-block text-sm font-medium text-tv-up hover:text-tv-up-hover"
        >
          ← 詳細へ戻る
        </Link>
      </div>
    </main>
  );
}
