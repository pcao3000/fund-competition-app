import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "./logout-button";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const displayName =
    user.user_metadata?.display_name ??
    user.email?.split("@")[0] ??
    "ユーザー";

  return (
    <main className="min-h-screen flex flex-col p-4">
      <div className="max-w-lg mx-auto w-full">
        <h1 className="text-xl font-semibold tracking-tight text-tv-text">
          YMC Capital View
        </h1>
        <div className="mt-6 rounded-lg border border-tv-border bg-tv-panel p-5">
          <p className="text-sm text-tv-muted">
            ログイン中: <span className="font-medium text-tv-text">{displayName}</span>
          </p>
          {user.email && (
            <p className="mt-0.5 text-xs text-tv-muted">{user.email}</p>
          )}
          <div className="mt-5 flex flex-col gap-3">
            <Link
              href="/funds"
              className="tv-btn-primary text-center"
            >
              ファンド一覧へ
            </Link>
            <LogoutButton />
          </div>
        </div>
      </div>
    </main>
  );
}
