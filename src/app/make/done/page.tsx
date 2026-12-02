"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Banner, Button, Icon, LinkButton, Page, Spinner, Toast } from "@/components/ui";
import { MenuPreview, MenuViewer } from "@/components/sheet/MenuPreview";
import { itemsNeedingTranslation, useDraft } from "@/lib/store";
import { docOf, renderFile, saveDoc } from "@/lib/api";
import { editUrl, rememberDoc } from "@/lib/history";
import { useToast } from "@/lib/useToast";

type SaveState = "idle" | "saving" | "saved" | "error";

function fileBase(name: string) {
  const s = name.trim().replace(/[\\/:*?"<>|]+/g, "").slice(0, 30);
  return s ? `${s}_메뉴판` : "메뉴판";
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 60000);
}

export default function DoneStep() {
  const router = useRouter();
  const { draft, dispatch, hydrated } = useDraft();
  const [save, setSave] = useState<SaveState>("idle");
  const [busy, setBusy] = useState<null | "pdf" | "png">(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [viewer, setViewer] = useState(false);
  const [pages, setPages] = useState(1);
  const [toast, showToast] = useToast();
  const saving = useRef(false);
  const doc = useMemo(() => docOf(draft), [draft]);

  const doSave = useCallback(async () => {
    if (saving.current) return;
    saving.current = true;
    setSave("saving");
    const r = await saveDoc(draft);
    saving.current = false;
    if (r.ok) {
      dispatch({ type: "saved", id: r.id });
      rememberDoc({ id: r.id, shopName: draft.shopName, count: draft.categories.reduce((n, c) => n + c.items.length, 0), at: Date.now() });
      setSave("saved");
    } else setSave("error");
  }, [draft, dispatch]);

  useEffect(() => {
    if (!hydrated) return;
    if (!draft.categories.length) {
      router.replace("/make/photo");
      return;
    }
    if (itemsNeedingTranslation(draft) > 0) {
      router.replace("/make/translate");
      return;
    }
    dispatch({ type: "step", step: "done" });
    if (!draft.savedId || draft.dirty) doSave();
    else setSave("saved");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  if (!hydrated || !draft.categories.length) return <Page>{null}</Page>;

  const link = draft.savedId ? editUrl(draft.savedId) : "";

  const getFile = async (format: "pdf" | "png") => {
    setFileError(null);
    setBusy(format);
    const r = await renderFile(doc, format);
    setBusy(null);
    if (r.ok) {
      download(r.blob, `${fileBase(draft.shopName)}.${format}`);
      showToast(format === "pdf" ? "PDF를 받았어요. 다운로드 폴더를 확인해 주세요." : "이미지를 받았어요. 사진첩이나 다운로드 폴더를 확인해 주세요.");
    } else setFileError(r.message);
  };

  const share = async () => {
    if (!link) return;
    const data = { title: `${draft.shopName || "우리 가게"} 메뉴판 수정 링크`, text: "이 링크로 들어가면 메뉴판을 언제든 고칠 수 있어요.", url: link };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    copy();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      showToast("링크를 복사했어요. 카카오톡 '나에게 보내기'에 붙여넣어 두세요.");
    } catch {
      showToast("복사가 안 되면 아래 주소를 길게 눌러 복사해 주세요.");
    }
  };

  return (
    <Page>
      <header className="h-14 px-2 flex items-center justify-between">
        <LinkButton href="/make/design" variant="ghost" size="md" className="!no-underline !px-3 gap-1">
          <Icon name="back" size={20} /> 디자인
        </LinkButton>
        <LinkButton href="/" variant="ghost" size="md" className="!no-underline !px-3">
          처음으로
        </LinkButton>
      </header>

      <section className="px-5 flex flex-col items-center gap-2 text-center">
        <span className="w-[52px] h-[52px] rounded-full bg-brand text-white flex items-center justify-center">
          <Icon name="check" size={26} stroke={2.6} />
        </span>
        <h1 className="mt-1 text-[23px] font-extrabold tracking-tight">메뉴판이 완성됐어요</h1>
        <p className="text-[14px] text-muted">{pages > 1 ? `모두 ${pages}장이에요. ` : ""}PDF로 받아서 바로 인쇄하세요</p>
      </section>

      <section className="px-5 pt-5">
        <MenuPreview doc={doc} maxHeight={340} onPageCount={setPages} onOpen={() => setViewer(true)} />
      </section>

      <section className="px-5 pt-5 flex flex-col gap-2.5">
        <Button onClick={() => getFile("pdf")} disabled={!!busy} aria-busy={busy === "pdf"}>
          {busy === "pdf" ? <Spinner size={20} /> : <Icon name="download" />}
          {busy === "pdf" ? "PDF 만드는 중… (10초쯤)" : "인쇄용 PDF 받기"}
        </Button>
        <Button variant="secondary" size="md" className="h-[52px]" onClick={() => getFile("png")} disabled={!!busy} aria-busy={busy === "png"}>
          {busy === "png" ? <Spinner size={18} /> : <Icon name="image" />}
          {busy === "png" ? "이미지 만드는 중…" : "이미지로 저장"} <span className="text-[13px] text-muted font-normal">카톡·SNS용</span>
        </Button>
        {fileError ? (
          <div role="alert" className="flex flex-col gap-2">
            <Banner tone="warn">{fileError}</Banner>
            <Button variant="secondary" size="md" onClick={() => window.open("/print?auto=1", "_blank")}>
              <Icon name="printer" /> 휴대폰·컴퓨터로 바로 인쇄하기
            </Button>
          </div>
        ) : null}
      </section>

      <section className="mx-5 mt-5 rounded-2xl bg-surface border border-line p-4 flex flex-col gap-3">
        <div>
          <h2 className="text-[16px] font-extrabold">가격이 바뀌면 여기서 고치세요</h2>
          <p className="text-[13.5px] leading-relaxed text-muted mt-0.5">회원가입 없이도, 이 링크로 언제든 다시 고칠 수 있어요. 잃어버리지 않게 카카오톡 등으로 보내두세요.</p>
        </div>
        {save === "saving" ? (
          <p className="text-[14px] text-muted flex items-center gap-2">
            <Spinner size={16} /> 링크 만드는 중…
          </p>
        ) : save === "error" ? (
          <div className="flex flex-col gap-2">
            <Banner tone="warn">수정 링크를 만들지 못했어요. 인터넷 연결을 확인해 주세요. (메뉴판 PDF는 그대로 받을 수 있어요)</Banner>
            <Button size="sm" variant="secondary" onClick={doSave}>
              <Icon name="refresh" size={16} /> 다시 시도
            </Button>
          </div>
        ) : link ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Button size="sm" onClick={share}>
                <Icon name="share" size={18} /> 공유하기
              </Button>
              <Button size="sm" variant="secondary" onClick={copy}>
                <Icon name="copy" size={18} /> 링크 복사
              </Button>
            </div>
            <p className="text-[12.5px] text-muted break-all select-all bg-bg rounded-lg px-3 py-2">{link}</p>
          </>
        ) : null}
      </section>

      <section className="mx-5 mt-4 flex flex-col gap-2">
        <h2 className="text-[15px] font-bold px-1">고칠 곳이 있나요?</h2>
        <div className="grid grid-cols-3 gap-2">
          {[
            ["/make/review", "메뉴·가격"],
            ["/make/translate", "번역"],
            ["/make/design", "디자인"],
          ].map(([href, label]) => (
            <LinkButton key={href} href={href} variant="secondary" size="md" className="!text-[14px] !px-2">
              {label}
            </LinkButton>
          ))}
        </div>
      </section>

      <div className="mx-5 mt-5 flex gap-2 items-start">
        <Icon name="printer" size={16} className="text-muted shrink-0 mt-0.5" />
        <p className="text-[13px] leading-relaxed text-muted">
          편의점·인쇄소에서 출력할 땐 <b className="text-ink-2">&apos;실제 크기(100%)&apos;</b>로 인쇄해야 글씨가 잘리지 않아요. 코팅하면 오래 써요.
        </p>
      </div>

      <div className="mt-6 mb-8 flex justify-center">
        <button
          type="button"
          className="min-h-11 text-[14px] text-muted underline underline-offset-4"
          onClick={() => {
            if (save !== "saved" && !window.confirm("이 메뉴판의 수정 링크가 아직 만들어지지 않았어요. 그래도 새로 만들까요? (PDF를 받아두셨다면 괜찮아요)")) return;
            dispatch({ type: "reset" });
            router.push("/");
          }}
        >
          다른 메뉴판 새로 만들기
        </button>
      </div>

      {viewer ? <MenuViewer doc={doc} onClose={() => setViewer(false)} /> : null}
      <Toast message={toast} />
    </Page>
  );
}
