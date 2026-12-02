"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { AllergenCode, Category, Design, Draft, ItemTranslation, Lang, MenuItem, Step } from "./types";
import { templateMeta } from "./templates";

const KEY = "hanjang:draft:v1";

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export const DEFAULT_DESIGN: Design = {
  template: "nopo",
  accent: templateMeta("nopo").accents[0].value,
  size: "a4p",
  layout: "combined",
  showAllergens: true,
};

export function emptyDraft(): Draft {
  return {
    shopName: "",
    langs: ["en", "ja"],
    categories: [],
    design: DEFAULT_DESIGN,
    updatedAt: 0,
  };
}

export function newItem(partial: Partial<MenuItem> = {}): MenuItem {
  return { id: uid(), nameKo: "", price: "", tr: {}, spicy: false, allergens: [], allergensGuessed: false, ...partial };
}

export function newCategory(nameKo = "메뉴", items: MenuItem[] = [newItem()]): Category {
  return { id: uid(), nameKo, tr: {}, items };
}

type Action =
  | { type: "load"; draft: Draft }
  | { type: "reset"; manual?: boolean }
  | { type: "shop"; value: string }
  | { type: "toggleLang"; lang: Lang }
  | { type: "setCategories"; categories: Category[] }
  | { type: "updateCategory"; id: string; patch: Partial<Category> }
  | { type: "addCategory" }
  | { type: "deleteCategory"; id: string }
  | { type: "updateItem"; catId: string; id: string; patch: Partial<MenuItem> }
  | { type: "updateItemTr"; catId: string; id: string; lang: Lang; patch: Partial<ItemTranslation> }
  | { type: "setAllergens"; catId: string; id: string; allergens: AllergenCode[] }
  | { type: "addItem"; catId: string }
  | { type: "deleteItem"; catId: string; id: string }
  | { type: "moveItem"; catId: string; id: string; dir: -1 | 1 }
  | { type: "design"; patch: Partial<Design> }
  | { type: "saved"; id: string }
  | { type: "step"; step: Step };

const LANG_ORDER: Lang[] = ["en", "ja", "zh-Hans", "zh-Hant"];

function mapItem(d: Draft, catId: string, id: string, f: (it: MenuItem) => MenuItem): Category[] {
  return d.categories.map((c) => (c.id !== catId ? c : { ...c, items: c.items.map((it) => (it.id === id ? f(it) : it)) }));
}

function reducer(d: Draft, a: Action): Draft {
  const touch = (next: Partial<Draft>): Draft => ({ ...d, ...next, dirty: true, updatedAt: Date.now() });
  switch (a.type) {
    case "load":
      return a.draft;
    case "reset":
      return { ...emptyDraft(), manual: a.manual };
    case "shop":
      return touch({ shopName: a.value });
    case "toggleLang": {
      const has = d.langs.includes(a.lang);
      const langs = has ? d.langs.filter((l) => l !== a.lang) : [...d.langs, a.lang];
      return touch({ langs: LANG_ORDER.filter((l) => langs.includes(l)) });
    }
    case "setCategories":
      return touch({ categories: a.categories });
    case "updateCategory":
      return touch({ categories: d.categories.map((c) => (c.id === a.id ? { ...c, ...a.patch } : c)) });
    case "addCategory":
      return touch({ categories: [...d.categories, newCategory("새 분류")] });
    case "deleteCategory":
      return touch({ categories: d.categories.filter((c) => c.id !== a.id) });
    case "updateItem":
      return touch({ categories: mapItem(d, a.catId, a.id, (it) => ({ ...it, ...a.patch })) });
    case "updateItemTr":
      return touch({
        categories: mapItem(d, a.catId, a.id, (it) => ({
          ...it,
          tr: { ...it.tr, [a.lang]: { name: "", ...it.tr[a.lang], ...a.patch } },
        })),
      });
    case "setAllergens":
      return touch({
        categories: mapItem(d, a.catId, a.id, (it) => ({ ...it, allergens: a.allergens, allergensGuessed: false })),
      });
    case "addItem":
      return touch({
        categories: d.categories.map((c) => (c.id === a.catId ? { ...c, items: [...c.items, newItem()] } : c)),
      });
    case "deleteItem":
      return touch({
        categories: d.categories.map((c) => (c.id === a.catId ? { ...c, items: c.items.filter((i) => i.id !== a.id) } : c)),
      });
    case "moveItem":
      return touch({
        categories: d.categories.map((c) => {
          if (c.id !== a.catId) return c;
          const i = c.items.findIndex((x) => x.id === a.id);
          const j = i + a.dir;
          if (i < 0 || j < 0 || j >= c.items.length) return c;
          const items = [...c.items];
          [items[i], items[j]] = [items[j], items[i]];
          return { ...c, items };
        }),
      });
    case "design":
      return touch({ design: { ...d.design, ...a.patch } });
    case "saved":
      return { ...d, savedId: a.id, savedAt: Date.now(), dirty: false };
    case "step":
      return d.lastStep === a.step ? d : { ...d, lastStep: a.step };
  }
}

interface Ctx {
  draft: Draft;
  hydrated: boolean;
  dispatch: (a: Action) => void;
  /** 사진은 용량이 커서 메모리에만 보관 */
  photos: string[];
  setPhotos: (p: string[] | ((p: string[]) => string[])) => void;
}

const DraftContext = createContext<Ctx | null>(null);

export function DraftProvider({ children }: { children: React.ReactNode }) {
  const [draft, dispatch] = useReducer(reducer, undefined, emptyDraft);
  const [hydrated, setHydrated] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Draft;
        if (parsed && Array.isArray(parsed.categories)) {
          dispatch({ type: "load", draft: { ...emptyDraft(), ...parsed, design: { ...DEFAULT_DESIGN, ...parsed.design } } });
        }
      }
    } catch {
      /* 저장소를 못 쓰는 환경이면 메모리에서만 진행 */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(draft));
      } catch {
        /* 무시 */
      }
    }, 300);
  }, [draft, hydrated]);

  const value = useMemo(() => ({ draft, hydrated, dispatch, photos, setPhotos }), [draft, hydrated, photos]);
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
}

export function useDraft() {
  const ctx = useContext(DraftContext);
  if (!ctx) throw new Error("DraftProvider missing");
  return ctx;
}

/** 지금 초안에 이어서 할 내용이 있는지 */
export function hasProgress(d: Draft): boolean {
  return d.categories.some((c) => c.items.some((i) => i.nameKo.trim()));
}

export function itemsNeedingTranslation(d: Draft): number {
  let n = 0;
  for (const c of d.categories)
    for (const it of c.items) {
      if (!it.nameKo.trim()) continue;
      if (it.trSource !== it.nameKo.trim() || d.langs.some((l) => !it.tr[l]?.name)) n++;
    }
  return n;
}

export function useStepGuard() {
  const { draft } = useDraft();
  return useCallback(() => draft, [draft]);
}
