"use client";

import { DraftProvider } from "@/lib/store";

export function Providers({ children }: { children: React.ReactNode }) {
  return <DraftProvider>{children}</DraftProvider>;
}
