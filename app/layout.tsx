import type { Metadata } from "next";
import { Bebas_Neue } from "next/font/google";
import "./globals.css";

const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-bebas",
});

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
      <body className="min-h-screen bg-tv-bg text-tv-text antialiased font-sans">
        <header className="sticky top-0 z-10 shrink-0 py-1 px-2.5 border-b border-tv-border bg-tv-panel/95 backdrop-blur-sm">
          <p className={`text-center text-base tracking-[0.2em] text-tv-text/90 ${bebasNeue.className}`}>
            YMC Capital View
          </p>
        </header>
        {children}
      </body>
    </html>
  );
}
