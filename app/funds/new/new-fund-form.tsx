"use client";

import { useEffect, useActionState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createFund, type CreateFundState } from "../actions";

const initialState: CreateFundState = {};

export function NewFundForm() {
  const router = useRouter();
  const [state, formAction] = useActionState(createFund, initialState);

  useEffect(() => {
    if (state?.id) {
      router.push(`/funds/${state.id}`);
    }
  }, [state?.id, router]);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="short_name" className="block text-xs font-medium text-tv-muted mb-1.5">
          ファンド略称 <span className="text-tv-muted">（表示名・4文字まで）</span>
        </label>
        <input
          id="short_name"
          name="short_name"
          type="text"
          required
          maxLength={4}
          placeholder="例: マイ1"
          className="tv-input"
        />
        <p className="mt-0.5 text-xs text-tv-muted">全角・半角とも4文字まで。一覧・詳細で表示されます。</p>
      </div>
      <div>
        <label htmlFor="name" className="block text-xs font-medium text-tv-muted mb-1.5">
          ファンド名（正式名称）
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          placeholder="例: マイファンド2025"
          className="tv-input"
        />
      </div>
      <div>
        <label htmlFor="principal" className="block text-xs font-medium text-tv-muted mb-1.5">
          元手（円）
        </label>
        <input
          id="principal"
          name="principal"
          type="number"
          required
          min={0}
          step={1}
          defaultValue={100000}
          className="tv-input"
        />
      </div>
      <div>
        <label htmlFor="base_currency" className="block text-xs font-medium text-tv-muted mb-1.5">
          通貨
        </label>
        <select id="base_currency" name="base_currency" className="tv-input">
          <option value="JPY">円（JPY）</option>
          <option value="USD">ドル（USD）</option>
        </select>
      </div>
      {state?.error && (
        <p className="text-sm text-tv-down" role="alert">
          {state.error}
        </p>
      )}
      <div className="flex gap-3 pt-2">
        <button type="submit" className="tv-btn-primary flex-1">
          作成する
        </button>
        <Link href="/funds" className="tv-btn-ghost flex-1 text-center">
          キャンセル
        </Link>
      </div>
    </form>
  );
}
