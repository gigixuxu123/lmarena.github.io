import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI运势 | Bazi AI Fortune",
  description: "一页式AI运势：DeepSeek排盘 + Gemini解读"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
