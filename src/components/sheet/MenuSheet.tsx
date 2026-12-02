"use client";

import "./sheet.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Category, Lang, MenuDoc, MenuItem } from "@/lib/types";
import { SIZES, columnOptions } from "@/lib/templates";
import { TEMPLATE_IMPL, type SheetCtx } from "./templates";

type Block =
  | { kind: "cat"; key: string; cat: Category; first: boolean }
  | { kind: "item"; key: string; item: MenuItem; index: number; cat: Category };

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
      for (const item of items) blocks.push({ kind: "item", key: `i-${item.id}`, item, index: index++, cat });
    });
    return { langs, blocks };
  });
}

export function ctxFor(doc: MenuDoc, langs: Lang[], fit = 1): SheetCtx {
  return { doc, langs, size: doc.design.size, accent: doc.design.accent, k: (doc.design.size === "a5" ? 0.84 : 1) * fit };
}

/** 장 수를 줄일 수 있으면 조금씩 작게 (최소 글자 크기 12px는 지킴) */
const FITS = [1, 0.93, 0.86];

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
      // 분류가 다음 장으로 이어지면 새 장 맨 위에 분류 제목을 한 번 더
      const head = g.blocks[i];
      let carry: Block | null = null;
      if (!first && head.kind === "item") {
        const key = `c-${head.cat.id}-p${pages.length}`;
        h.set(key, h.get(`c-${head.cat.id}`) ?? 0);
        carry = { kind: "cat", key, cat: head.cat, first: false };
      }
      for (let c = 0; c < cols; c++) {
        const col: Block[] = [];
        let used = 0;
        if (c === 0 && carry) {
          col.push(carry);
          used += h.get(carry.key) ?? 0;
        }
        while (i < g.blocks.length) {
          const b = g.blocks[i];
          const bh = h.get(b.key) ?? 0;
          let need = bh + (col.length ? gap : 0);
          // 분류 제목은 첫 메뉴와 함께 다닌다
          if (b.kind === "cat" && i + 1 < g.blocks.length) need += gap + (h.get(g.blocks[i + 1].key) ?? 0);
          const minBlocks = c === 0 && carry ? 1 : 0;
          if (col.length > minBlocks && used + need > limit - 1) break;
          col.push(b);
          used += bh + (col.length > 1 ? gap : 0);
          i++;
        }
        columns.push(col);
      }
      pages.push({ group: gi, first, columns: cols > 1 ? balance(columns, h, gap, limit, cols) : columns });
      first = false;
      if (pages.length > 60) break; // 안전장치
    }
  });
  return pages;
}

/**
 * 한 페이지 안의 블록을 단 높이가 비슷하도록 다시 나눈다.
 * 분류가 시작되는 곳에서 나누는 것을 우선하고, 분류 제목이 단 맨 아래에 홀로 남지 않게 한다.
 */
function balance(columns: Block[][], h: Map<string, number>, gap: number, limit: number, cols: number): Block[][] {
  const blocks = columns.flat();
  const n = blocks.length;
  if (n < 2) return columns;
  const hs = blocks.map((b) => h.get(b.key) ?? 0);
  const colH = (a: number, b: number) => {
    let s = 0;
    for (let i = a; i < b; i++) s += hs[i] + (i > a ? gap : 0);
    return s;
  };
  // i번째 블록 앞에서 나눌 수 있는가 (분류 제목 바로 뒤에서는 못 나눔)
  const canBreak = (i: number) => i > 0 && i < n && blocks[i - 1].kind !== "cat";
  const penalty = (i: number) => (blocks[i].kind === "cat" ? 0 : 60);
  let best: { cost: number; cuts: number[] } | null = null;
  const consider = (cuts: number[]) => {
    const bounds = [0, ...cuts, n];
    let worst = 0;
    for (let k = 0; k < bounds.length - 1; k++) {
      const ch = colH(bounds[k], bounds[k + 1]);
      if (ch > limit - 1) return;
      worst = Math.max(worst, ch);
    }
    const cost = worst + cuts.reduce((s, c) => s + penalty(c), 0);
    if (!best || cost < best.cost) best = { cost, cuts };
  };
  if (cols === 2) {
    for (let i = 1; i < n; i++) if (canBreak(i)) consider([i]);
  } else {
    for (let i = 1; i < n; i++) {
      if (!canBreak(i)) continue;
      for (let j = i + 1; j < n; j++) if (canBreak(j)) consider([i, j]);
      consider([i]);
    }
  }
  // 나누지 않고 한 단에 다 들어가도 괜찮으면 그대로 (짧은 메뉴판)
  consider([]);
  if (!best) return columns;
  const b = best as { cost: number; cuts: number[] };
  const bounds = [0, ...b.cuts, n];
  const out: Block[][] = [];
  for (let k = 0; k < cols; k++) out.push(k < bounds.length - 1 ? blocks.slice(bounds[k], bounds[k + 1]) : []);
  return out;
}

export interface SheetLayout {
  pages: LaidPage[];
  groups: Group[];
  fit: number;
  cols: number;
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
  const colOpts = columnOptions(doc.design.template, doc.design.size);
  const colKey = colOpts.join();
  const measureRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<SheetLayout | null>(null);
  const [fontsTick, setFontsTick] = useState(0);
  const docKey = JSON.stringify(doc);

  const measure = useCallback(() => {
    const root = measureRef.current;
    if (!root) return;
    let chosen: SheetLayout | null = null;
    outer: for (const cols of colOpts) for (const fit of FITS) {
      const heights: Map<string, number>[] = [];
      const avail: { first: number; cont: number }[] = [];
      groups.forEach((g, gi) => {
        const scope = root.querySelector<HTMLElement>(`[data-g="${gi}"][data-fit="${fit}"][data-cols="${cols}"]`);
        const m = new Map<string, number>();
        scope?.querySelectorAll<HTMLElement>("[data-block]").forEach((el) => m.set(el.dataset.block!, el.getBoundingClientRect().height));
        heights.push(m);
        const f = scope?.querySelector<HTMLElement>(`[data-probe="first"]`) ?? null;
        const c = scope?.querySelector<HTMLElement>(`[data-probe="cont"]`) ?? null;
        const padTop = (el: HTMLElement | null) => (el ? parseFloat(getComputedStyle(el).paddingTop) || 0 : 0);
        const ctx = ctxFor(doc, g.langs, fit);
        avail.push({
          first: (f?.getBoundingClientRect().height ?? size.h) - padTop(f) - sizePad(impl, ctx),
          cont: (c?.getBoundingClientRect().height ?? size.h) - padTop(c) - sizePad(impl, ctx),
        });
      });
      const gap = impl.blockGap(ctxFor(doc, groups[0]?.langs ?? doc.langs, fit));
      const pages = paginate(groups, heights, avail, cols, gap);
      if (!chosen || pages.length < chosen.pages.length) chosen = { pages, groups, fit, cols };
      // 각 언어 묶음이 한 장씩이면 더 줄일 필요 없음
      if (pages.length <= groups.length) break outer;
    }
    setLayout(chosen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey, colKey]);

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

  const colWidthStyle = (ctx: SheetCtx, cols: number): React.CSSProperties => ({
    display: "grid",
    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
    columnGap: impl.colGap(ctx),
    alignItems: "start",
  });

  const renderColumns = (ctx: SheetCtx, columns: Block[][]) => (
    <div style={colWidthStyle(ctx, columns.length)}>
      {columns.map((col, ci) => (
        <div key={ci} style={{ display: "flex", flexDirection: "column", gap: impl.blockGap(ctx), padding: impl.colPad?.(ctx), minWidth: 0 }}>
          {col.map((b) => (b.kind === "cat" ? <impl.Cat key={b.key} ctx={ctx} cat={b.cat} first={b.first} /> : <impl.Item key={b.key} ctx={ctx} item={b.item} index={b.index} />))}
        </div>
      ))}
    </div>
  );

  const renderPage = (p: LaidPage, pageNo: number, pageCount: number) => {
    const ctx = ctxFor(doc, groups[p.group].langs, layout?.fit ?? 1);
    // 언어별로 따로 만들 때는 언어마다 1쪽부터 센다
    if (layout && groups.length > 1) {
      const same = layout.pages.filter((x) => x.group === p.group);
      pageNo = same.indexOf(p) + 1;
      pageCount = same.length;
    }
    return (
      <div className={`sheet ${impl.className}`} style={{ width: size.w, height: size.h }} lang="ko">
        <impl.Page ctx={ctx} first={p.first} pageNo={pageNo} pageCount={pageCount}>
          {renderColumns(ctx, p.columns)}
        </impl.Page>
      </div>
    );
  };

  /** 화면 밖에 그리는 측정용 요소 (배율별로 하나씩) */
  const measureLayer = (
    <div ref={measureRef} aria-hidden="true" style={{ position: "fixed", left: -20000, top: 0, visibility: "hidden", pointerEvents: "none" }}>
      {colOpts.flatMap((cols) => FITS.flatMap((fit) =>
        groups.map((g, gi) => {
          const ctx = ctxFor(doc, g.langs, fit);
          return (
            <div key={`${cols}-${fit}-${gi}`} data-g={gi} data-fit={fit} data-cols={cols}>
              {(["first", "cont"] as const).map((kind) => (
                <div key={kind} className={`sheet ${impl.className}`} style={{ width: size.w, height: size.h }}>
                  <impl.Page ctx={ctx} first={kind === "first"} pageNo={1} pageCount={2} contentRef={(el: HTMLDivElement | null) => el?.setAttribute("data-probe", kind)}>
                    {null}
                  </impl.Page>
                </div>
              ))}
              <div className={`sheet ${impl.className}`} style={{ width: size.w, height: "auto", overflow: "visible" }}>
                <impl.Page ctx={ctx} first pageNo={1} pageCount={1}>
                  <div style={colWidthStyle(ctx, cols)}>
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
        }),
      ))}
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
