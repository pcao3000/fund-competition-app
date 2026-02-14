"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="tv-btn-primary">
      {pending ? "保存中…" : "保存する"}
    </button>
  );
}

export function FundEditForm({
  fundId,
  fund,
  updateFund,
}: {
  fundId: string;
  fund: { name: string; short_name?: string | null; principal: number; base_currency: string };
  updateFund: (id: string, formData: FormData) => Promise<{ error?: string }>;
}) {
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setError(null);
    const result = await updateFund(fundId, formData);
    if (result.error) setError(result.error);
  }

  return (
    <form action={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="short_name" className="block text-xs font-medium text-tv-muted mb-1.5">
          ファンド略称（表示名・4文字まで）
        </label>
        <input
          id="short_name"
          name="short_name"
          type="text"
          maxLength={4}
          defaultValue={fund.short_name ?? ""}
          placeholder="例: マイ1"
          className="tv-input"
        />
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
          defaultValue={fund.name}
          className="tv-input"
        />
      </div>
      <div>
        <label htmlFor="principal" className="block text-xs font-medium text-tv-muted mb-1.5">
          元手
        </label>
        <input
          id="principal"
          name="principal"
          type="number"
          required
          min={0}
          step={1}
          defaultValue={fund.principal}
          className="tv-input"
        />
      </div>
      <div>
        <label htmlFor="base_currency" className="block text-xs font-medium text-tv-muted mb-1.5">
          通貨
        </label>
        <select id="base_currency" name="base_currency" className="tv-input" defaultValue={fund.base_currency}>
          <option value="JPY">円（JPY）</option>
          <option value="USD">ドル（USD）</option>
        </select>
      </div>
      {error && <p className="text-sm text-tv-down">{error}</p>}
      <SubmitButton />
    </form>
  );
}
