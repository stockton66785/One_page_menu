import type { AllergenCode, Category, Lang, MenuDoc, MenuItem, SheetSize, TemplateId } from "@/lib/types";
import { ALLERGENS, KO_SHEET, MARKET_PRICE, SHEET_TEXT, allergenLabel, allergenList, formatPrice } from "@/lib/i18n";

export interface SheetCtx {
  doc: MenuDoc;
  langs: Lang[]; // 이 장에 들어가는 외국어
  size: SheetSize;
  accent: string;
  k: number; // 크기 배율
}

export interface PageProps {
  ctx: SheetCtx;
  first: boolean;
  pageNo: number;
  pageCount: number;
  contentRef?: React.Ref<HTMLDivElement>;
  children: React.ReactNode;
}

export interface TemplateImpl {
  className: string;
  colGap: (c: SheetCtx) => number;
  blockGap: (c: SheetCtx) => number;
  colPad?: (c: SheetCtx) => string;
  Page: (p: PageProps) => React.ReactNode;
  Cat: (p: { ctx: SheetCtx; cat: Category; first: boolean }) => React.ReactNode;
  Item: (p: { ctx: SheetCtx; item: MenuItem; index: number }) => React.ReactNode;
}

const fs = (c: SheetCtx, px: number) => Math.max(12, Math.round(px * c.k * 10) / 10);
const sp = (c: SheetCtx, px: number) => Math.round(px * c.k);

function trName(item: MenuItem, l: Lang) {
  return item.tr[l]?.name || item.roman || item.nameKo;
}
function catLine(cat: Category, langs: Lang[], sep = " · ") {
  return [cat.nameKo, ...langs.map((l) => cat.tr[l]).filter(Boolean)].join(sep);
}
function showDesc(c: SheetCtx) {
  return c.langs.length === 1;
}
function title(c: SheetCtx) {
  return c.doc.shopName.trim() || "메뉴";
}
function menuWords(c: SheetCtx) {
  return c.langs.map((l) => SHEET_TEXT[l].menu);
}
/** 외국어가 3개 이상이면 알레르기를 번호(①②…)로 표시하고 아래에 번호표를 둔다 */
function codeMode(c: SheetCtx) {
  return c.langs.length >= 3;
}
const CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲";
function allergenNo(code: AllergenCode) {
  return CIRCLED[ALLERGENS.findIndex((a) => a.code === code)] ?? "";
}
function allergyLine(c: SheetCtx, item: MenuItem) {
  if (!c.doc.design.showAllergens || !item.allergens.length) return null;
  if (codeMode(c)) {
    const sorted = [...item.allergens].sort((a, b) => ALLERGENS.findIndex((x) => x.code === a) - ALLERGENS.findIndex((x) => x.code === b));
    return [<span key="code">※ {sorted.map(allergenNo).join("")}</span>];
  }
  return c.langs.map((l) => (
    <span key={l} lang={l}>
      {SHEET_TEXT[l].contains} {allergenList(item.allergens, l)}
    </span>
  ));
}
/** 알레르기 표시: 언어마다 한 줄씩 (번호 방식이면 한 줄) */
function Allergy({ c, item, color }: { c: SheetCtx; item: MenuItem; color: string }) {
  const lines = allergyLine(c, item);
  if (!lines) return null;
  return <div style={{ display: "flex", flexDirection: "column", fontSize: 12, lineHeight: 1.45, color, marginTop: 1 }}>{lines}</div>;
}
function usedAllergens(c: SheetCtx): AllergenCode[] {
  const set = new Set<AllergenCode>();
  for (const cat of c.doc.categories) for (const it of cat.items) if (it.nameKo.trim()) it.allergens.forEach((a) => set.add(a));
  return ALLERGENS.map((a) => a.code).filter((code) => set.has(code));
}
function Notes({ c, style, lineStyle }: { c: SheetCtx; style?: React.CSSProperties; lineStyle?: React.CSSProperties }) {
  const lines: { lang: string; text: string }[] = [];
  if (c.doc.design.showAllergens) {
    lines.push({ lang: "ko", text: KO_SHEET.allergyNote });
    for (const l of c.langs) lines.push({ lang: l, text: SHEET_TEXT[l].allergyNote });
  }
  const legend = c.doc.design.showAllergens && codeMode(c) ? usedAllergens(c) : [];
  return (
    <div style={style}>
      {legend.length ? (
        <div style={{ ...lineStyle, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 14, rowGap: 0, marginBottom: 4 }}>
          {legend.map((code) => (
            <span key={code} style={{ whiteSpace: "nowrap" }}>
              {allergenNo(code)} {allergenLabel(code, "ko")}
              {c.langs.map((l) => (
                <span key={l} lang={l}>
                  {" · "}
                  {allergenLabel(code, l)}
                </span>
              ))}
            </span>
          ))}
        </div>
      ) : null}
      {lines.map((x) => (
        <div key={x.lang} lang={x.lang} style={lineStyle}>
          {x.text}
        </div>
      ))}
    </div>
  );
}
/** 가격: 숫자는 쉼표, '시가'는 손님 언어로 함께 */
function Price({ c, price }: { c: SheetCtx; price: string }) {
  if (price !== MARKET_PRICE) return <>{formatPrice(price)}</>;
  const words = c.langs.map((l) => SHEET_TEXT[l].market).filter((v, i, a) => a.indexOf(v) === i);
  return (
    <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end", lineHeight: 1.15 }}>
      <span>{MARKET_PRICE}</span>
      <span style={{ fontSize: 12, opacity: 0.9, whiteSpace: "nowrap", fontWeight: 500, letterSpacing: 0 }}>{words.join(" · ")}</span>
    </span>
  );
}
function priceNote(c: SheetCtx) {
  return [KO_SHEET.priceNote, ...c.langs.map((l) => SHEET_TEXT[l].priceNote)].join(" · ");
}
function PageNo({ p, color }: { p: PageProps; color: string }) {
  if (p.pageCount < 2) return null;
  return (
    <span style={{ position: "absolute", right: sp(p.ctx, 28), bottom: sp(p.ctx, 18), fontSize: 12, color }}>
      {p.pageNo} / {p.pageCount}
    </span>
  );
}

/* ───────────────────────── 노포·한식 ───────────────────────── */
const nopo: TemplateImpl = {
  className: "t-nopo",
  colGap: (c) => sp(c, 44),
  blockGap: () => 0,
  Page: (p) => {
    const c = p.ctx;
    return (
      <>
        <div style={{ position: "absolute", inset: 0, background: "#F3EBDD" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", height: "100%", padding: `${sp(c, 56)}px ${sp(c, 60)}px ${sp(c, 40)}px`, color: "#2B2118" }}>
          {p.first ? (
            <header style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: sp(c, 6), paddingBottom: sp(c, 16), borderBottom: `2px solid ${c.accent}` }}>
              <span style={{ fontSize: fs(c, 13), letterSpacing: 6, color: c.accent, fontWeight: 700 }}>{menuWords(c).join(" · ")}</span>
              <h1 style={{ margin: 0, fontSize: fs(c, 46), fontWeight: 900, letterSpacing: sp(c, 6), lineHeight: 1.2 }}>{title(c)}</h1>
              <span style={{ fontSize: fs(c, 12.5), color: "#6B5B49" }}>{priceNote(c)}</span>
            </header>
          ) : (
            <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: sp(c, 8), borderBottom: `1px solid ${c.accent}` }}>
              <span style={{ fontSize: fs(c, 18), fontWeight: 700, letterSpacing: 2 }}>{title(c)}</span>
              <span style={{ fontSize: fs(c, 12), letterSpacing: 4, color: c.accent, fontWeight: 700 }}>{menuWords(c).join(" · ")}</span>
            </header>
          )}
          <div ref={p.contentRef} style={{ flex: 1, minHeight: 0, paddingTop: sp(c, 8) }}>
            {p.children}
          </div>
          <footer style={{ borderTop: "1px solid #BFAE93", paddingTop: sp(c, 10), textAlign: "center" }}>
            <Notes c={c} lineStyle={{ fontSize: 12, lineHeight: 1.55, color: "#5E4F3F" }} />
          </footer>
          <PageNo p={p} color="#6B5B49" />
        </div>
      </>
    );
  },
  Cat: ({ ctx: c, cat }) => (
    <h2 style={{ margin: 0, padding: `${sp(c, 16)}px 0 ${sp(c, 2)}px`, fontSize: fs(c, 15), letterSpacing: 2, color: c.accent, fontWeight: 700, lineHeight: 1.4 }}>
      {catLine(cat, c.langs)}
    </h2>
  ),
  Item: ({ ctx: c, item }) => (
    <div style={{ padding: `${sp(c, 10)}px 0`, borderBottom: "1px dashed #BFAE93", display: "flex", flexDirection: "column", gap: sp(c, 2) }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
        <span style={{ fontSize: fs(c, 20), fontWeight: 700, lineHeight: 1.35 }}>{item.nameKo}</span>
        {item.price ? <span style={{ fontSize: fs(c, 18), fontWeight: 700, whiteSpace: "nowrap" }}><Price c={c} price={item.price} /></span> : null}
      </div>
      {c.langs.map((l, i) => (
        <div key={l} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span lang={l} style={{ fontSize: fs(c, i === 0 ? 15 : 14), fontWeight: i === 0 ? 500 : 400, lineHeight: 1.4 }}>
            {trName(item, l)}
          </span>
          {i === 0 && item.spicy ? (
            <span lang={l} style={{ fontSize: 12, fontWeight: 700, color: "#fff", background: c.accent, padding: "1px 7px", borderRadius: 3, lineHeight: 1.5 }}>
              {c.langs.map((x) => SHEET_TEXT[x].spicy).filter((v, j, a) => a.indexOf(v) === j).join(" · ")}
            </span>
          ) : null}
        </div>
      ))}
      {showDesc(c) && item.tr[c.langs[0]]?.desc ? (
        <span lang={c.langs[0]} style={{ fontSize: fs(c, 12.5), color: "#5E4F3F", lineHeight: 1.45 }}>
          {item.tr[c.langs[0]]!.desc}
        </span>
      ) : null}
      <Allergy c={c} item={item} color="#5E4F3F" />
    </div>
  ),
};

/* ───────────────────────── 포차·술집 ───────────────────────── */
const pocha: TemplateImpl = {
  className: "t-pocha",
  colGap: (c) => sp(c, 40),
  blockGap: () => 0,
  Page: (p) => {
    const c = p.ctx;
    return (
      <>
        <div style={{ position: "absolute", inset: 0, background: "#141414" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", height: "100%", padding: `${sp(c, 52)}px ${sp(c, 60)}px ${sp(c, 40)}px`, color: "#F4F1EA" }}>
          {p.first ? (
            <header style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 20, paddingBottom: sp(c, 16), borderBottom: `${sp(c, 6)}px solid ${c.accent}` }}>
              <h1 className="display" style={{ margin: 0, fontSize: fs(c, 72), lineHeight: 1.05, letterSpacing: -1 }}>
                {title(c)}
              </h1>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, paddingBottom: 4, textAlign: "right" }}>
                <span style={{ fontSize: fs(c, 15), fontWeight: 900, letterSpacing: 4, color: c.accent }}>{menuWords(c).join(" · ")}</span>
                <span style={{ fontSize: 12, color: "#BDB9B0" }}>{priceNote(c)}</span>
              </div>
            </header>
          ) : (
            <header style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", paddingBottom: sp(c, 8), borderBottom: `3px solid ${c.accent}` }}>
              <span className="display" style={{ fontSize: fs(c, 30) }}>
                {title(c)}
              </span>
              <span style={{ fontSize: 12, fontWeight: 900, letterSpacing: 4, color: c.accent }}>{menuWords(c).join(" · ")}</span>
            </header>
          )}
          <div ref={p.contentRef} style={{ flex: 1, minHeight: 0, paddingTop: sp(c, 4) }}>
            {p.children}
          </div>
          <footer style={{ paddingTop: sp(c, 10), textAlign: "center" }}>
            <Notes c={c} lineStyle={{ fontSize: 12, lineHeight: 1.55, color: "#BDB9B0" }} />
          </footer>
          <PageNo p={p} color="#BDB9B0" />
        </div>
      </>
    );
  },
  Cat: ({ ctx: c, cat }) => (
    <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", columnGap: 14, rowGap: 2, padding: `${sp(c, 18)}px 0 ${sp(c, 6)}px` }}>
      <h2 className="display" style={{ margin: 0, fontSize: fs(c, 28), lineHeight: 1.2 }}>
        {cat.nameKo}
      </h2>
      <span style={{ fontSize: fs(c, 13), fontWeight: 700, letterSpacing: 2, color: "#BDB9B0" }}>{c.langs.map((l) => cat.tr[l]).filter(Boolean).join(" · ")}</span>
    </div>
  ),
  Item: ({ ctx: c, item, index }) => (
    <div style={{ display: "flex", alignItems: "center", gap: sp(c, 18), padding: `${sp(c, 10)}px 0`, borderTop: "1px solid #333333" }}>
      <span className="display" style={{ width: sp(c, 46), flexShrink: 0, fontSize: fs(c, 30), color: c.accent }}>
        {String(index + 1).padStart(2, "0")}
      </span>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontSize: fs(c, 24), fontWeight: 900, lineHeight: 1.3 }}>{item.nameKo}</span>
          {item.spicy ? (
            <span style={{ fontSize: 12, fontWeight: 700, color: c.accent, border: `1.5px solid ${c.accent}`, padding: "0 7px", borderRadius: 4, lineHeight: 1.6 }}>
              {c.langs.map((x) => SHEET_TEXT[x].spicy).filter((v, j, a) => a.indexOf(v) === j).join(" ")}
            </span>
          ) : null}
        </div>
        {c.langs.length <= 2 ? (
          <span style={{ fontSize: fs(c, 15), lineHeight: 1.4 }}>
            {c.langs.map((l, i) => (
              <span key={l}>
                {i ? <span style={{ color: "#6E6B64" }}> · </span> : null}
                <span lang={l} style={{ color: i === 0 ? "#D6D2C9" : "#BDB9B0", fontSize: i ? fs(c, 14) : undefined }}>
                  {trName(item, l)}
                </span>
              </span>
            ))}
          </span>
        ) : (
          c.langs.map((l, i) => (
            <span key={l} lang={l} style={{ fontSize: fs(c, i === 0 ? 15 : 14), color: i === 0 ? "#D6D2C9" : "#BDB9B0", lineHeight: 1.4 }}>
              {trName(item, l)}
            </span>
          ))
        )}
        {showDesc(c) && item.tr[c.langs[0]]?.desc ? (
          <span lang={c.langs[0]} style={{ fontSize: fs(c, 12.5), color: "#A9A59C", lineHeight: 1.45 }}>
            {item.tr[c.langs[0]]!.desc}
          </span>
        ) : null}
        <Allergy c={c} item={item} color="#A9A59C" />
      </div>
      {item.price ? (
        <span className="display" style={{ fontSize: fs(c, 26), whiteSpace: "nowrap" }}>
          <Price c={c} price={item.price} />
        </span>
      ) : null}
    </div>
  ),
};

/* ───────────────────────── 카페·디저트 ───────────────────────── */
function Cup({ color, size }: { color: string; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 20h24v10a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10z" />
      <path d="M34 23h3a4 4 0 0 1 0 8h-3" />
      <path d="M18 8c-2 3 2 5 0 8M24 6c-2 3 2 5 0 8M30 8c-2 3 2 5 0 8" />
    </svg>
  );
}
const cafe: TemplateImpl = {
  className: "t-cafe",
  colGap: (c) => sp(c, 56),
  blockGap: () => 0,
  Page: (p) => {
    const c = p.ctx;
    const side = 72;
    return (
      <>
        <div style={{ position: "absolute", inset: 0, background: "#FBFAF6" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", height: "100%", padding: `${sp(c, 52)}px ${sp(c, side)}px ${sp(c, 40)}px`, color: "#2A2A28" }}>
          {p.first ? (
            <header style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: sp(c, 8), textAlign: "center" }}>
              <Cup color={c.accent} size={sp(c, 42)} />
              <h1 style={{ margin: 0, fontSize: fs(c, 36), fontWeight: 300, letterSpacing: sp(c, 12), paddingLeft: sp(c, 12), lineHeight: 1.3 }}>{title(c)}</h1>
              <span className="serif-it" style={{ fontSize: fs(c, 19), color: "#55554F" }}>
                {["Menu", ...menuWords(c).filter((w) => w !== "MENU")].join(" · ")}
              </span>
              <span style={{ width: 56, height: 1, background: "#2A2A28", marginTop: sp(c, 4) }} />
              <span style={{ fontSize: 12, color: "#6A6A63" }}>{priceNote(c)}</span>
            </header>
          ) : (
            <header style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: fs(c, 16), letterSpacing: 6, paddingLeft: 6 }}>{title(c)}</span>
              <span style={{ width: 40, height: 1, background: "#2A2A28" }} />
            </header>
          )}
          <div ref={p.contentRef} style={{ flex: 1, minHeight: 0, paddingTop: sp(c, 6) }}>
            {p.children}
          </div>
          <footer style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, textAlign: "center" }}>
            <span style={{ width: 56, height: 1, background: "#2A2A28" }} />
            <Notes c={c} lineStyle={{ fontSize: 12, lineHeight: 1.55, color: "#6A6A63" }} />
          </footer>
          <PageNo p={p} color="#6A6A63" />
        </div>
      </>
    );
  },
  Cat: ({ ctx: c, cat }) => {
    const en = c.langs.includes("en") ? cat.tr.en : undefined;
    return (
      <div style={{ textAlign: "center", padding: `${sp(c, 22)}px 0 ${sp(c, 6)}px`, display: "flex", flexDirection: "column", gap: 2 }}>
        <h2 className={en ? "serif-it" : undefined} style={{ margin: 0, fontSize: fs(c, en ? 22 : 18), fontWeight: 500, letterSpacing: en ? 5 : 6, color: c.accent, fontStyle: "normal", textTransform: "uppercase" }}>
          {en ?? cat.nameKo}
        </h2>
        <span style={{ fontSize: 12, letterSpacing: 2, color: "#6A6A63" }}>
          {[en ? cat.nameKo : null, ...c.langs.filter((l) => l !== "en").map((l) => cat.tr[l])].filter(Boolean).join(" · ")}
        </span>
      </div>
    );
  },
  Item: ({ ctx: c, item }) => {
    const [l0, ...rest] = c.langs;
    return (
      <div style={{ padding: `${sp(c, 6)}px 0`, display: "flex", flexDirection: "column", gap: 1 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <span style={{ fontSize: fs(c, 17), fontWeight: 500 }}>{item.nameKo}</span>
          <span style={{ flex: 1, minWidth: 16, borderBottom: "1px dotted #A8A79E", transform: "translateY(-4px)" }} />
          {item.price ? <span style={{ fontSize: fs(c, 16), fontWeight: 400, whiteSpace: "nowrap" }}><Price c={c} price={item.price} /></span> : null}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
          <span lang={l0} className={l0 === "en" ? "latin" : undefined} style={{ fontSize: fs(c, l0 === "en" ? 17 : 13.5), color: "#4A4A45", lineHeight: 1.3 }}>
            {trName(item, l0)}
          </span>
          {item.spicy ? (
            <span style={{ fontSize: 12, color: c.accent, border: `1px solid ${c.accent}`, borderRadius: 999, padding: "0 7px", lineHeight: 1.5 }}>
              {c.langs.map((x) => SHEET_TEXT[x].spicy).filter((v, j, a) => a.indexOf(v) === j).join(" · ")}
            </span>
          ) : null}
        </div>
        {rest.map((l) => (
          <span key={l} lang={l} style={{ fontSize: fs(c, 13), color: "#6A6A63", lineHeight: 1.45 }}>
            {trName(item, l)}
          </span>
        ))}
        {showDesc(c) && item.tr[l0]?.desc ? (
          <span lang={l0} style={{ fontSize: fs(c, 12.5), color: "#6A6A63", lineHeight: 1.45 }}>
            {item.tr[l0]!.desc}
          </span>
        ) : null}
        <Allergy c={c} item={item} color="#6A6A63" />
      </div>
    );
  },
};

/* ───────────────────────── 분식·캐주얼 ───────────────────────── */
const bunsik: TemplateImpl = {
  className: "t-bunsik",
  colGap: (c) => sp(c, 28),
  blockGap: (c) => sp(c, 16),
  colPad: (c) => `${sp(c, 14)}px ${sp(c, 12)}px 0 0`,
  Page: (p) => {
    const c = p.ctx;
    return (
      <>
        <div style={{ position: "absolute", inset: 0, background: c.accent }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", height: "100%", padding: `${sp(c, 48)}px ${sp(c, 54)}px ${sp(c, 40)}px`, color: "#111111" }}>
          {p.first ? (
            <header style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: sp(c, 8) }}>
              <span style={{ background: "#111", color: c.accent, fontSize: fs(c, 16), padding: "5px 14px", borderRadius: 999, transform: "rotate(-2deg)" }}>{menuWords(c).join(" · ")}</span>
              <h1 style={{ margin: 0, fontSize: fs(c, 64), fontWeight: 400, lineHeight: 1.08, letterSpacing: -2 }}>{title(c)}</h1>
              <span style={{ fontSize: fs(c, 15) }}>{priceNote(c)}</span>
            </header>
          ) : (
            <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: fs(c, 32), lineHeight: 1.1 }}>{title(c)}</span>
              <span style={{ background: "#111", color: c.accent, fontSize: 13, padding: "4px 12px", borderRadius: 999 }}>{menuWords(c).join(" · ")}</span>
            </header>
          )}
          <div ref={p.contentRef} style={{ flex: 1, minHeight: 0, paddingTop: sp(c, 8) }}>
            {p.children}
          </div>
          {c.doc.design.showAllergens ? (
            <footer style={{ background: "#111", color: "#fff", borderRadius: 14, padding: `${sp(c, 10)}px ${sp(c, 18)}px`, textAlign: "center", marginTop: sp(c, 8) }}>
              <Notes c={c} lineStyle={{ fontSize: 12.5, lineHeight: 1.5 }} />
            </footer>
          ) : null}
          <PageNo p={p} color="#111" />
        </div>
      </>
    );
  },
  Cat: ({ ctx: c, cat }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", paddingTop: sp(c, 4) }}>
      <h2 style={{ margin: 0, background: "#111", color: c.accent, fontWeight: 400, fontSize: fs(c, 24), padding: `${sp(c, 3)}px ${sp(c, 14)}px`, borderRadius: 10, lineHeight: 1.3 }}>{cat.nameKo}</h2>
      <span style={{ fontSize: fs(c, 14) }}>{c.langs.map((l) => cat.tr[l]).filter(Boolean).join(" · ")}</span>
    </div>
  ),
  Item: ({ ctx: c, item }) => (
    <div
      style={{
        position: "relative",
        background: "#fff",
        border: "3px solid #111",
        borderRadius: 16,
        boxShadow: "5px 5px 0 #111",
        padding: `${sp(c, 11)}px ${item.price ? sp(c, 58) : sp(c, 16)}px ${sp(c, 12)}px ${sp(c, 16)}px`,
        display: "flex",
        flexDirection: "column",
        gap: 2,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: fs(c, 26), lineHeight: 1.15 }}>{item.nameKo}</span>
        {item.spicy ? (
          <span style={{ fontSize: 12.5, background: "#E03131", color: "#fff", padding: "1px 9px", borderRadius: 999, lineHeight: 1.5 }}>
            {c.langs.map((x) => SHEET_TEXT[x].spicy).filter((v, j, a) => a.indexOf(v) === j).join(" · ")}
          </span>
        ) : null}
      </div>
      {c.langs.map((l, i) => (
        <span key={l} lang={l} style={{ fontSize: fs(c, i === 0 ? 15 : 14), lineHeight: 1.35 }}>
          {trName(item, l)}
        </span>
      ))}
      {showDesc(c) && item.tr[c.langs[0]]?.desc ? (
        <span lang={c.langs[0]} style={{ fontSize: fs(c, 12.5), lineHeight: 1.4, color: "#333" }}>
          {item.tr[c.langs[0]]!.desc}
        </span>
      ) : null}
      <Allergy c={c} item={item} color="#333" />
      {item.price ? (
        <span
          style={{
            position: "absolute",
            top: -sp(c, 14),
            right: -sp(c, 12),
            width: item.price === MARKET_PRICE ? "auto" : sp(c, 60),
            minWidth: sp(c, 60),
            padding: item.price === MARKET_PRICE ? "0 10px" : 0,
            height: sp(c, 60),
            borderRadius: 999,
            background: "#E03131",
            border: "3px solid #111",
            color: "#fff",
            fontSize: fs(c, item.price.length > 5 ? 13 : 15),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: "rotate(8deg)",
          }}
        >
          <Price c={c} price={item.price} />
        </span>
      ) : null}
    </div>
  ),
};

export const TEMPLATE_IMPL: Record<TemplateId, TemplateImpl> = { nopo, pocha, cafe, bunsik };
