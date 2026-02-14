"use client";

import { useActionState } from "react";

type ReportAction = (
  prev: unknown,
  formData: FormData
) => Promise<{ error?: string } | void>;

export function ReportForm({
  action,
  initialTitle = "",
  initialSummary = "",
  initialDetail = "",
}: {
  action: ReportAction;
  initialTitle?: string;
  initialSummary?: string;
  initialDetail?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const error = state && typeof state === "object" && "error" in state ? (state as { error?: string }).error : null;

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {error && (
        <p className="text-sm text-tv-down">{error}</p>
      )}
      <div>
        <label htmlFor="title" className="block text-xs font-medium text-tv-muted mb-1">
          タイトル
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          defaultValue={initialTitle}
          className="w-full rounded border border-tv-border bg-tv-panel px-3 py-2 text-tv-text"
        />
      </div>
      <div>
        <label htmlFor="summary" className="block text-xs font-medium text-tv-muted mb-1">
          サマリ
        </label>
        <textarea
          id="summary"
          name="summary"
          rows={2}
          defaultValue={initialSummary}
          className="w-full rounded border border-tv-border bg-tv-panel px-3 py-2 text-tv-text resize-none"
        />
      </div>
      <div>
        <label htmlFor="detail" className="block text-xs font-medium text-tv-muted mb-1">
          詳細
        </label>
        <textarea
          id="detail"
          name="detail"
          rows={6}
          defaultValue={initialDetail}
          className="w-full rounded border border-tv-border bg-tv-panel px-3 py-2 text-tv-text resize-none"
        />
      </div>
      <button type="submit" className="tv-btn-primary">
        保存
      </button>
    </form>
  );
}
