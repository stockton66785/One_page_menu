"use client";

import Link from "next/link";
import { useEffect, useId, useRef } from "react";

type IconName =
  | "back" | "close" | "camera" | "image" | "plus" | "pencil" | "check" | "alert" | "info" | "download"
  | "share" | "copy" | "printer" | "sparkle" | "trash" | "up" | "down" | "chevron" | "refresh" | "keyboard" | "menu";

const PATHS: Record<IconName, React.ReactNode> = {
  back: <path d="M15 5l-7 7 7 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  camera: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="M21 16l-5-5-9 9" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  pencil: (
    <>
      <path d="M4 20h4L19 9l-4-4L4 16z" />
      <path d="M13 7l4 4" />
    </>
  ),
  check: <path d="M5 12l5 5 9-10" />,
  alert: (
    <>
      <path d="M12 3l10 18H2z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5h.01" />
    </>
  ),
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  share: (
    <>
      <path d="M12 4v11M7 9l5-5 5 5" />
      <path d="M5 13v7h14v-7" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V4H4v12h4" />
    </>
  ),
  printer: <path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z" />,
  sparkle: <path d="M12 3l2.5 5.5L20 11l-5.5 2.5L12 19l-2.5-5.5L4 11l5.5-2.5z" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  refresh: (
    <>
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4v7h-7" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
    </>
  ),
  menu: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
};

export function Icon({ name, size = 20, stroke = 2, className }: { name: IconName; size?: number; stroke?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}

const BTN_BASE =
  "inline-flex items-center justify-center gap-2 rounded-[14px] font-bold transition-colors select-none disabled:cursor-not-allowed";
const VARIANTS = {
  primary: "bg-brand text-white hover:bg-brand-dark disabled:bg-[#9CA3A0]",
  secondary: "bg-surface text-ink border border-line-strong font-medium hover:bg-[#fafbf9] disabled:text-faint",
  ghost: "bg-transparent text-muted font-medium hover:text-ink underline underline-offset-4",
  danger: "bg-surface text-danger border border-[#f1c4bf] font-medium",
};

export function Button({
  variant = "primary",
  size = "lg",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS; size?: "lg" | "md" | "sm" }) {
  const h = size === "lg" ? "h-14 text-[17px] px-5" : size === "md" ? "h-12 text-base px-4" : "h-11 text-[15px] px-3";
  return <button type="button" {...props} className={`${BTN_BASE} ${VARIANTS[variant]} ${h} ${className}`} />;
}

export function LinkButton({
  href,
  variant = "primary",
  size = "lg",
  className = "",
  children,
  ...rest
}: { href: string; variant?: keyof typeof VARIANTS; size?: "lg" | "md"; className?: string; children: React.ReactNode } & Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  "href"
>) {
  const h = size === "lg" ? "h-14 text-[17px] px-5" : "h-12 text-base px-4";
  return (
    <Link href={href} {...rest} className={`${BTN_BASE} ${VARIANTS[variant]} ${h} ${className}`}>
      {children}
    </Link>
  );
}

export function TopBar({ title, step, backHref, onBack }: { title: string; step?: number; backHref?: string; onBack?: () => void }) {
  return (
    <header className="sticky top-0 z-20 bg-bg/95 backdrop-blur">
      <div className="h-14 px-2 flex items-center gap-1">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label="이전 단계로" className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-line/60">
            <Icon name="back" size={22} />
          </button>
        ) : backHref ? (
          <Link href={backHref} aria-label="이전 단계로" className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-line/60">
            <Icon name="back" size={22} />
          </Link>
        ) : (
          <span className="w-3" />
        )}
        <h1 className="text-base font-bold">{title}</h1>
        {step ? <span className="ml-auto mr-3 text-[13px] text-muted">{step} / 4</span> : null}
      </div>
      {step ? (
        <div className="h-1 mx-5 rounded bg-line" role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step} aria-label="진행 단계">
          <div className="h-1 rounded bg-brand transition-all" style={{ width: `${step * 25}%` }} />
        </div>
      ) : null}
    </header>
  );
}

export function Banner({ tone = "warn", icon, children }: { tone?: "warn" | "info" | "brand"; icon?: IconName; children: React.ReactNode }) {
  const cls =
    tone === "warn"
      ? "bg-warn-bg border-warn-line text-warn-ink"
      : tone === "brand"
        ? "bg-brand-soft border-[#cfe2da] text-[#174f3d]"
        : "bg-surface border-line text-ink-2";
  const ic = icon ?? (tone === "warn" ? "alert" : "info");
  return (
    <div className={`flex gap-2.5 items-start rounded-xl border px-3.5 py-3 text-[14px] leading-relaxed ${cls}`}>
      <Icon name={ic} size={18} className="shrink-0 mt-[3px]" />
      <div>{children}</div>
    </div>
  );
}

export function Spinner({ size = 22 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block rounded-full border-[3px] border-current border-r-transparent"
      style={{ width: size, height: size, animation: "spin 0.8s linear infinite" }}
    />
  );
}

/** 화면 아래에 붙는 주요 버튼 영역 */
export function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 mt-auto bg-gradient-to-t from-bg via-bg to-bg/0 pt-6 pb-[max(20px,env(safe-area-inset-bottom))] px-5">
      {children}
    </div>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    setTimeout(() => ref.current?.querySelector<HTMLElement>("input,textarea,button")?.focus(), 50);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button type="button" aria-label="닫기" className="absolute inset-0 bg-black/40 fade-in" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="sheet-rise relative w-full max-w-[520px] max-h-[88dvh] flex flex-col bg-surface rounded-t-[20px] shadow-xl"
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 id={titleId} className="text-[18px] font-extrabold">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="w-11 h-11 -mr-2 flex items-center justify-center rounded-full hover:bg-bg">
            <Icon name="close" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 pb-4">{children}</div>
        {footer ? <div className="px-5 pt-2 pb-[max(16px,env(safe-area-inset-bottom))] border-t border-line">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  return (
    <div aria-live="polite" className="fixed left-0 right-0 bottom-28 z-[60] flex justify-center pointer-events-none px-6">
      {message ? (
        <div className="fade-in rounded-full bg-ink text-white text-[15px] px-5 py-3 shadow-lg text-center">{message}</div>
      ) : null}
    </div>
  );
}

export function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-[520px] min-h-dvh flex flex-col bg-bg">{children}</div>;
}
