"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Banner, BottomBar, Button, Icon, Page, Sheet, TopBar } from "@/components/ui";
import { ProgressOverlay } from "@/components/ScanOverlay";
import { useDraft } from "@/lib/store";
import { MARKET_PRICE, formatPrice, normalizePrice } from "@/lib/i18n";
import { translateDraft, buildTranslateRequest } from "@/lib/api";
import type { Category } from "@/lib/types";

export default function ReviewStep() {
  const router = useRouter();
  const { draft, dispatch, hydrated } = useDraft();
  const [demo, setDemo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<Category | null>(null);
  const [priceFocus, setPriceFocus] = useState<string | null>(null);
  const [reorder, setReorder] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!draft.categories.length) {
      router.replace("/make/photo");
      return;
    }
    dispatch({ type: "step", step: "review" });
    setDemo(sessionStorage.getItem("hanjang:demo") === "1");
  }, [hydrated, draft.categories.length, router, dispatch]);

  if (!hydrated || !draft.categories.length) return <Page><TopBar title="메뉴 확인" step={2} backHref="/make/photo" /></Page>;

  const named = draft.categories.flatMap((c) => c.items.filter((i) => i.nameKo.trim()));
  const issues = named.filter((i) => i.issue).length;
  const noPrice = named.filter((i) => !i.price).length;
  const scanned = !draft.manual && named.length > 0;

  const addItem = (catId: string) => {
    dispatch({ type: "addItem", catId });
    // 새로 생긴 항목에 바로 커서
    setTimeout(() => {
      const cat = document.querySelector(`[data-cat="${catId}"]`);
      const inputs = cat?.querySelectorAll<HTMLInputElement>("input[data-name]");
      const last = inputs?.[inputs.length - 1];
      last?.focus();
      last?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 30);
  };

  const proceed = async () => {
    setError(null);
    // 이름 없는 빈 줄과 빈 분류는 정리
    const cleaned = draft.categories
      .map((c) => ({ ...c, nameKo: c.nameKo.trim() || "메뉴", items: c.items.filter((i) => i.nameKo.trim()) }))
      .filter((c) => c.items.length);
    if (!cleaned.length) return;
    const next = { ...draft, categories: cleaned };
    dispatch({ type: "setCategories", categories: cleaned });
    const req = buildTranslateRequest(next);
    if (!req.items.length && !req.categories.length) {
      // 이미 완성한 메뉴판을 고치는 중이면 바로 완성 화면으로
      router.push(draft.savedId ? "/make/done" : "/make/translate");
      return;
    }
    setBusy(true);
    const ac = new AbortController();
    abortRef.current = ac;
    const r = await translateDraft(next, ac.signal);
    setBusy(false);
    if (r.ok) {
      dispatch({ type: "setCategories", categories: r.categories });
      if (r.demo) sessionStorage.setItem("hanjang:demo", "1");
      router.push("/make/translate");
    } else if (r.error !== "aborted") {
      setError(r.message);
    }
  };

  return (
    <Page>
      <TopBar title="메뉴 확인" step={2} backHref="/make/photo" />

      <section className="px-5 pt-5 flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-[22px] font-extrabold tracking-tight">{scanned ? `메뉴 ${named.length}개를 찾았어요` : "메뉴를 입력해 주세요"}</h2>
          {named.length > 1 ? (
            <button
              type="button"
              aria-pressed={reorder}
              onClick={() => setReorder((r) => !r)}
              className={`shrink-0 min-h-11 px-3.5 rounded-full text-[14px] font-medium border ${reorder ? "bg-brand text-white border-brand" : "bg-surface border-line-strong"}`}
            >
              {reorder ? "순서 바꾸기 끝" : "순서 바꾸기"}
            </button>
          ) : null}
        </div>
        <p className="text-[14px] leading-relaxed text-muted">
          {scanned ? "메뉴 이름과 가격이 맞는지 봐주세요. 회색 칸을 누르면 바로 고칠 수 있어요." : "메뉴 이름과 가격을 적어주세요. 가격은 숫자만 적으면 돼요."}
        </p>
      </section>

      <div className="px-5 pt-4 flex flex-col gap-2.5">
        {demo ? (
          <Banner tone="brand" icon="info">
            <b>체험 모드</b>예요. 지금은 실제 사진 대신 예시 메뉴를 보여드려요.
          </Banner>
        ) : null}
        {issues ? (
          <Banner tone="warn">
            <b>{issues}개는 글씨가 흐려서</b> 확인이 필요해요. 노란 칸을 확인해 주세요.
          </Banner>
        ) : null}
      </div>

      {draft.categories.map((cat) => (
        <section key={cat.id} data-cat={cat.id} className="px-5 pt-6 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <label className="flex-1 min-w-0 flex items-center gap-1.5 h-11 rounded-lg px-2 -mx-2 hover:bg-line/40 focus-within:bg-surface focus-within:ring-2 focus-within:ring-brand cursor-text">
              <span className="sr-only-custom">분류 이름</span>
              <input
                data-cat-name
                value={cat.nameKo}
                onChange={(e) => dispatch({ type: "updateCategory", id: cat.id, patch: { nameKo: e.target.value } })}
                placeholder="분류 이름 (예: 식사)"
                maxLength={20}
                className="flex-1 min-w-0 bg-transparent outline-none text-[16px] font-extrabold placeholder:font-normal placeholder:text-faint"
              />
              <Icon name="pencil" size={15} className="text-faint shrink-0" />
            </label>
            <span className="text-[12px] text-muted shrink-0">{cat.items.filter((i) => i.nameKo.trim()).length}개</span>
            {draft.categories.length > 1 ? (
              <button
                type="button"
                aria-label={`${cat.nameKo || "분류"} 분류 삭제`}
                onClick={() => (cat.items.some((i) => i.nameKo.trim()) ? setConfirmDel(cat) : dispatch({ type: "deleteCategory", id: cat.id }))}
                className="w-11 h-11 -mr-2.5 flex items-center justify-center text-faint hover:text-danger"
              >
                <Icon name="trash" size={18} />
              </button>
            ) : null}
          </div>

          {reorder
            ? cat.items.map((it, idx) => (
                <div key={it.id} className="flex items-center gap-1 rounded-xl bg-surface border border-line pl-3.5 pr-1 py-1">
                  <span className="flex-1 min-w-0 text-[16px] font-medium truncate">{it.nameKo || "(이름 없음)"}</span>
                  <button
                    type="button"
                    aria-label={`${it.nameKo} 위로`}
                    disabled={idx === 0}
                    onClick={() => dispatch({ type: "moveItem", catId: cat.id, id: it.id, dir: -1 })}
                    className="w-11 h-11 flex items-center justify-center rounded-lg text-ink disabled:text-line-strong hover:bg-bg"
                  >
                    <Icon name="up" size={22} />
                  </button>
                  <button
                    type="button"
                    aria-label={`${it.nameKo} 아래로`}
                    disabled={idx === cat.items.length - 1}
                    onClick={() => dispatch({ type: "moveItem", catId: cat.id, id: it.id, dir: 1 })}
                    className="w-11 h-11 flex items-center justify-center rounded-lg text-ink disabled:text-line-strong hover:bg-bg"
                  >
                    <Icon name="down" size={22} />
                  </button>
                </div>
              ))
            : cat.items.map((it, idx) => (
            <div key={it.id} className="flex flex-col gap-1">
              <div className={`flex items-center gap-1.5 rounded-xl bg-surface pl-2.5 pr-1 py-2 border ${it.issue ? "border-warn-field border-[1.5px]" : "border-line"}`}>
                <label className="flex-1 min-w-0 h-10 flex items-center gap-1.5 rounded-lg bg-field border border-[#DADDD8] px-2.5 cursor-text focus-within:border-brand focus-within:bg-surface">
                  <span className="sr-only-custom">메뉴 이름</span>
                  <input
                    id={`name-${it.id}`}
                    data-name
                    value={it.nameKo}
                    onChange={(e) => dispatch({ type: "updateItem", catId: cat.id, id: it.id, patch: { nameKo: e.target.value } })}
                    placeholder={`메뉴 이름${idx === 0 ? " (예: 김치찌개)" : ""}`}
                    maxLength={40}
                    enterKeyHint="next"
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                      e.preventDefault();
                      document.getElementById(`price-${it.id}`)?.focus();
                    }}
                    className="flex-1 min-w-0 bg-transparent outline-none font-medium placeholder:font-normal placeholder:text-faint placeholder:text-[14px]"
                  />
                  <Icon name="pencil" size={14} className="text-faint shrink-0" />
                </label>
                <label className="w-[108px] shrink-0 flex items-center gap-1">
                  <span className="sr-only-custom">{it.nameKo || "메뉴"} 가격</span>
                  <input
                    id={`price-${it.id}`}
                    inputMode="numeric"
                    onFocus={() => setPriceFocus(it.id)}
                    onBlur={() => setPriceFocus((f) => (f === it.id ? null : f))}
                    value={formatPrice(it.price)}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter") return;
                      e.preventDefault();
                      const all = Array.from(document.querySelectorAll<HTMLInputElement>("input[data-name]"));
                      const next = all[all.findIndex((x) => x.id === `name-${it.id}`) + 1];
                      if (next) next.focus();
                      else (e.target as HTMLInputElement).blur();
                    }}
                    onChange={(e) =>
                      dispatch({ type: "updateItem", catId: cat.id, id: it.id, patch: { price: it.price === MARKET_PRICE && e.target.value.length < 2 ? "" : normalizePrice(e.target.value), issue: undefined } })
                    }
                    placeholder="가격"
                    enterKeyHint="done"
                    className={`w-full h-10 rounded-lg px-2 text-right outline-none border focus:border-brand focus:bg-surface placeholder:text-faint placeholder:text-[14px] ${
                      it.issue ? "bg-warn-bg border-warn-field" : "bg-field border-[#DADDD8]"
                    }`}
                  />
                  <span className={`text-[14px] text-muted ${it.price === MARKET_PRICE ? "invisible" : ""}`}>원</span>
                </label>
                <button
                  type="button"
                  aria-label={`${it.nameKo || "빈"} 메뉴 삭제`}
                  onClick={() => dispatch({ type: "deleteItem", catId: cat.id, id: it.id })}
                  className="w-10 h-11 shrink-0 flex items-center justify-center text-faint hover:text-danger"
                >
                  <Icon name="close" size={16} stroke={2.4} />
                </button>
              </div>
              {it.issue ? <span className="text-[12.5px] text-warn-strong pl-1">{it.issue}</span> : null}
              {priceFocus === it.id && !it.price ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => dispatch({ type: "updateItem", catId: cat.id, id: it.id, patch: { price: MARKET_PRICE, issue: undefined } })}
                    className="min-h-10 px-3.5 rounded-full border border-line-strong bg-surface text-[14px]"
                  >
                    가격 대신 &apos;시가&apos;로 표시
                  </button>
                </div>
              ) : null}
            </div>
          ))}

          {reorder ? null : (
          <button
            type="button"
            onClick={() => addItem(cat.id)}
            className="h-12 rounded-xl border-[1.5px] border-dashed border-[#B9BEB8] text-[15px] text-ink-2 flex items-center justify-center gap-1.5 hover:bg-surface"
          >
            <Icon name="plus" size={18} />
            {cat.nameKo ? `${cat.nameKo}에 메뉴 추가` : "메뉴 추가"}
          </button>
          )}
        </section>
      ))}

      <div className="px-5 pt-6">
        <button
          type="button"
          onClick={() => {
            dispatch({ type: "addCategory" });
            setTimeout(() => {
              const cats = document.querySelectorAll<HTMLInputElement>("input[data-cat-name]");
              const last = cats[cats.length - 1];
              last?.focus();
              last?.scrollIntoView({ block: "center", behavior: "smooth" });
            }, 30);
          }}
          className="w-full h-12 rounded-xl bg-surface border border-line text-[15px] font-medium flex items-center justify-center gap-1.5"
        >
          <Icon name="plus" size={18} />
          분류 추가 <span className="text-muted font-normal text-[13px]">(예: 음료, 디저트)</span>
        </button>
      </div>

      {error ? (
        <div className="px-5 pt-5" role="alert">
          <Banner tone="warn">{error}</Banner>
        </div>
      ) : null}

      <BottomBar>
        {!named.length ? (
          <p className="text-[13px] text-warn-strong text-center mb-2">메뉴를 1개 이상 적어주세요</p>
        ) : noPrice ? (
          <p className="text-[13px] text-muted text-center mb-2">가격이 비어 있는 메뉴 {noPrice}개는 가격 없이 들어가요</p>
        ) : null}
        {reorder ? (
          <Button className="w-full" onClick={() => setReorder(false)}>
            순서 바꾸기 끝
          </Button>
        ) : (
          <Button className="w-full" disabled={!named.length} onClick={proceed}>
            {error ? "다시 시도하기" : draft.savedId && !buildTranslateRequest(draft).items.length && !buildTranslateRequest(draft).categories.length ? "고친 내용 저장하기" : "이대로 번역하기"}
          </Button>
        )}
      </BottomBar>

      <ProgressOverlay
        open={busy}
        title="번역하고 있어요"
        messages={["음식 이름을 살펴보는 중…", "외국인 손님이 알기 쉽게 설명을 붙이는 중…", "주의할 재료를 확인하는 중…", "거의 다 됐어요…"]}
        hint={`메뉴 ${named.length}개 · 보통 10~30초 걸려요`}
        onCancel={() => {
          abortRef.current?.abort();
          setBusy(false);
        }}
      />

      <Sheet
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        title="분류를 지울까요?"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" size="md" className="flex-1" onClick={() => setConfirmDel(null)}>
              그대로 두기
            </Button>
            <Button
              size="md"
              className="flex-1 !bg-danger"
              onClick={() => {
                if (confirmDel) dispatch({ type: "deleteCategory", id: confirmDel.id });
                setConfirmDel(null);
              }}
            >
              지우기
            </Button>
          </div>
        }
      >
        <p className="text-[15px] leading-relaxed text-ink-2">
          &apos;{confirmDel?.nameKo || "이름 없는 분류"}&apos;와 그 안의 메뉴 {confirmDel?.items.filter((i) => i.nameKo.trim()).length}개가 모두 지워져요.
        </p>
      </Sheet>
    </Page>
  );
}
