import { AiQuotaError, aiEnabled, aiProvider, translateBatch, type TranslatedItem } from "@/lib/server/ai";
import { AI_QUOTA_MESSAGE, LIMIT_MESSAGE, allowAi, fail } from "@/lib/server/guard";
import { store } from "@/lib/server/db";
import { CATEGORY_DICT, DISH_DICT } from "@/lib/dictionary";
import { romanize } from "@/lib/romanize";
import { ALL_LANGS, type Lang } from "@/lib/types";

export const maxDuration = 120;

const BATCH = 30;
const CACHE_V = "v1";

interface ReqItem {
  key: string;
  nameKo: string;
  category: string;
}

function fromDict(name: string, langs: Lang[]): TranslatedItem | null {
  const d = DISH_DICT[name.replace(/\s+/g, "")];
  if (!d) return null;
  return {
    roman: d.roman,
    spicy: !!d.spicy,
    allergens: d.allergens ?? [],
    tr: Object.fromEntries(langs.map((l) => [l, { name: d.t[l][0], desc: d.t[l][1] || undefined }])),
  };
}

function hasAll(t: TranslatedItem | undefined, langs: Lang[]) {
  return !!t && langs.every((l) => t.tr[l]?.name);
}

export async function POST(req: Request) {
  let body: { langs?: unknown; categories?: unknown; items?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, "bad_request", "요청을 읽지 못했어요. 다시 시도해 주세요.");
  }
  const langs = Array.isArray(body.langs) ? ALL_LANGS.filter((l) => (body.langs as unknown[]).includes(l)) : [];
  if (!langs.length) return fail(400, "no_langs", "번역할 언어를 골라주세요.");
  const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const items: ReqItem[] = (Array.isArray(body.items) ? body.items : [])
    .slice(0, 300)
    .map((i: Record<string, unknown>) => ({ key: clean(i?.key, 40), nameKo: clean(i?.nameKo, 40), category: clean(i?.category, 20) }))
    .filter((i) => i.key && i.nameKo);
  const cats = (Array.isArray(body.categories) ? body.categories : [])
    .slice(0, 40)
    .map((c: Record<string, unknown>) => ({ key: clean(c?.key, 40), nameKo: clean(c?.nameKo, 20) }))
    .filter((c) => c.key && c.nameKo);

  const outItems: Record<string, TranslatedItem> = {};
  const outCats: Record<string, Partial<Record<Lang, string>>> = {};

  // 1) 기본 사전 + 저장된 번역 재사용
  const cacheKeys = [...new Set(items.map((i) => `${CACHE_V}|i|${i.nameKo}`).concat(cats.map((c) => `${CACHE_V}|c|${c.nameKo}`)))];
  let cache: Record<string, unknown> = {};
  try {
    cache = await store().getTranslations(cacheKeys);
  } catch (e) {
    console.error("cache read failed", e);
  }
  const todoItems: ReqItem[] = [];
  for (const it of items) {
    const cached = cache[`${CACHE_V}|i|${it.nameKo}`] as TranslatedItem | undefined;
    const dict = fromDict(it.nameKo, langs);
    if (hasAll(cached, langs)) outItems[it.key] = { ...cached!, tr: Object.fromEntries(langs.map((l) => [l, cached!.tr[l]])) };
    else if (dict) outItems[it.key] = dict;
    else todoItems.push(it);
  }
  const todoCats: { key: string; nameKo: string }[] = [];
  for (const c of cats) {
    const cached = cache[`${CACHE_V}|c|${c.nameKo}`] as Partial<Record<Lang, string>> | undefined;
    const dict = CATEGORY_DICT[c.nameKo.replace(/\s+/g, "")];
    if (cached && langs.every((l) => cached[l])) outCats[c.key] = Object.fromEntries(langs.map((l) => [l, cached[l]]));
    else if (dict) outCats[c.key] = Object.fromEntries(langs.map((l) => [l, dict[l]]));
    else todoCats.push(c);
  }

  if (!todoItems.length && !todoCats.length) return Response.json({ ok: true, categories: outCats, items: outItems });

  // 2) 데모 모드: 사전에 없는 것은 소리 나는 대로
  if (!aiEnabled()) {
    await new Promise((r) => setTimeout(r, 1200));
    for (const it of todoItems) {
      const roman = romanize(it.nameKo);
      outItems[it.key] = { roman, spicy: false, allergens: [], tr: Object.fromEntries(langs.map((l) => [l, { name: roman }])) };
    }
    for (const c of todoCats) {
      const roman = romanize(c.nameKo);
      outCats[c.key] = Object.fromEntries(langs.map((l) => [l, roman]));
    }
    return Response.json({ ok: true, demo: true, categories: outCats, items: outItems });
  }

  const gate = await allowAi(req);
  if (!gate.ok) return fail(429, "rate_limited", LIMIT_MESSAGE);

  // 3) AI 번역 (메뉴가 많으면 나눠서 동시에)
  // Gemini 무료 요금제는 분당 요청 수가 적어서 크게 묶어 차례로 보낸다
  const gemini = aiProvider() === "gemini";
  const size = gemini ? 60 : BATCH;
  const batches: ReqItem[][] = [];
  for (let i = 0; i < todoItems.length; i += size) batches.push(todoItems.slice(i, i + size));
  if (!batches.length) batches.push([]);
  const toCache: Record<string, unknown> = {};
  let settled: PromiseSettledResult<Awaited<ReturnType<typeof translateBatch>>>[];
  if (gemini) {
    settled = [];
    for (const [i, b] of batches.entries()) {
      settled.push(
        await translateBatch(langs, i === 0 ? todoCats : [], b).then(
          (value) => ({ status: "fulfilled" as const, value }),
          (reason) => ({ status: "rejected" as const, reason }),
        ),
      );
    }
  } else {
    settled = await Promise.allSettled(batches.map((b, i) => translateBatch(langs, i === 0 ? todoCats : [], b)));
  }
  let failed = 0;
  for (const r of settled) {
    if (r.status === "rejected") {
      failed++;
      console.error("translate batch failed", r.reason);
      continue;
    }
    for (const [k, v] of Object.entries(r.value.categories)) outCats[k] = v;
    for (const [k, v] of Object.entries(r.value.items)) outItems[k] = v;
  }
  // 하나도 번역하지 못했으면 오류. 일부만 실패하면 받은 만큼 돌려주고, 나머지는 화면에서 '번역 필요'로 다시 시도
  if (failed === settled.length && todoItems.length) {
    const quota = settled.some((r) => r.status === "rejected" && r.reason instanceof AiQuotaError);
    return quota ? fail(503, "ai_quota", AI_QUOTA_MESSAGE) : fail(502, "ai_error", "번역하다가 문제가 생겼어요. 잠시 후 다시 시도해 주세요.");
  }

  // 4) 저장 (다음에 같은 메뉴는 바로 번역)
  for (const it of todoItems) {
    const t = outItems[it.key];
    if (!hasAll(t, langs)) continue;
    const prev = (cache[`${CACHE_V}|i|${it.nameKo}`] as TranslatedItem | undefined)?.tr ?? {};
    toCache[`${CACHE_V}|i|${it.nameKo}`] = { ...t, tr: { ...prev, ...t.tr } };
  }
  for (const c of todoCats) {
    const t = outCats[c.key];
    if (!t || !langs.every((l) => t[l])) continue;
    toCache[`${CACHE_V}|c|${c.nameKo}`] = { ...((cache[`${CACHE_V}|c|${c.nameKo}`] as object) ?? {}), ...t };
  }
  store()
    .putTranslations(toCache)
    .catch((e) => console.error("cache write failed", e));

  return Response.json({ ok: true, categories: outCats, items: outItems });
}
