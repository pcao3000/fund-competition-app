"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (err) {
      setError(err.message === "Invalid login credentials" ? "メールアドレスまたはパスワードが正しくありません。" : err.message);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <h1 className="text-xl font-semibold tracking-tight text-tv-text text-center">
          YMC Capital View
        </h1>
        <p className="mt-2 text-sm text-tv-muted text-center">
          ログイン
        </p>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-tv-muted mb-1.5">
              メールアドレス
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="tv-input"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-medium text-tv-muted mb-1.5">
              パスワード
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="tv-input"
            />
          </div>
          {error && (
            <p className="text-sm text-tv-down" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="tv-btn-primary mt-2"
          >
            {loading ? "ログイン中…" : "ログイン"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-tv-muted">
          または{" "}
          <Link href="/signup" className="font-medium text-tv-up hover:text-tv-up-hover">
            アカウントを作成
          </Link>
        </p>
      </div>
    </main>
  );
}
