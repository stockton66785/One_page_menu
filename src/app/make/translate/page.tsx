"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Banner, BottomBar, Button, Icon, Page, Sheet, Toast, TopBar } from "@/components/ui";
import { ProgressOverlay } from "@/components/ScanOverlay";
import { itemsNeedingTranslation, useDraft } from "@/lib/store";
import { ALLERGENS, LANG_INFO, SHEET_TEXT, allergenList, formatPrice } from "@/lib/i18n";
import { translateDraft } from "@/lib/api";
import { useToast } from "@/lib/useToast";
import type { AllergenCode, Category, Lang, MenuItem } from "@/lib/types";

export default function TranslateStep() {
  const router = useRouter();
  const { draft, dispatch, hydrated } = useDraft();
  const [tab, setTab] = useState<Lang>("en");
  const [editing, setEditing] = useState<{ cat: Category; item: MenuItem } | null>(null);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demo, setDemo] = useState(false);
  const [confirmRedo, setConfirmRedo] = useState(false);
  const [toast, showToast] = useToast();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!draft.categories.length) {
      router.replace("/make/photo");
      return;
    }
    dispatch({ type: "step", step: "translate" });
    setDemo(sessionStorage.getItem("hanjang:demo") === "1");
  }, [hydrated, draft.categories.length, router, dispatch]);

  useEffect(() => {
    if (draft.langs.length && !draft.langs.includes(tab)) setTab(draft.langs[0]);
  }, [draft.langs, tab]);

  if (!hydrated || !draft.categories.length) return <Page><TopBar title="번역 결과" step={3} backHref="/make/review" /></Page>;

  const missing = itemsNeedingTranslation(draft);
  const total = draft.categories.reduce((n, c) => n + c.items.length, 0);

  const runTranslate = async (force = false) => {
    setError(null);
    setBusy(true);
    const ac = new AbortController();
    abortRef.current = ac;
    const r = await translateDraft(draft, ac.signal, force);
    setBusy(false);
    if (r.ok) {
      dispatch({ type: "setCategories", categories: r.categories });
      showToast(force ? "처음부터 다시 번역했어요" : "번역을 마쳤어요");
    } else if (r.error !== "aborted") setError(r.message);
  };

  const guessed = draft.categories.some((c) => c.items.some((i) => i.allergensGuessed && i.allergens.length));

  return (
    <Page>
      <TopBar title="번역 결과" step={3} backHref="/make/review" />

      <section className="px-5 pt-5 flex flex-col gap-1.5">
        <h2 className="text-[22px] font-extrabold tracking-tight">{missing ? "번역이 덜 끝났어요" : "번역이 끝났어요"}</h2>
        <p className="text-[14px] leading-relaxed text-muted">외국인 손님이 보게 될 내용이에요. 이상한 곳은 연필을 눌러 고쳐주세요.</p>
      </section>

      {draft.langs.length > 1 ? (
        <div role="tablist" aria-label="언어" className="mx-5 mt-4 bg-[#E9EBE7] rounded-xl p-1 grid gap-1" style={{ gridTemplateColumns: `repeat(${draft.langs.length}, minmax(0, 1fr))` }}>
          {draft.langs.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={tab === l}
              onClick={() => setTab(l)}
              className={`h-11 rounded-[9px] text-[15px] transition-colors ${tab === l ? "bg-surface font-bold shadow-sm" : "text-muted font-medium"}`}
            >
              {LANG_INFO[l].native}
            </button>
          ))}
        </div>
      ) : null}

      <div className="px-5 pt-3 flex flex-col gap-2.5">
        {demo ? (
          <Banner tone="brand" icon="info">
            <b>체험 모드</b>예요. 기본 사전에 있는 메뉴만 번역되고, 나머지는 소리 나는 대로 적었어요.
          </Banner>
        ) : null}
        {missing ? (
          <div className="rounded-xl border border-warn-line bg-warn-bg p-3.5 flex flex-col gap-2.5">
            <p className="text-[14px] text-warn-ink">
              <b>메뉴 {missing}개</b>가 아직 번역되지 않았어요. 이름을 바꿨거나 언어를 추가하면 이렇게 돼요.
            </p>
            <Button size="sm" onClick={() => runTranslate()}>
              지금 번역하기
            </Button>
          </div>
        ) : (
          <Banner tone="warn">
            음식 설명과 <b>주의 재료</b>는 AI가 메뉴 이름을 보고 추정한 거예요. 실제 재료와 다르면 꼭 고쳐주세요.
          </Banner>
        )}
        {error ? (
          <div role="alert">
            <Banner tone="warn">{error}</Banner>
          </div>
        ) : null}
      </div>

      {draft.categories.map((cat) => (
        <section key={cat.id} className="px-5 pt-6 flex flex-col gap-2">
          <button type="button" onClick={() => setEditingCat(cat)} className="self-start min-h-11 flex items-center gap-2 text-left -mx-1 px-1 rounded-lg hover:bg-line/40">
            <span className="text-[15px] font-extrabold">{cat.nameKo}</span>
            <span className="text-[14px] text-muted">· {cat.tr[tab] || "번역 없음"}</span>
            <Icon name="pencil" size={14} className="text-faint" />
          </button>
          {cat.items.map((it) => {
            const t = it.tr[tab];
            const stale = it.trSource !== it.nameKo.trim() || !t?.name;
            return (
              <article key={it.id} className={`rounded-xl bg-surface border pl-3.5 pr-1.5 py-3 flex gap-1.5 ${stale ? "border-warn-field" : "border-line"}`}>
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="text-[12.5px] text-muted">
                    {it.nameKo}
                    {it.price ? ` · ${formatPrice(it.price)}${it.price === "시가" ? "" : "원"}` : " · 가격 없음"}
                  </span>
                  {stale ? (
                    <span className="text-[15px] font-bold text-warn-strong">번역 필요</span>
                  ) : (
                    <>
                      <span lang={tab} className="text-[16px] font-bold leading-snug">
                        {t!.name}
                      </span>
                      {tab === "en" && it.roman && it.roman.toLowerCase() !== t!.name.toLowerCase() ? <span className="text-[12.5px] text-muted">{it.roman}</span> : null}
                      {t!.desc ? (
                        <span lang={tab} className="text-[13.5px] leading-snug text-ink-2">
                          {t!.desc}
                        </span>
                      ) : null}
                    </>
                  )}
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {it.spicy ? <span className="text-[12px] font-bold text-[#A3260F] bg-[#FDECEA] px-2 py-0.5 rounded-md">{SHEET_TEXT[tab].spicy}</span> : null}
                    {it.allergens.length ? (
                      <span className="text-[12px] text-ink-2 bg-[#F0F1EE] px-2 py-0.5 rounded-md">
                        <span lang={tab}>
                          {SHEET_TEXT[tab].contains} {allergenList(it.allergens, tab)}
                        </span>{" "}
                        <span className="text-muted">({allergenList(it.allergens, "ko")})</span>
                      </span>
                    ) : (
                      <span className="text-[12px] text-muted bg-[#F0F1EE] px-2 py-0.5 rounded-md">주의 재료 없음</span>
                    )}
                    {it.allergensGuessed && it.allergens.length ? <span className="text-[12px] text-warn-strong px-1 py-0.5">AI 추정</span> : null}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`${it.nameKo} 번역 고치기`}
                  onClick={() => setEditing({ cat, item: it })}
                  className="w-11 h-11 shrink-0 flex items-center justify-center text-muted rounded-full hover:bg-bg"
                >
                  <Icon name="pencil" size={18} />
                </button>
              </article>
            );
          })}
        </section>
      ))}

      <div className="px-5 pt-6 flex justify-center">
        <button type="button" onClick={() => setConfirmRedo(true)} className="min-h-11 text-[14px] text-muted underline underline-offset-4 flex items-center gap-1.5">
          <Icon name="refresh" size={15} />
          번역을 처음부터 다시 하기
        </button>
      </div>

      <BottomBar>
        {guessed ? <p className="text-[12.5px] text-muted text-center mb-2">&apos;AI 추정&apos; 표시는 고치거나 확인하면 사라져요</p> : null}
        {draft.savedId && !missing ? (
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1 !px-2" onClick={() => router.push("/make/design")}>
              디자인 바꾸기
            </Button>
            <Button className="flex-[1.4] !px-2" onClick={() => router.push("/make/done")}>
              저장하고 완성
            </Button>
          </div>
        ) : (
          <Button className="w-full" disabled={!!missing} onClick={() => router.push("/make/design")}>
            {missing ? `번역이 필요한 메뉴 ${missing}개` : "디자인 고르기"}
          </Button>
        )}
      </BottomBar>

      {editing ? (
        <ItemEditor
          key={editing.item.id + tab}
          lang={tab}
          langs={draft.langs}
          cat={editing.cat}
          item={draft.categories.find((c) => c.id === editing.cat.id)?.items.find((i) => i.id === editing.item.id) ?? editing.item}
          onClose={() => setEditing(null)}
          onSave={(p) => {
            const { cat, item } = editing;
            for (const [l, v] of Object.entries(p.tr) as [Lang, { name: string; desc: string }][]) {
              dispatch({ type: "updateItemTr", catId: cat.id, id: item.id, lang: l, patch: v });
            }
            dispatch({ type: "updateItem", catId: cat.id, id: item.id, patch: { spicy: p.spicy, trSource: item.nameKo.trim() } });
            dispatch({ type: "setAllergens", catId: cat.id, id: item.id, allergens: p.allergens });
            setEditing(null);
            showToast("고쳤어요");
          }}
        />
      ) : null}

      {editingCat ? (
        <CategoryEditor
          cat={draft.categories.find((c) => c.id === editingCat.id) ?? editingCat}
          langs={draft.langs}
          onClose={() => setEditingCat(null)}
          onSave={(tr) => {
            dispatch({ type: "updateCategory", id: editingCat.id, patch: { tr, trSource: editingCat.nameKo.trim() } });
            setEditingCat(null);
            showToast("고쳤어요");
          }}
        />
      ) : null}

      <Sheet
        open={confirmRedo}
        onClose={() => setConfirmRedo(false)}
        title="처음부터 다시 번역할까요?"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" size="md" className="flex-1" onClick={() => setConfirmRedo(false)}>
              그만두기
            </Button>
            <Button
              size="md"
              className="flex-1"
              onClick={() => {
                setConfirmRedo(false);
                runTranslate(true);
              }}
            >
              다시 번역
            </Button>
          </div>
        }
      >
        <p className="text-[15px] leading-relaxed text-ink-2">직접 고친 번역도 새 번역으로 바뀌어요. 직접 고친 주의 재료와 매움 표시는 그대로 둬요.</p>
      </Sheet>

      <ProgressOverlay
        open={busy}
        title="번역하고 있어요"
        messages={["음식 이름을 살펴보는 중…", "외국인 손님이 알기 쉽게 설명을 붙이는 중…", "주의할 재료를 확인하는 중…", "거의 다 됐어요…"]}
        hint={`메뉴 ${total}개 · 보통 10~30초 걸려요`}
        onCancel={() => {
          abortRef.current?.abort();
          setBusy(false);
        }}
      />
      <Toast message={toast} />
    </Page>
  );
}

function ItemEditor({
  lang,
  langs,
  cat,
  item,
  onClose,
  onSave,
}: {
  lang: Lang;
  langs: Lang[];
  cat: Category;
  item: MenuItem;
  onClose: () => void;
  onSave: (p: { tr: Partial<Record<Lang, { name: string; desc: string }>>; spicy: boolean; allergens: AllergenCode[] }) => void;
}) {
  const [tr, setTr] = useState<Partial<Record<Lang, { name: string; desc: string }>>>(() =>
    Object.fromEntries(langs.map((l) => [l, { name: item.tr[l]?.name ?? "", desc: item.tr[l]?.desc ?? "" }])),
  );
  const [spicy, setSpicy] = useState(item.spicy);
  const [allergens, setAllergens] = useState<AllergenCode[]>(item.allergens);
  const ordered = [lang, ...langs.filter((l) => l !== lang)];
  const emptyName = ordered.some((l) => !tr[l]?.name.trim());

  return (
    <Sheet
      open
      onClose={onClose}
      title={`${item.nameKo} 고치기`}
      footer={
        <Button className="w-full" disabled={emptyName} onClick={() => onSave({ tr, spicy, allergens })}>
          {emptyName ? "외국어 이름을 모두 적어주세요" : "저장"}
        </Button>
      }
    >
      <p className="text-[13px] text-muted -mt-1 mb-3">{cat.nameKo}</p>
      <div className="flex flex-col gap-5">
        {ordered.map((l) => (
          <fieldset key={l} className="flex flex-col gap-2">
            <legend className="text-[14px] font-bold mb-1.5">{LANG_INFO[l].native}</legend>
            <label className="flex flex-col gap-1">
              <span className="text-[13px] text-muted">이름</span>
              <input
                lang={l}
                value={tr[l]?.name ?? ""}
                onChange={(e) => setTr((p) => ({ ...p, [l]: { ...p[l]!, name: e.target.value } }))}
                maxLength={60}
                className="h-12 rounded-xl border border-line-strong bg-field px-3 focus:bg-surface focus:border-brand outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[13px] text-muted">한 줄 설명 · 비워도 돼요 (언어별로 따로 만들 때 메뉴판에 들어가요)</span>
              <textarea
                lang={l}
                value={tr[l]?.desc ?? ""}
                onChange={(e) => setTr((p) => ({ ...p, [l]: { ...p[l]!, desc: e.target.value } }))}
                maxLength={120}
                rows={2}
                className="rounded-xl border border-line-strong bg-field px-3 py-2.5 focus:bg-surface focus:border-brand outline-none resize-none"
              />
            </label>
          </fieldset>
        ))}

        <label className="flex items-center justify-between gap-3 min-h-14 rounded-xl border border-line px-3.5 cursor-pointer">
          <span>
            <span className="text-[15px] font-bold block">매운 메뉴</span>
            <span className="text-[12.5px] text-muted">메뉴판에 &apos;{SHEET_TEXT[lang].spicy}&apos; 표시가 붙어요</span>
          </span>
          <input type="checkbox" checked={spicy} onChange={(e) => setSpicy(e.target.checked)} className="w-6 h-6 accent-brand" />
        </label>

        <fieldset>
          <legend className="text-[15px] font-bold">주의 재료 (알레르기)</legend>
          <p className="text-[12.5px] text-muted mt-0.5 mb-2.5">들어가는 재료를 모두 골라주세요. 메뉴판에는 손님 나라 말로 표시돼요.</p>
          <div className="grid grid-cols-2 gap-1.5">
            {ALLERGENS.map((a) => {
              const on = allergens.includes(a.code);
              return (
                <label key={a.code} className={`min-h-11 flex items-center gap-2 rounded-lg border px-2.5 py-1.5 cursor-pointer text-[14px] ${on ? "border-brand bg-brand-soft font-medium" : "border-line"}`}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setAllergens((p) => (on ? p.filter((x) => x !== a.code) : [...p, a.code]))}
                    className="w-5 h-5 accent-brand shrink-0"
                  />
                  {a.ko}
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>
    </Sheet>
  );
}

function CategoryEditor({ cat, langs, onClose, onSave }: { cat: Category; langs: Lang[]; onClose: () => void; onSave: (tr: Partial<Record<Lang, string>>) => void }) {
  const [tr, setTr] = useState<Partial<Record<Lang, string>>>(() => Object.fromEntries(langs.map((l) => [l, cat.tr[l] ?? ""])));
  const empty = langs.some((l) => !tr[l]?.trim());
  return (
    <Sheet
      open
      onClose={onClose}
      title={`분류 '${cat.nameKo}' 번역`}
      footer={
        <Button className="w-full" disabled={empty} onClick={() => onSave(tr)}>
          {empty ? "모든 언어를 적어주세요" : "저장"}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        {langs.map((l) => (
          <label key={l} className="flex flex-col gap-1">
            <span className="text-[14px] font-bold">{LANG_INFO[l].native}</span>
            <input
              lang={l}
              value={tr[l] ?? ""}
              onChange={(e) => setTr((p) => ({ ...p, [l]: e.target.value }))}
              maxLength={30}
              className="h-12 rounded-xl border border-line-strong bg-field px-3 focus:bg-surface focus:border-brand outline-none"
            />
          </label>
        ))}
      </div>
    </Sheet>
  );
}
