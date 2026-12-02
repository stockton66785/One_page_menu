"use client";

import type { AllergenCode, Category, Draft, Lang, MenuDoc } from "./types";
import { newItem, uid } from "./store";
import { normalizePrice } from "./i18n";

type Fail = { ok: false; error: string; message: string };

const NETWORK_MSG = "인터넷 연결이 불안정해요. 연결을 확인하고 다시 시도해 주세요.";

async function post<T>(url: string, body: unknown, signal?: AbortSignal, timeoutMs = 90000): Promise<T | Fail> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort("timeout"), timeoutMs);
  const onAbort = () => ac.abort("user");
  signal?.addEventListener("abort", onAbort);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ac.signal,
    });
    const data = await res.json().catch(() => null);
    if (!data) return { ok: false, error: "server", message: "잠시 문제가 생겼어요. 다시 시도해 주세요." };
    return data as T | Fail;
  } catch {
    if (signal?.aborted) return { ok: false, error: "aborted", message: "" };
    if (ac.signal.reason === "timeout") return { ok: false, error: "timeout", message: "시간이 너무 오래 걸려요. 사진 수를 줄이거나 잠시 후 다시 시도해 주세요." };
    return { ok: false, error: "network", message: NETWORK_MSG };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

interface ScanResponse {
  ok: true;
  demo?: boolean;
  categories: { name: string; items: { name: string; price: string; issue?: string }[] }[];
}

export async function scanPhotos(images: string[], signal?: AbortSignal): Promise<{ ok: true; demo: boolean; categories: Category[] } | Fail> {
  const r = await post<ScanResponse>("/api/scan", { images }, signal);
  if (!r.ok) return r;
  const categories: Category[] = r.categories
    .filter((c) => c.items.length)
    .map((c) => ({
      id: uid(),
      nameKo: c.name || "메뉴",
      tr: {},
      items: c.items.map((i) => newItem({ nameKo: i.name, price: normalizePrice(i.price || ""), issue: i.issue })),
    }));
  if (!categories.length) return { ok: false, error: "empty", message: "사진에서 메뉴를 찾지 못했어요. 메뉴판 전체가 보이게 다시 찍어주세요." };
  return { ok: true, demo: !!r.demo, categories };
}

export interface TranslateRequest {
  langs: Lang[];
  categories: { key: string; nameKo: string }[];
  items: { key: string; nameKo: string; category: string }[];
}

interface TranslateResponse {
  ok: true;
  demo?: boolean;
  categories: Record<string, Partial<Record<Lang, string>>>;
  items: Record<
    string,
    { roman?: string; spicy?: boolean; allergens?: AllergenCode[]; tr: Partial<Record<Lang, { name: string; desc?: string }>> }
  >;
}

/** 번역이 필요한 항목만 골라서 요청 */
export function buildTranslateRequest(d: Draft, force = false): TranslateRequest {
  const categories: TranslateRequest["categories"] = [];
  const items: TranslateRequest["items"] = [];
  for (const c of d.categories) {
    const cname = c.nameKo.trim();
    if (cname && (force || c.trSource !== cname || d.langs.some((l) => !c.tr[l]))) categories.push({ key: c.id, nameKo: cname });
    for (const it of c.items) {
      const n = it.nameKo.trim();
      if (!n) continue;
      if (force || it.trSource !== n || d.langs.some((l) => !it.tr[l]?.name)) items.push({ key: it.id, nameKo: n, category: cname });
    }
  }
  return { langs: d.langs, categories, items };
}

export async function translateDraft(d: Draft, signal?: AbortSignal, force = false): Promise<{ ok: true; demo: boolean; categories: Category[] } | Fail> {
  const req = buildTranslateRequest(d, force);
  if (!req.items.length && !req.categories.length) return { ok: true, demo: false, categories: d.categories };
  const r = await post<TranslateResponse>("/api/translate", req, signal, 120000);
  if (!r.ok) return r;
  const categories = d.categories.map((c) => {
    const ctr = r.categories[c.id];
    return {
      ...c,
      tr: ctr ? { ...c.tr, ...ctr } : c.tr,
      trSource: ctr ? c.nameKo.trim() : c.trSource,
      items: c.items.map((it) => {
        const t = r.items[it.id];
        if (!t) return it;
        // 이름이 그대로인데 사장님이 직접 고친 알레르기·매움 정보는 유지
        const keepAllergens = !it.allergensGuessed && it.trSource === it.nameKo.trim();
        return {
          ...it,
          roman: t.roman || it.roman,
          tr: { ...it.tr, ...t.tr },
          trSource: it.nameKo.trim(),
          spicy: keepAllergens ? it.spicy : !!t.spicy,
          allergens: keepAllergens ? it.allergens : t.allergens ?? [],
          allergensGuessed: keepAllergens ? false : true,
        };
      }),
    };
  });
  return { ok: true, demo: !!r.demo, categories };
}

export function docOf(d: Draft): MenuDoc {
  return { shopName: d.shopName, langs: d.langs, categories: d.categories, design: d.design };
}

export async function saveDoc(d: Draft): Promise<{ ok: true; id: string } | Fail> {
  if (d.savedId) {
    const r = await fetch(`/api/docs/${encodeURIComponent(d.savedId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ doc: docOf(d) }),
    })
      .then((x) => x.json())
      .catch(() => null);
    if (r?.ok) return { ok: true, id: d.savedId };
    if (r && r.error !== "not_found") return r as Fail;
    // 저장소에서 사라졌으면 새로 저장
  }
  const r = await post<{ ok: true; id: string }>("/api/docs", { doc: docOf(d) }, undefined, 20000);
  return r;
}

export async function loadDoc(id: string): Promise<{ ok: true; doc: MenuDoc } | Fail> {
  try {
    const res = await fetch(`/api/docs/${encodeURIComponent(id)}`, { cache: "no-store" });
    const data = await res.json();
    return data;
  } catch {
    return { ok: false, error: "network", message: NETWORK_MSG };
  }
}

export async function renderFile(doc: MenuDoc, format: "pdf" | "png"): Promise<{ ok: true; blob: Blob } | Fail> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 90000);
  try {
    const res = await fetch("/api/render", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ doc, format }),
      signal: ac.signal,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      return { ok: false, error: data?.error ?? "server", message: data?.message ?? "파일을 만들지 못했어요. 다시 시도해 주세요." };
    }
    return { ok: true, blob: await res.blob() };
  } catch {
    return { ok: false, error: "network", message: NETWORK_MSG };
  } finally {
    clearTimeout(timer);
  }
}
