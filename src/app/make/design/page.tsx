"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Banner, BottomBar, Button, Icon, Page, TopBar } from "@/components/ui";
import { MenuPreview, MenuViewer } from "@/components/sheet/MenuPreview";
import { TemplateThumb } from "@/components/TemplateThumb";
import { itemsNeedingTranslation, useDraft } from "@/lib/store";
import { SIZES, TEMPLATES, recommendTemplate, templateMeta } from "@/lib/templates";
import { docOf } from "@/lib/api";
import type { LangLayout, SheetSize } from "@/lib/types";

export default function DesignStep() {
  const router = useRouter();
  const { draft, dispatch, hydrated } = useDraft();
  const [pages, setPages] = useState(1);
  const [viewer, setViewer] = useState(false);
  const rec = useMemo(() => recommendTemplate(draft.categories), [draft.categories]);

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
    dispatch({ type: "step", step: "design" });
    if (!draft.design.picked && draft.design.template !== rec) {
      dispatch({ type: "design", patch: { template: rec, accent: templateMeta(rec).accents[0].value } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, rec]);

  const doc = useMemo(() => docOf(draft), [draft]);
  if (!hydrated || !draft.categories.length) return <Page><TopBar title="디자인 고르기" step={4} backHref="/make/translate" /></Page>;

  const meta = templateMeta(draft.design.template);
  const multi = draft.langs.length > 1;

  return (
    <Page>
      <TopBar title="디자인 고르기" step={4} backHref="/make/translate" />

      <section className="px-5 pt-5 flex flex-col gap-2">
        <h2 className="text-[21px] font-extrabold tracking-tight">가게 분위기에 맞는 디자인</h2>
        <span className="self-start flex items-center gap-1.5 text-[13px] font-medium text-brand bg-brand-soft px-2.5 py-1 rounded-full">
          <Icon name="sparkle" size={14} />
          메뉴를 보고 &apos;{templateMeta(rec).name}&apos;을 추천했어요
        </span>
      </section>

      <section className="px-5 pt-4">
        <div className="rounded-2xl bg-[#E9EBE7] p-3">
          <MenuPreview doc={doc} maxHeight={330} onPageCount={setPages} onOpen={() => setViewer(true)} />
        </div>
        {pages > 1 ? (
          <div className="mt-3">
            <Banner tone="info" icon="info">
              메뉴가 많아서 <b>{pages}장</b>으로 나뉘어요.
              {draft.design.size === "a4p" ? " 'A4 가로'로 바꾸면 한 장에 더 많이 들어가요." : draft.design.size === "a5" ? " 'A4'로 바꾸면 장 수가 줄어요." : ""}
            </Banner>
          </div>
        ) : null}
      </section>

      <section className="px-5 pt-4 flex flex-col gap-2.5" aria-labelledby="tpl-h">
        <h3 id="tpl-h" className="text-[16px] font-extrabold">
          템플릿 <span className="text-[13px] font-normal text-muted">옆으로 넘겨서 골라보세요</span>
        </h3>
        <div className="flex gap-2.5 overflow-x-auto snap-x scroll-pl-5 -mx-5 px-5 pb-1 [scrollbar-width:none]">
          {TEMPLATES.map((t) => {
            const on = draft.design.template === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => dispatch({ type: "design", patch: { template: t.id, accent: t.accents[0].value, picked: true } })}
                className={`relative w-[140px] shrink-0 snap-start rounded-xl p-2 pb-2.5 flex flex-col gap-1 text-left bg-surface border-2 transition-colors ${on ? "border-brand" : "border-line"}`}
              >
                <TemplateThumb id={t.id} accent={on ? draft.design.accent : t.accents[0].value} />
                {t.id === rec ? <span className="absolute top-3.5 right-3.5 text-[11px] font-bold text-white bg-brand px-1.5 py-0.5 rounded">추천</span> : null}
                <span className="text-[15px] font-bold mt-0.5 flex items-center gap-1">
                  {t.name}
                  {on ? <Icon name="check" size={16} stroke={3} className="text-brand" /> : null}
                </span>
                <span className="text-[12px] text-muted leading-snug">{t.fits}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="px-5 pt-6 flex flex-col gap-2.5" aria-labelledby="color-h">
        <h3 id="color-h" className="text-[16px] font-extrabold">
          {draft.design.template === "bunsik" ? "바탕색" : "포인트 색"}
        </h3>
        <div className="flex gap-3">
          {meta.accents.map((a) => {
            const on = draft.design.accent === a.value;
            return (
              <button
                key={a.value}
                type="button"
                aria-pressed={on}
                aria-label={a.label}
                onClick={() => dispatch({ type: "design", patch: { accent: a.value, picked: true } })}
                className="flex flex-col items-center gap-1 min-w-14"
              >
                <span className={`w-11 h-11 rounded-full flex items-center justify-center border-[3px] ${on ? "border-ink" : "border-transparent"}`}>
                  <span className="w-8 h-8 rounded-full border border-black/10 flex items-center justify-center" style={{ background: a.value }}>
                    {on ? <Icon name="check" size={16} stroke={3} className={draft.design.template === "bunsik" ? "text-ink" : "text-white"} /> : null}
                  </span>
                </span>
                <span className={`text-[12px] ${on ? "font-bold" : "text-muted"}`}>{a.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="px-5 pt-6 flex flex-col gap-2.5" aria-labelledby="size-h">
        <h3 id="size-h" className="text-[16px] font-extrabold">
          크기
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(SIZES) as SheetSize[]).map((s) => {
            const on = draft.design.size === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => dispatch({ type: "design", patch: { size: s } })}
                className={`min-h-[52px] rounded-[10px] border-2 text-[14px] leading-tight ${on ? "border-brand bg-brand-soft font-bold" : "border-line bg-surface text-ink-2"}`}
              >
                {SIZES[s].label}
                {SIZES[s].sub ? <span className="block text-[11px] text-muted font-normal">{SIZES[s].sub}</span> : null}
              </button>
            );
          })}
        </div>
      </section>

      {multi ? (
        <section className="px-5 pt-6 flex flex-col gap-2.5" role="radiogroup" aria-labelledby="layout-h">
          <h3 id="layout-h" className="text-[16px] font-extrabold">
            언어 배치
          </h3>
          {(
            [
              ["combined", "한 장에 모두 함께", "한국어 아래에 외국어를 같이 적어요"],
              ["perLang", "언어별로 따로", "언어마다 따로 만들어서 손님 나라에 맞게 건네요 (설명 문구도 들어가요)"],
            ] as [LangLayout, string, string][]
          ).map(([v, t, d]) => {
            const on = draft.design.layout === v;
            return (
              <label key={v} className={`min-h-14 rounded-xl border-2 bg-surface px-3.5 py-2.5 flex items-center gap-3 cursor-pointer ${on ? "border-brand" : "border-line"}`}>
                <input type="radio" name="layout" checked={on} onChange={() => dispatch({ type: "design", patch: { layout: v } })} className="w-5 h-5 accent-brand shrink-0" />
                <span className="flex flex-col">
                  <span className="text-[15px] font-bold">{t}</span>
                  <span className="text-[12.5px] text-muted leading-snug">{d}</span>
                </span>
              </label>
            );
          })}
        </section>
      ) : null}

      <section className="px-5 pt-6">
        <label className="min-h-14 rounded-xl border-2 border-line bg-surface px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer">
          <span className="flex flex-col">
            <span className="text-[15px] font-bold">주의 재료(알레르기) 표시</span>
            <span className="text-[12.5px] text-muted leading-snug">메뉴마다 들어간 재료와 안내 문구를 넣어요</span>
          </span>
          <input
            type="checkbox"
            checked={draft.design.showAllergens}
            onChange={(e) => dispatch({ type: "design", patch: { showAllergens: e.target.checked } })}
            className="w-6 h-6 accent-brand shrink-0"
          />
        </label>
      </section>

      <BottomBar>
        <Button className="w-full" onClick={() => router.push("/make/done")}>
          이 디자인으로 완성하기
        </Button>
      </BottomBar>

      {viewer ? <MenuViewer doc={doc} onClose={() => setViewer(false)} /> : null}
    </Page>
  );
}
