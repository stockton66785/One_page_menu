import type { AllergenCode, Category, Design, Lang, MenuDoc, MenuItem, SheetSize, TemplateId } from "./types";
import { ALL_LANGS } from "./types";
import { ALLERGEN_CODES, normalizePrice } from "./i18n";
import { TEMPLATES } from "./templates";

const s = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const isLang = (v: unknown): v is Lang => typeof v === "string" && (ALL_LANGS as string[]).includes(v);
const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;

function trMap<T>(v: unknown, f: (x: unknown) => T | null): Partial<Record<Lang, T>> {
  const out: Partial<Record<Lang, T>> = {};
  if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) {
      if (!isLang(k)) continue;
      const r = f(x);
      if (r !== null) out[k] = r;
    }
  }
  return out;
}

function item(v: unknown): MenuItem | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const id = s(o.id, 40);
  if (!ID_RE.test(id)) return null;
  return {
    id,
    nameKo: s(o.nameKo, 60),
    roman: s(o.roman, 80) || undefined,
    price: normalizePrice(s(o.price, 10)),
    issue: s(o.issue, 120) || undefined,
    tr: trMap(o.tr, (x) => {
      if (!x || typeof x !== "object") return null;
      const t = x as Record<string, unknown>;
      const name = s(t.name, 100);
      return name ? { name, desc: s(t.desc, 160) || undefined } : null;
    }),
    trSource: s(o.trSource, 60) || undefined,
    spicy: o.spicy === true,
    allergens: Array.isArray(o.allergens) ? (o.allergens.filter((a) => (ALLERGEN_CODES as string[]).includes(a as string)) as AllergenCode[]) : [],
    allergensGuessed: o.allergensGuessed === true,
  };
}

function category(v: unknown): Category | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const id = s(o.id, 40);
  if (!ID_RE.test(id)) return null;
  const items = Array.isArray(o.items) ? o.items.slice(0, 120).map(item).filter((x): x is MenuItem => !!x) : [];
  return {
    id,
    nameKo: s(o.nameKo, 30),
    tr: trMap(o.tr, (x) => (typeof x === "string" && x ? x.slice(0, 50) : null)),
    trSource: s(o.trSource, 30) || undefined,
    items,
  };
}

function design(v: unknown): Design {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const template = (TEMPLATES.some((t) => t.id === o.template) ? o.template : "nopo") as TemplateId;
  const accents = TEMPLATES.find((t) => t.id === template)!.accents.map((a) => a.value);
  const accent = typeof o.accent === "string" && /^#[0-9A-Fa-f]{6}$/.test(o.accent) ? o.accent : accents[0];
  const size = (["a4p", "a4l", "a5"].includes(o.size as string) ? o.size : "a4p") as SheetSize;
  return {
    template,
    accent,
    size,
    layout: o.layout === "perLang" ? "perLang" : "combined",
    showAllergens: o.showAllergens !== false,
    picked: o.picked === true,
  };
}

/** 외부에서 받은 메뉴판 데이터를 안전한 형태로 정리. 형식이 틀리면 null */
export function sanitizeDoc(v: unknown): MenuDoc | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (!Array.isArray(o.categories)) return null;
  const categories = o.categories.slice(0, 40).map(category).filter((x): x is Category => !!x);
  const total = categories.reduce((n, c) => n + c.items.length, 0);
  if (total > 400) return null;
  const langs = Array.isArray(o.langs) ? ALL_LANGS.filter((l) => (o.langs as unknown[]).includes(l)) : [];
  return {
    shopName: s(o.shopName, 30),
    langs: langs.length ? langs : ["en"],
    categories,
    design: design(o.design),
  };
}
