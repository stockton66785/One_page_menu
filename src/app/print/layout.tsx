import type { Metadata } from "next";

export const metadata: Metadata = { title: "메뉴판 인쇄", robots: { index: false } };

export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return children;
}
