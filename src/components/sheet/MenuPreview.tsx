"use client";

import { useEffect, useRef, useState } from "react";
import type { MenuDoc } from "@/lib/types";
import { useSheetLayout } from "./MenuSheet";
import { Icon, Spinner } from "@/components/ui";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** 화면 폭에 맞춰 축소해서 보여주는 미리보기 */
export function MenuPreview({
  doc,
  maxHeight = 460,
  onPageCount,
  onOpen,
}: {
  doc: MenuDoc;
  maxHeight?: number;
  onPageCount?: (n: number) => void;
  onOpen?: () => void;
}) {
  const { layout, renderPage, measureLayer, size } = useSheetLayout(doc);
  const [boxRef, boxW] = useWidth<HTMLDivElement>();
  const [page, setPage] = useState(0);
  const count = layout?.pages.length ?? 0;

  useEffect(() => {
    if (count) onPageCount?.(count);
    if (page >= count && count) setPage(0);
  }, [count, page, onPageCount]);

  const scale = boxW ? Math.min((boxW - 8) / size.w, maxHeight / size.h) : 0;

  return (
    <div className="flex flex-col items-center gap-2">
      {measureLayer}
      <div ref={boxRef} className="relative w-full flex justify-center" style={{ height: scale ? size.h * scale : maxHeight }}>
        {layout && scale ? (
          <button
            type="button"
            onClick={onOpen}
            aria-label="메뉴판 크게 보기"
            className="relative block shadow-[0_8px_24px_rgba(0,0,0,0.16)] bg-white"
            style={{ width: size.w * scale, height: size.h * scale }}
          >
            <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: size.w, height: size.h, pointerEvents: "none" }}>
              {renderPage(layout.pages[Math.min(page, count - 1)], Math.min(page, count - 1) + 1, count)}
            </div>
            {onOpen ? (
              <span className="absolute right-2 bottom-2 rounded-full bg-black/70 text-white text-[12px] px-2.5 py-1 flex items-center gap-1">
                <Icon name="plus" size={12} stroke={3} /> 크게 보기
              </span>
            ) : null}
          </button>
        ) : (
          <div className="flex items-center justify-center text-muted gap-2 text-[14px]">
            <Spinner size={18} /> 미리보기 준비 중…
          </div>
        )}
      </div>
      {count > 1 ? (
        <div className="flex items-center gap-1">
          <button type="button" aria-label="이전 장" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="w-11 h-11 flex items-center justify-center rounded-full disabled:opacity-30">
            <Icon name="back" />
          </button>
          <span className="text-[14px] font-medium min-w-14 text-center" aria-live="polite">
            {page + 1} / {count}장
          </span>
          <button type="button" aria-label="다음 장" disabled={page >= count - 1} onClick={() => setPage((p) => Math.min(count - 1, p + 1))} className="w-11 h-11 flex items-center justify-center rounded-full disabled:opacity-30">
            <Icon name="chevron" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** 전체 화면 크게 보기 (두 손가락으로 확대 가능) */
export function MenuViewer({ doc, onClose }: { doc: MenuDoc; onClose: () => void }) {
  const { layout, renderPage, measureLayer, size } = useSheetLayout(doc);
  const [boxRef, boxW] = useWidth<HTMLDivElement>();
  const scale = boxW ? Math.min(1, (boxW - 24) / size.w) : 0;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  const count = layout?.pages.length ?? 0;
  return (
    <div className="fixed inset-0 z-50 bg-[#2a2c2e] flex flex-col fade-in" role="dialog" aria-modal="true" aria-label="메뉴판 크게 보기">
      {measureLayer}
      <div className="h-14 shrink-0 flex items-center justify-between px-3 text-white">
        <span className="pl-2 text-[15px] font-bold">{count > 1 ? `메뉴판 ${count}장` : "메뉴판"}</span>
        <button type="button" onClick={onClose} aria-label="닫기" className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10">
          <Icon name="close" />
        </button>
      </div>
      <div ref={boxRef} className="flex-1 overflow-auto px-3 pb-8">
        {layout && scale
          ? layout.pages.map((p, i) => (
              <div key={i} className="mx-auto mb-4 bg-white" style={{ width: size.w * scale, height: size.h * scale }}>
                <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: size.w, height: size.h }}>{renderPage(p, i + 1, count)}</div>
              </div>
            ))
          : null}
        <p className="text-center text-white/70 text-[13px]">두 손가락으로 벌리면 더 크게 볼 수 있어요</p>
      </div>
    </div>
  );
}
