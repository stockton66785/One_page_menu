"use client";

import { useEffect, useState } from "react";
import { useSheetLayout } from "@/components/sheet/MenuSheet";
import { docOf } from "@/lib/api";
import { useDraft } from "@/lib/store";
import type { MenuDoc } from "@/lib/types";

declare global {
  interface Window {
    __PRINT_DATA__?: { doc: MenuDoc; format: "pdf" | "png" };
    __PRINT_READY__?: { pages: number; w: number; h: number };
  }
}

function Sheets({ doc, gap, auto }: { doc: MenuDoc; gap: number; auto: boolean }) {
  const { layout, renderPage, measureLayer, size } = useSheetLayout(doc);
  const [fontsOk, setFontsOk] = useState(false);

  useEffect(() => {
    document.fonts.ready.then(() => setFontsOk(true));
  }, []);

  useEffect(() => {
    if (!layout || !fontsOk) return;
    // 레이아웃이 끝난 뒤 한 번 더 글꼴 로딩을 기다린다 (새 페이지에서 쓰인 글자)
    let cancelled = false;
    const t = setTimeout(async () => {
      await document.fonts.ready;
      if (cancelled) return;
      window.__PRINT_READY__ = { pages: layout.pages.length, w: size.w, h: size.h };
      if (auto) setTimeout(() => window.print(), 300);
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [layout, fontsOk, size, auto]);

  return (
    <>
      <style>{`@page { size: ${size.w}px ${size.h}px; margin: 0; } html, body { background: ${auto ? "#e9ebe7" : "#fff"}; margin: 0; }`}</style>
      {measureLayer}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap }}>
        {layout?.pages.map((p, i) => (
          <div key={i} className="print-page" style={{ width: size.w, height: size.h, boxShadow: auto ? "0 4px 18px rgba(0,0,0,.15)" : undefined }} data-page={i}>
            {renderPage(p, i + 1, layout.pages.length)}
          </div>
        ))}
      </div>
    </>
  );
}

export default function PrintPage() {
  const { draft, hydrated } = useDraft();
  const [mode, setMode] = useState<null | { doc: MenuDoc; gap: number; auto: boolean }>(null);

  useEffect(() => {
    const injected = window.__PRINT_DATA__;
    if (injected) {
      setMode({ doc: injected.doc, gap: injected.format === "png" ? 24 : 0, auto: false });
      return;
    }
    if (!hydrated) return;
    const auto = new URLSearchParams(window.location.search).get("auto") === "1";
    setMode({ doc: docOf(draft), gap: 24, auto });
  }, [hydrated, draft]);

  if (!mode) return null;
  if (!mode.doc.categories.length)
    return <p style={{ padding: 24, fontSize: 16 }}>인쇄할 메뉴판이 없어요. 처음 화면에서 메뉴판을 먼저 만들어 주세요.</p>;
  return (
    <div style={{ padding: mode.auto ? "24px 0" : 0 }}>
      <Sheets doc={mode.doc} gap={mode.gap} auto={mode.auto} />
    </div>
  );
}
