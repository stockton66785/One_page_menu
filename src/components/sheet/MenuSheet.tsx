"use client";

import "./sheet.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Category, Lang, MenuDoc, MenuItem } from "@/lib/types";
import { SIZES, columnsFor } from "@/lib/templates";
import { TEMPLATE_IMPL, type SheetCtx } from "./templates";

type Block =
  | { kind: "cat"; key: string; cat: Category; first: boolean }
  | { kind: "item"; key: string; item: MenuItem; index: number };

interface Group {
  langs: Lang[];
  blocks: Block[];
}

export interface LaidPage {
  group: number;
  first: boolean;
  columns: Block[][];
}

function groupsOf(doc: MenuDoc): Group[] {
  const sets: Lang[][] = doc.design.layout === "perLang" && doc.langs.length > 1 ? doc.langs.map((l) => [l]) : [doc.langs];
  return sets.map((langs) => {
    const blocks: Block[] = [];
    let index = 0;
    doc.categories.forEach((cat, ci) => {
      const items = cat.items.filter((i) => i.nameKo.trim());
      if (!items.length) return;
      blocks.push({ kind: "cat", key: `c-${cat.id}`, cat, first: ci === 0 });
      for (const item of items) blocks.push({ kind: "item", key: `i-${item.id}`, item, index: index++ });
    });
    return { langs, blocks };
  });
}

export function ctxFor(doc: MenuDoc, langs: Lang[]): SheetCtx {
  return { doc, langs, size: doc.design.size, accent: doc.design.accent, k: doc.design.size === "a5" ? 0.84 : 1 };
}

/** 측정된 높이로 페이지를 나눈다 */
function paginate(groups: Group[], heights: Map<string, number>[], avail: { first: number; cont: number }[], cols: number, gap: number): LaidPage[] {
  const pages: LaidPage[] = [];
  groups.forEach((g, gi) => {
    const h = heights[gi];
    let i = 0;
    let first = true;
    if (!g.blocks.length) {
      pages.push({ group: gi, first: true, columns: Array.from({ length: cols }, () => []) });
      return;
    }
    while (i < g.blocks.length) {
      const limit = first ? avail[gi].first : avail[gi].cont;
      const columns: Block[][] = [];
      for (let c = 0; c < cols; c++) {
        const col: Block[] = [];
        let used = 0;
        while (i < g.blocks.length) {
          const b = g.blocks[i];
          const bh = h.get(b.key) ?? 0;
          let need = bh + (col.length ? gap : 0);
          // 분류 제목은 첫 메뉴와 함께 다닌다
          if (b.kind === "cat" && i + 1 < g.blocks.length) need += gap + (h.get(g.blocks[i + 1].key) ?? 0);
          if (col.length && used + need > limit - 1) break;
          col.push(b);
          used += bh + (col.length > 1 ? gap : 0);
          i++;
        }
        columns.push(col);
      }
      pages.push({ group: gi, first, columns });
      first = false;
      if (pages.length > 60) break; // 안전장치
    }
  });
  return pages;
}

export interface SheetLayout {
  pages: LaidPage[];
  groups: Group[];
}

/**
 * 메뉴판 렌더러.
 * - 숨겨진 측정용 화면에서 실제 글꼴로 높이를 잰 뒤 페이지를 나눈다.
 * - renderPage로 원하는 방식(미리보기 축소, 인쇄용 원본 크기)으로 그린다.
 */
export function useSheetLayout(doc: MenuDoc) {
  const groups = useMemo(() => groupsOf(doc), [doc]);
  const impl = TEMPLATE_IMPL[doc.design.template];
  const size = SIZES[doc.design.size];
  const cols = columnsFor(doc.design.template, doc.design.size);
  const measureRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<SheetLayout | null>(null);
  const [fontsTick, setFontsTick] = useState(0);
  const docKey = JSON.stringify(doc);

  const measure = useCallback(() => {
    const root = measureRef.current;
    if (!root) return;
    const heights: Map<string, number>[] = [];
    const avail: { first: number; cont: number }[] = [];
    groups.forEach((g, gi) => {
      const m = new Map<string, number>();
      root.querySelectorAll<HTMLElement>(`[data-g="${gi}"] [data-block]`).forEach((el) => m.set(el.dataset.block!, el.getBoundingClientRect().height));
      heights.push(m);
      const f = root.querySelector<HTMLElement>(`[data-probe="${gi}-first"]`);
      const c = root.querySelector<HTMLElement>(`[data-probe="${gi}-cont"]`);
      const padTop = (el: HTMLElement | null) => (el ? parseFloat(getComputedStyle(el).paddingTop) || 0 : 0);
      avail.push({
        first: (f?.getBoundingClientRect().height ?? size.h) - padTop(f) - sizePad(impl, ctxFor(doc, g.langs)),
        cont: (c?.getBoundingClientRect().height ?? size.h) - padTop(c) - sizePad(impl, ctxFor(doc, g.langs)),
      });
    });
    const gap = impl.blockGap(ctxFor(doc, groups[0]?.langs ?? doc.langs));
    setLayout({ pages: paginate(groups, heights, avail, cols, gap), groups });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey, cols]);

  useLayoutEffect(() => {
    measure();
  }, [measure, fontsTick]);

  useEffect(() => {
    let alive = true;
    const fonts = document.fonts;
    fonts.ready.then(() => alive && setFontsTick((t) => t + 1));
    const onDone = () => alive && setFontsTick((t) => t + 1);
    fonts.addEventListener?.("loadingdone", onDone);
    return () => {
      alive = false;
      fonts.removeEventListener?.("loadingdone", onDone);
    };
  }, [docKey]);

  const colWidthStyle = (ctx: SheetCtx): React.CSSProperties => ({
    display: "grid",
    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
    columnGap: impl.colGap(ctx),
    alignItems: "start",
  });

  const renderColumns = (ctx: SheetCtx, columns: Block[][]) => (
    <div style={colWidthStyle(ctx)}>
      {columns.map((col, ci) => (
        <div key={ci} style={{ display: "flex", flexDirection: "column", gap: impl.blockGap(ctx), padding: impl.colPad?.(ctx), minWidth: 0 }}>
          {col.map((b) => (b.kind === "cat" ? <impl.Cat key={b.key} ctx={ctx} cat={b.cat} first={b.first} /> : <impl.Item key={b.key} ctx={ctx} item={b.item} index={b.index} />))}
        </div>
      ))}
    </div>
  );

  const renderPage = (p: LaidPage, pageNo: number, pageCount: number) => {
    const ctx = ctxFor(doc, groups[p.group].langs);
    return (
      <div className={`sheet ${impl.className}`} style={{ width: size.w, height: size.h }} lang="ko">
        <impl.Page ctx={ctx} first={p.first} pageNo={pageNo} pageCount={pageCount}>
          {renderColumns(ctx, p.columns)}
        </impl.Page>
      </div>
    );
  };

  /** 화면 밖에 그리는 측정용 요소 */
  const measureLayer = (
    <div ref={measureRef} aria-hidden="true" style={{ position: "fixed", left: -20000, top: 0, visibility: "hidden", pointerEvents: "none" }}>
      {groups.map((g, gi) => {
        const ctx = ctxFor(doc, g.langs);
        return (
          <div key={gi} data-g={gi}>
            {(["first", "cont"] as const).map((kind) => (
              <div key={kind} className={`sheet ${impl.className}`} style={{ width: size.w, height: size.h }}>
                <impl.Page ctx={ctx} first={kind === "first"} pageNo={1} pageCount={2} contentRef={(el: HTMLDivElement | null) => el?.setAttribute("data-probe", `${gi}-${kind}`)}>
                  {null}
                </impl.Page>
              </div>
            ))}
            <div className={`sheet ${impl.className}`} style={{ width: size.w, height: "auto", overflow: "visible" }}>
              <impl.Page ctx={ctx} first pageNo={1} pageCount={1}>
                <div style={colWidthStyle(ctx)}>
                  <div style={{ display: "flex", flexDirection: "column", padding: impl.colPad?.(ctx), minWidth: 0 }}>
                    {g.blocks.map((b) => (
                      <div key={b.key} data-block={b.key} style={{ display: "flow-root" }}>
                        {b.kind === "cat" ? <impl.Cat ctx={ctx} cat={b.cat} first={b.first} /> : <impl.Item ctx={ctx} item={b.item} index={b.index} />}
                      </div>
                    ))}
                  </div>
                </div>
              </impl.Page>
            </div>
          </div>
        );
      })}
    </div>
  );

  return { layout, renderPage, measureLayer, size };
}

/** 단 상단 여백(colPad) 만큼 쓸 수 있는 높이를 줄인다 */
function sizePad(impl: (typeof TEMPLATE_IMPL)[keyof typeof TEMPLATE_IMPL], ctx: SheetCtx) {
  const pad = impl.colPad?.(ctx);
  if (!pad) return 0;
  return parseFloat(pad.split(" ")[0]) || 0;
}
