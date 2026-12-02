import type { Metadata } from "next";

export const metadata: Metadata = { title: "메뉴판 고치기 — 한장메뉴", robots: { index: false } };

export default function EditLayout({ children }: { children: React.ReactNode }) {
  return children;
}
