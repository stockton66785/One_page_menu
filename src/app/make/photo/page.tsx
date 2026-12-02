"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Banner, BottomBar, Button, Icon, Page, Toast, TopBar } from "@/components/ui";
import { LANG_INFO } from "@/lib/i18n";
import { ALL_LANGS } from "@/lib/types";
import { newCategory, useDraft } from "@/lib/store";
import { MAX_PHOTOS, filesToPhotos } from "@/lib/image";
import { useToast } from "@/lib/useToast";
import { ScanOverlay } from "@/components/ScanOverlay";
import { scanPhotos } from "@/lib/api";

export default function PhotoStep() {
  const router = useRouter();
  const { draft, dispatch, photos, setPhotos, hydrated } = useDraft();
  const albumRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [toast, showToast] = useToast(3200);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const manual = !!draft.manual || photos.length === 0;

  useEffect(() => {
    dispatch({ type: "step", step: "photo" });
    const n = sessionStorage.getItem("hanjang:notice");
    if (n) {
      sessionStorage.removeItem("hanjang:notice");
      showToast(n);
    }
  }, [dispatch, showToast]);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const { photos: added, error } = await filesToPhotos(files, photos.length);
    if (added.length) {
      setPhotos((p) => [...p, ...added]);
      if (draft.manual) dispatch({ type: "load", draft: { ...draft, manual: false } });
    }
    if (error) showToast(error);
  };

  const noLang = draft.langs.length === 0;

  const startManual = () => {
    if (noLang) return;
    if (!draft.categories.length) dispatch({ type: "load", draft: { ...draft, manual: true, categories: [newCategory("메뉴")] } });
    router.push("/make/review");
  };

  const startScan = async () => {
    if (noLang || !photos.length) return;
    setError(null);
    setScanning(true);
    const ac = new AbortController();
    abortRef.current = ac;
    const res = await scanPhotos(photos, ac.signal);
    setScanning(false);
    if (res.ok) {
      dispatch({ type: "load", draft: { ...draft, manual: false, categories: res.categories, dirty: true, updatedAt: Date.now() } });
      if (res.demo) sessionStorage.setItem("hanjang:demo", "1");
      setPhotos([]);
      router.push("/make/review");
    } else if (res.error !== "aborted") {
      setError(res.message);
    }
  };

  if (!hydrated) return <Page><TopBar title="사진·언어 선택" step={1} backHref="/" /></Page>;

  return (
    <Page>
      <TopBar title={manual && !photos.length ? "언어 선택" : "사진·언어 선택"} step={1} backHref="/" />

      <section className="px-5 pt-6 flex flex-col gap-3">
        <h2 className="text-[18px] font-extrabold">메뉴판 사진</h2>
        {photos.length ? (
          <div className="flex gap-2.5 overflow-x-auto pb-1 -mx-5 px-5">
            {photos.map((src, i) => (
              <div key={i} className="relative w-28 h-36 shrink-0 rounded-xl overflow-hidden bg-ink">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`메뉴판 사진 ${i + 1}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  aria-label={`사진 ${i + 1} 삭제`}
                  onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}
                  className="absolute right-0 top-0 w-11 h-11 flex items-start justify-end p-1.5"
                >
                  <span className="w-7 h-7 rounded-full bg-black/65 text-white flex items-center justify-center">
                    <Icon name="close" size={14} stroke={3} />
                  </span>
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS ? (
              <button
                type="button"
                onClick={() => albumRef.current?.click()}
                className="w-28 h-36 shrink-0 rounded-xl border-[1.5px] border-dashed border-[#B9BEB8] bg-surface text-muted text-[13px] flex flex-col items-center justify-center gap-1.5"
              >
                <Icon name="plus" size={24} />
                사진 추가
                <span className="text-[11px]">메뉴판이 여러 장이면</span>
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="min-h-24 rounded-xl bg-surface border border-line-strong flex flex-col items-center justify-center gap-1.5 text-[15px] font-medium"
            >
              <Icon name="camera" size={24} className="text-brand" />
              촬영하기
            </button>
            <button
              type="button"
              onClick={() => albumRef.current?.click()}
              className="min-h-24 rounded-xl bg-surface border border-line-strong flex flex-col items-center justify-center gap-1.5 text-[15px] font-medium"
            >
              <Icon name="image" size={24} className="text-brand" />
              앨범에서 고르기
            </button>
          </div>
        )}
        {photos.length ? (
          <Banner tone="info" icon="info">
            글씨가 잘 보이게, 그림자 없이 정면에서 찍으면 더 정확하게 읽어요.
          </Banner>
        ) : (
          <p className="text-[13px] text-muted">
            {draft.categories.length ? "새 사진을 올리면 메뉴를 다시 읽어와요. 지금 메뉴를 고치려면 아래 '다음'을 눌러주세요." : "사진이 없으면 다음 화면에서 메뉴를 직접 입력할 수 있어요."}
          </p>
        )}
        <input ref={albumRef} type="file" accept="image/*" multiple className="sr-only-custom" tabIndex={-1} aria-hidden="true" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only-custom" tabIndex={-1} aria-hidden="true" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
      </section>

      <section className="px-5 pt-7 flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[18px] font-extrabold">번역할 언어</h2>
          <span className="text-[13px] text-muted">여러 개 고를 수 있어요</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {ALL_LANGS.map((l) => {
            const on = draft.langs.includes(l);
            return (
              <button
                key={l}
                type="button"
                aria-pressed={on}
                onClick={() => dispatch({ type: "toggleLang", lang: l })}
                className={`min-h-16 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-left border-2 transition-colors ${
                  on ? "bg-brand-soft border-brand" : "bg-surface border-line"
                }`}
              >
                <span className="flex flex-col gap-0.5">
                  <span className="text-[16px] font-bold">{LANG_INFO[l].native}</span>
                  <span className="text-[12px] text-muted leading-tight">{LANG_INFO[l].ko}</span>
                </span>
                <span className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center ${on ? "bg-brand text-white" : "border-2 border-line-strong"}`}>
                  {on ? <Icon name="check" size={14} stroke={3} /> : null}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="px-5 pt-7 flex flex-col gap-2">
        <label htmlFor="shop" className="text-[18px] font-extrabold">
          가게 이름 <span className="text-[13px] font-normal text-muted">선택</span>
        </label>
        <input
          id="shop"
          type="text"
          value={draft.shopName}
          onChange={(e) => dispatch({ type: "shop", value: e.target.value })}
          placeholder="예: 골목식당"
          maxLength={30}
          autoComplete="organization"
          className="h-[52px] rounded-xl border border-line-strong bg-surface px-3.5 placeholder:text-faint"
        />
        <span className="text-[12px] text-muted">메뉴판 맨 위에 크게 들어가요</span>
      </section>

      {error ? (
        <div className="px-5 pt-5 flex flex-col gap-2" role="alert">
          <Banner tone="warn">{error}</Banner>
          <Button
            variant="secondary"
            size="md"
            onClick={() => {
              setPhotos([]);
              setError(null);
              dispatch({ type: "load", draft: { ...draft, manual: true, categories: draft.categories.length ? draft.categories : [newCategory("메뉴")] } });
              router.push("/make/review");
            }}
          >
            <Icon name="keyboard" /> 사진 없이 직접 입력하기
          </Button>
        </div>
      ) : null}

      <BottomBar>
        {noLang ? <p className="text-[13px] text-warn-strong text-center mb-2">언어를 1개 이상 골라주세요</p> : null}
        {photos.length ? (
          <Button className="w-full" disabled={noLang} onClick={startScan}>
            {error ? "다시 읽어오기" : `메뉴 읽어오기 · ${draft.langs.length}개 언어`}
          </Button>
        ) : (
          <Button className="w-full" disabled={noLang} onClick={startManual}>
            {draft.categories.length ? (
              "다음: 메뉴 확인"
            ) : (
              <>
                <Icon name="keyboard" />
                메뉴 직접 입력하기
              </>
            )}
          </Button>
        )}
      </BottomBar>

      <ScanOverlay
        open={scanning}
        count={photos.length}
        onCancel={() => {
          abortRef.current?.abort();
          setScanning(false);
        }}
      />
      <Toast message={toast} />
    </Page>
  );
}
