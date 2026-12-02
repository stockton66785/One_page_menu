"use client";

import { useEffect, useState } from "react";
import { Button, Spinner } from "./ui";

export function ProgressOverlay({
  open,
  title,
  messages,
  hint,
  onCancel,
}: {
  open: boolean;
  title: string;
  messages: string[];
  hint: string;
  onCancel?: () => void;
}) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    if (!open) return;
    setSec(0);
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [open]);
  if (!open) return null;
  const msg = messages[Math.min(messages.length - 1, Math.floor(sec / 5))];
  return (
    <div className="fixed inset-0 z-50 bg-bg/97 backdrop-blur-sm flex flex-col items-center justify-center px-8 text-center fade-in" role="alertdialog" aria-modal="true" aria-labelledby="progress-title" aria-describedby="progress-msg">
      <span className="text-brand">
        <Spinner size={44} />
      </span>
      <h2 id="progress-title" className="mt-6 text-[21px] font-extrabold">
        {title}
      </h2>
      <p id="progress-msg" className="mt-2 text-[15px] text-ink-2 min-h-6" aria-live="polite">
        {msg}
      </p>
      <p className="mt-1 text-[13px] text-muted">{sec >= 40 ? "조금 오래 걸리고 있어요. 조금만 더 기다려 주세요." : hint}</p>
      {onCancel ? (
        <Button variant="secondary" size="md" className="mt-10 w-40" onClick={onCancel}>
          취소
        </Button>
      ) : null}
    </div>
  );
}

export function ScanOverlay({ open, count, onCancel }: { open: boolean; count: number; onCancel: () => void }) {
  return (
    <ProgressOverlay
      open={open}
      title="메뉴를 읽고 있어요"
      messages={[
        count > 1 ? `사진 ${count}장을 살펴보는 중…` : "사진을 살펴보는 중…",
        "메뉴 이름과 가격을 찾는 중…",
        "분류별로 정리하는 중…",
        "거의 다 됐어요…",
      ]}
      hint="보통 10~20초 걸려요"
      onCancel={onCancel}
    />
  );
}
