import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "한장메뉴 — 사진 한 장으로 외국어 메뉴판",
  description: "메뉴판 사진만 찍으면 영어·일본어·중국어로 번역하고, 바로 인쇄할 수 있는 메뉴판으로 만들어 드려요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f5f6f3",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
