"use client";

export function LogoutButton() {
  return (
    <form action="/logout" method="post">
      <button type="submit" className="tv-btn-ghost w-full">
        ログアウト
      </button>
    </form>
  );
}
