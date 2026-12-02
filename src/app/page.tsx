"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button, Icon, Page, Sheet, Toast } from "@/components/ui";
import { hasProgress, useDraft } from "@/lib/store";
import { filesToPhotos } from "@/lib/image";
import { useToast } from "@/lib/useToast";
import { readHistory, type HistoryEntry } from "@/lib/history";

const STEPS = [
  { t: "사진 찍기", d: "지금 쓰는 메뉴판을 그대로 찍어주세요" },
  { t: "메뉴·가격 확인", d: "읽어온 내용이 맞는지 한 번만 봐주세요" },
  { t: "디자인 고르고 인쇄", d: "PDF로 받아 동네 인쇄소·편의점에서 출력" },
];

const FAQ = [
  {
    q: "번역은 믿을 만한가요?",
    a: "음식 이름은 정부가 만든 한식 메뉴 외국어 표기 방식을 따라 번역해요. 그래도 AI가 만든 결과라서, 완성 전에 사장님이 확인하고 고칠 수 있게 해두었어요.",
  },
  {
    q: "가격이 바뀌면 다시 만들어야 하나요?",
    a: "아니요. 완성 화면에서 받은 수정 링크로 들어오면 가격만 고쳐서 다시 받을 수 있어요.",
  },
  { q: "올린 사진은 저장되나요?", a: "아니요. 메뉴 글자를 읽는 데만 쓰고 바로 지워요. 저장되는 건 메뉴 이름·가격·번역뿐이에요." },
  { q: "어떤 언어로 만들 수 있나요?", a: "영어, 일본어, 중국어(간체·번체)로 만들 수 있고, 여러 언어를 한 장에 넣을 수도 있어요." },
];

export default function Home() {
  const router = useRouter();
  const { draft, hydrated, dispatch, setPhotos } = useDraft();
  const cameraRef = useRef<HTMLInputElement>(null);
  const albumRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<null | { kind: "camera" | "album" | "manual" }>(null);
  const [busy, setBusy] = useState(false);
  const [toast, showToast] = useToast();
  const resumable = hydrated && hasProgress(draft) && !draft.savedId;
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  useEffect(() => setHistory(readHistory()), []);

  const begin = (kind: "camera" | "album" | "manual") => {
    if (resumable) {
      setPending({ kind });
      return;
    }
    go(kind);
  };

  const go = (kind: "camera" | "album" | "manual") => {
    setPending(null);
    if (kind === "manual") {
      dispatch({ type: "reset", manual: true });
      setPhotos([]);
      router.push("/make/photo");
      return;
    }
    (kind === "camera" ? cameraRef : albumRef).current?.click();
  };

  const onFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setBusy(true);
    const { photos, error } = await filesToPhotos(files, 0);
    setBusy(false);
    if (!photos.length) {
      showToast(error ?? "사진을 열 수 없었어요.");
      return;
    }
    dispatch({ type: "reset" });
    setPhotos(photos);
    if (error) sessionStorage.setItem("hanjang:notice", error);
    router.push("/make/photo");
  };

  const resumeHref = `/make/${draft.lastStep && draft.lastStep !== "photo" ? draft.lastStep : "review"}`;

  return (
    <Page>
      <header className="h-14 px-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon name="menu" size={26} className="text-brand" />
          <span className="font-extrabold text-[18px] tracking-tight">한장메뉴</span>
        </div>
        <a href="#how" className="min-h-11 flex items-center text-[14px] text-muted">
          이용 방법
        </a>
      </header>

      {resumable ? (
        <section className="mx-5 mt-2 rounded-2xl bg-surface border border-line p-4 flex flex-col gap-3">
          <div>
            <p className="text-[15px] font-bold">만들던 메뉴판이 있어요</p>
            <p className="text-[13px] text-muted mt-0.5">
              {draft.shopName ? `${draft.shopName} · ` : ""}메뉴 {draft.categories.reduce((n, c) => n + c.items.filter((i) => i.nameKo.trim()).length, 0)}개
            </p>
          </div>
          <Button size="md" onClick={() => router.push(resumeHref)}>
            이어서 하기
          </Button>
        </section>
      ) : null}

      <section className="px-5 pt-5 flex flex-col gap-3">
        <span className="self-start text-[13px] font-bold text-brand bg-brand-soft px-2.5 py-1 rounded-full">외국인 손님용 메뉴판</span>
        <h2 className="text-[29px] leading-[1.32] font-extrabold tracking-[-0.8px]">
          메뉴판 사진 한 장이면
          <br />
          외국어 메뉴판 완성
        </h2>
        <p className="text-[15px] leading-relaxed text-muted">
          영어·일본어·중국어로 번역하고,
          <br />
          바로 인쇄할 수 있게 만들어 드려요.
        </p>
      </section>

      <section className="mx-5 mt-5 rounded-2xl bg-surface border border-line p-4 flex items-center gap-2.5" aria-label="예시">
        <div className="flex-1 flex flex-col gap-1.5">
          <span className="text-[12px] text-muted font-medium">지금 메뉴판</span>
          <div className="bg-bg rounded-lg p-2.5 flex flex-col gap-1 text-[13px]">
            <div className="flex justify-between">
              <span>김치찌개</span>
              <span>9,000</span>
            </div>
            <div className="flex justify-between">
              <span>제육볶음</span>
              <span>10,000</span>
            </div>
            <div className="flex justify-between">
              <span>계란말이</span>
              <span>8,000</span>
            </div>
          </div>
        </div>
        <Icon name="chevron" size={20} className="text-muted shrink-0" />
        <div className="flex-[1.25] flex flex-col gap-1.5">
          <span className="text-[12px] text-brand font-bold">완성 메뉴판</span>
          <div className="bg-ink text-white rounded-lg p-2.5 flex flex-col gap-1.5">
            <div className="flex justify-between text-[13px] font-bold">
              <span>김치찌개</span>
              <span>9,000</span>
            </div>
            <div className="text-[11px] text-[#C9CDD2] leading-snug">
              Kimchi Stew
              <br />
              キムチチゲ
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 pt-5 flex flex-col gap-2.5">
        <Button onClick={() => begin("camera")} disabled={busy} aria-busy={busy}>
          <Icon name="camera" size={22} />
          {busy ? "사진 준비 중…" : "메뉴판 촬영하기"}
        </Button>
        <Button variant="secondary" size="md" className="h-[52px]" onClick={() => begin("album")} disabled={busy}>
          <Icon name="image" />
          앨범에서 사진 고르기
        </Button>
        <button type="button" onClick={() => begin("manual")} className="min-h-11 text-[14px] text-muted underline underline-offset-4">
          사진 없이 직접 입력할게요
        </button>
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only-custom"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            onFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={albumRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only-custom"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            onFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </section>

      {history.length ? (
        <section className="mx-5 mt-7 flex flex-col gap-2" aria-labelledby="mine-h">
          <h3 id="mine-h" className="text-[15px] font-bold">
            내가 만든 메뉴판
          </h3>
          {history.slice(0, 5).map((h) => (
            <Link
              key={h.id}
              href={`/edit/${h.id}`}
              className="min-h-14 rounded-xl bg-surface border border-line px-4 py-2.5 flex items-center justify-between gap-3 hover:border-line-strong"
            >
              <span className="flex flex-col">
                <span className="text-[15px] font-bold">{h.shopName || "이름 없는 메뉴판"}</span>
                <span className="text-[12.5px] text-muted">
                  메뉴 {h.count}개 · {new Date(h.at).toLocaleDateString("ko-KR", { month: "long", day: "numeric" })} 저장
                </span>
              </span>
              <span className="text-[14px] text-brand font-bold flex items-center gap-0.5 shrink-0">
                고치기 <Icon name="chevron" size={16} />
              </span>
            </Link>
          ))}
        </section>
      ) : null}

      <section id="how" className="mx-5 mt-6 flex flex-col gap-3.5 scroll-mt-4">
        <h3 className="text-[15px] font-bold">이렇게 진행돼요</h3>
        {STEPS.map((s, i) => (
          <div key={s.t} className="flex gap-3 items-start">
            <span className="w-7 h-7 shrink-0 rounded-full bg-brand-soft text-brand font-extrabold text-[14px] flex items-center justify-center">{i + 1}</span>
            <div>
              <div className="text-[15px] font-bold">{s.t}</div>
              <div className="text-[13px] text-muted mt-0.5">{s.d}</div>
            </div>
          </div>
        ))}
        <p className="text-[13px] text-muted text-center mt-1">회원가입 없이 바로 시작할 수 있어요</p>
      </section>

      <section className="mx-5 mt-6 mb-10 flex flex-col gap-2">
        <h3 className="text-[15px] font-bold mb-1">자주 묻는 질문</h3>
        {FAQ.map((f) => (
          <details key={f.q} className="group rounded-xl bg-surface border border-line">
            <summary className="list-none cursor-pointer min-h-12 px-4 py-3 flex items-center justify-between gap-3 text-[15px] font-medium">
              {f.q}
              <Icon name="down" size={18} className="text-muted shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <p className="px-4 pb-4 text-[14px] leading-relaxed text-ink-2">{f.a}</p>
          </details>
        ))}
      </section>

      <Sheet
        open={!!pending}
        onClose={() => setPending(null)}
        title="새 메뉴판을 만들까요?"
        footer={
          <div className="flex flex-col gap-2">
            <Button onClick={() => pending && go(pending.kind)}>새로 만들기</Button>
            <Button variant="secondary" size="md" onClick={() => router.push(resumeHref)}>
              만들던 것 이어서 하기
            </Button>
          </div>
        }
      >
        <p className="text-[15px] leading-relaxed text-ink-2">
          새로 만들면 만들던 메뉴판 내용이 지워져요. 아직 완성하지 않은 메뉴판이라 따로 저장되어 있지 않아요.
        </p>
      </Sheet>
      <Toast message={toast} />
    </Page>
  );
}
