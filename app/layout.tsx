import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "YMC Capital View",
  description: "ファンド運用と年間騰落率を可視化",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <head>
        {/* ルートレイアウトで読み込むため全ページで有効。next/font はビルド時の取得で Vercel が失敗するため link で読み込む */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-tv-bg text-tv-text antialiased font-sans">
        <header className="sticky top-0 z-10 shrink-0 py-1 px-2.5 border-b border-tv-border bg-tv-panel/95 backdrop-blur-sm">
          <p className="text-center text-base tracking-[0.2em] text-tv-text/90" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            YMC Capital View
          </p>
        </header>
        {children}
      </body>
    </html>
  );
}
