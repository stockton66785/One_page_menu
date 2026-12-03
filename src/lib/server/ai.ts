import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { AllergenCode, Lang } from "../types";
import { ALLERGEN_CODES, normalizePrice } from "../i18n";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

/**
 * 사용할 AI.
 * - GEMINI_API_KEY 가 있으면 Google Gemini (무료 요금제로 시작 가능)
 * - 없고 ANTHROPIC_API_KEY 가 있으면 Claude
 * - 둘 다 없으면 체험 모드
 */
export function aiProvider(): "gemini" | "anthropic" | null {
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return null;
}

export function aiEnabled() {
  return aiProvider() !== null;
}

let client: Anthropic | null = null;
function ai() {
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 80_000 });
  return client;
}

async function callTool<T>(params: {
  system: string;
  content: Anthropic.Messages.ContentBlockParam[];
  tool: { name: string; description: string; input_schema: Anthropic.Messages.Tool.InputSchema };
  maxTokens: number;
}): Promise<T> {
  if (aiProvider() === "gemini") return callGemini<T>(params);
  const res = await ai().messages.create({
    model: MODEL,
    max_tokens: params.maxTokens,
    system: params.system,
    tools: [params.tool],
    tool_choice: { type: "tool", name: params.tool.name, disable_parallel_tool_use: true },
    messages: [{ role: "user", content: params.content }],
  });
  const block = res.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error("no_tool_output");
  return block.input as T;
}

/* ───────── Google Gemini ───────── */

/** 앞의 모델이 없거나(404) 무료 한도를 넘으면(429) 다음 모델로 */
function geminiModels(): string[] {
  const list = (process.env.GEMINI_MODEL || "gemini-3.5-flash,gemini-3.1-flash-lite")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return list.length ? list : ["gemini-3.5-flash"];
}

function parseJson(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf("{");
    const b = t.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
    throw new Error("bad_json");
  }
}

export class AiQuotaError extends Error {}

async function callGemini<T>(params: {
  system: string;
  content: Anthropic.Messages.ContentBlockParam[];
  tool: { name: string; input_schema: Anthropic.Messages.Tool.InputSchema };
  maxTokens: number;
}): Promise<T> {
  const base = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";
  const parts: Record<string, unknown>[] = [];
  for (const c of params.content) {
    if (c.type === "image" && c.source.type === "base64") parts.push({ inlineData: { mimeType: c.source.media_type, data: c.source.data } });
    else if (c.type === "text") parts.push({ text: c.text });
  }
  parts.push({
    text: `Answer with ONE JSON object only (no markdown), following this JSON Schema:\n${JSON.stringify(params.tool.input_schema)}`,
  });
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: params.system }] },
    contents: [{ role: "user", parts }],
    // 생각(thinking)에 쓰는 토큰도 출력 한도에 포함되므로 넉넉하게
    generationConfig: { responseMimeType: "application/json", maxOutputTokens: Math.min(65536, Math.max(params.maxTokens * 2, 16384)), temperature: 0.2 },
  });

  let lastErr: Error = new Error("gemini_failed");
  let quota = false;
  for (const model of geminiModels()) {
    for (let attempt = 0; attempt < 2; attempt++) {
      let res: Response;
      try {
        res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
          body,
          signal: AbortSignal.timeout(80_000),
        });
      } catch (e) {
        lastErr = e as Error;
        continue; // 네트워크 오류는 한 번 더
      }
      if (res.status === 404 || res.status === 429) {
        if (res.status === 429) quota = true;
        lastErr = new Error(`gemini_${res.status}_${model}`);
        break; // 다음 모델
      }
      if (res.status >= 500) {
        lastErr = new Error(`gemini_${res.status}`);
        continue;
      }
      const data = (await res.json().catch(() => null)) as {
        candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
        error?: { message?: string };
      } | null;
      if (!res.ok || !data) throw new Error(`gemini_${res.status}: ${data?.error?.message ?? ""}`);
      const text = (data.candidates?.[0]?.content?.parts ?? [])
        .filter((p) => !p.thought && typeof p.text === "string")
        .map((p) => p.text)
        .join("");
      if (!text) {
        lastErr = new Error(`gemini_empty_${data.candidates?.[0]?.finishReason ?? ""}`);
        continue;
      }
      try {
        return parseJson(text) as T;
      } catch (e) {
        lastErr = e as Error;
        continue; // 형식이 깨지면 한 번 더
      }
    }
  }
  if (quota) throw new AiQuotaError(lastErr.message);
  throw lastErr;
}

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/* ───────── 사진 읽기 ───────── */

export interface ScanResult {
  isMenu: boolean;
  reason?: string;
  categories: { name: string; items: { name: string; price: string; issue?: string }[] }[];
}

const SCAN_SYSTEM = `당신은 한국 식당의 메뉴판 사진을 읽어 메뉴 목록으로 정리하는 도우미입니다.
규칙:
- 사진에 보이는 메뉴 이름을 한국어로 적힌 그대로 옮깁니다. 추측해서 없는 메뉴를 만들지 마세요.
- 가격은 원 단위 숫자만 적습니다. "9.0", "9천", "9,000원" → "9000". "시가"(싯가)라고 적혀 있으면 "시가". 가격이 안 보이면 빈 문자열.
- 크기·양에 따라 가격이 다르면 항목을 나눕니다. 예: "떡볶이 (소)" 4000, "떡볶이 (대)" 7000.
- 메뉴판에 적힌 분류(식사, 안주, 주류, 음료 등)를 그대로 쓰고, 분류가 없으면 성격에 맞게 짧게 붙입니다(식사, 주류, 음료, 사이드 등).
- 여러 장의 사진에 같은 메뉴가 있으면 한 번만 적습니다. 메뉴판 순서를 유지합니다.
- 전화번호, 가게 소개, 원산지 표시, 영업시간 같은 메뉴가 아닌 글은 무시합니다.
- 글씨가 흐리거나 가려져서 확실하지 않은 항목은 confidence를 낮게 주고, issue에 사장님이 이해하기 쉬운 짧은 한국어로 이유를 적습니다. 예: "사진에서 가격이 흐리게 보여요. 맞는 가격을 적어주세요."
- 메뉴판이 아니거나 글씨를 전혀 읽을 수 없으면 is_menu를 false로 하고 reason에 쉬운 한국어로 이유를 적습니다.`;

export async function scanMenu(images: { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string }[]): Promise<ScanResult> {
  const out = await callTool<{
    is_menu: boolean;
    reason?: string;
    categories?: { name: string; items: { name: string; price: string; confidence?: number; issue?: string }[] }[];
  }>({
    system: SCAN_SYSTEM,
    maxTokens: 8000,
    content: [
      ...images.map((img) => ({ type: "image" as const, source: { type: "base64" as const, media_type: img.mediaType, data: img.data } })),
      { type: "text", text: `메뉴판 사진 ${images.length}장입니다. 메뉴와 가격을 정리해 주세요.` },
    ],
    tool: {
      name: "report_menu",
      description: "사진에서 읽은 메뉴 목록을 보고합니다.",
      input_schema: {
        type: "object",
        properties: {
          is_menu: { type: "boolean", description: "사진이 메뉴판이고 메뉴를 읽을 수 있으면 true" },
          reason: { type: "string", description: "is_menu가 false일 때, 사장님께 보여줄 쉬운 한국어 이유" },
          categories: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                items: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      price: { type: "string", description: "숫자만, 또는 '시가'. 없으면 빈 문자열" },
                      confidence: { type: "number", description: "0~1" },
                      issue: { type: "string", description: "확실하지 않을 때만: 사장님께 보여줄 짧은 이유" },
                    },
                    required: ["name", "price", "confidence"],
                  },
                },
              },
              required: ["name", "items"],
            },
          },
        },
        required: ["is_menu", "categories"],
      },
    },
  });
  const categories = (out.categories ?? [])
    .map((c) => ({
      name: str(c.name, 20) || "메뉴",
      items: (c.items ?? [])
        .map((i) => {
          const price = normalizePrice(str(i.price, 12));
          const lowConf = typeof i.confidence === "number" && i.confidence < 0.7;
          const issue = str(i.issue, 80) || (lowConf ? "글씨가 흐려서 확실하지 않아요. 맞는지 확인해 주세요." : !price ? "가격을 찾지 못했어요. 가격을 적어주세요." : undefined);
          return { name: str(i.name, 40), price, issue: lowConf || !price ? issue : undefined };
        })
        .filter((i) => i.name),
    }))
    .filter((c) => c.items.length)
    .slice(0, 30);
  return { isMenu: !!out.is_menu && categories.length > 0, reason: str(out.reason, 160) || undefined, categories };
}

/* ───────── 번역 ───────── */

export interface TranslatedItem {
  roman?: string;
  spicy?: boolean;
  allergens?: AllergenCode[];
  tr: Partial<Record<Lang, { name: string; desc?: string }>>;
}

const LANG_GUIDE: Record<Lang, string> = {
  en: "English (en)",
  ja: "Japanese (ja)",
  "zh-Hans": "Simplified Chinese as used in mainland China (zh-Hans)",
  "zh-Hant": "Traditional Chinese as used in Taiwan (zh-Hant)",
};

const TRANSLATE_SYSTEM = `You translate Korean restaurant menus for foreign tourists. The output is printed on a real menu, so accuracy matters more than creativity.

Naming rules (follow the style of the Korean government's "한식메뉴 외국어 표기 길라잡이"):
- roman: Revised Romanization of Korean (국립국어원 로마자 표기법), first letter capitalized, hyphen between compound parts, e.g. 김치찌개 → "Kimchi-jjigae", 제육볶음 → "Jeyuk-bokkeum", 비빔밥 → "Bibimbap".
- English name: use the internationally known Korean name when one exists (Bibimbap, Bulgogi, Tteokbokki, Japchae, Kimchi). Otherwise give a clear descriptive name of what the dish is (제육볶음 → "Spicy Stir-fried Pork", 육회 → "Beef Tartare"). Never translate syllables literally (육회 is NOT "six times", 동태찌개 is "Pollack Stew").
- Japanese: use the name Japanese diners recognize. Katakana for dishes known in Japan (ビビンバ, トッポッキ, キムチチゲ, サムギョプサル), otherwise a natural descriptive Japanese name (豚肉の甘辛炒め).
- Chinese: use natural names actually used on menus in that region, not character-by-character conversion between scripts (e.g. Taiwan uses 白飯 for rice, mainland uses 米饭).
- Brand names (참이슬, 카스, 처음처럼) keep the brand in Latin/Katakana and add the kind of drink: "Chamisul (Soju)".
- Size or option in parentheses (소/중/대, 1인분, 반마리) must be translated too: "(Small)", "(Large)", "(1 serving)".
- desc: ONE short phrase explaining main ingredients or cooking method, max 12 English words or about 25 CJK characters. Leave empty for self-explanatory items (beer, cola, rice).
- spicy: true only if the dish is normally spicy in Korea.
- allergens: from the given code list only, the ingredients this dish typically contains. It is an estimate the owner will check, so include common ones (gochujang usually contains wheat and soy; soy sauce contains soy and wheat).
- Category names: short natural headings (식사 → Meals / お食事 / 餐点 / 餐點).
Return every key you were given.`;

function translateTool(langs: Lang[]): { name: string; description: string; input_schema: Anthropic.Messages.Tool.InputSchema } {
  const trProps = Object.fromEntries(
    langs.map((l) => [l, { type: "object", properties: { name: { type: "string" }, desc: { type: "string" } }, required: ["name"] }]),
  );
  const catTr = Object.fromEntries(langs.map((l) => [l, { type: "string" }]));
  return {
    name: "report_translations",
    description: "메뉴 번역 결과를 보고합니다.",
    input_schema: {
      type: "object",
      properties: {
        categories: {
          type: "array",
          items: { type: "object", properties: { key: { type: "string" }, tr: { type: "object", properties: catTr, required: langs } }, required: ["key", "tr"] },
        },
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              key: { type: "string" },
              roman: { type: "string" },
              spicy: { type: "boolean" },
              allergens: { type: "array", items: { type: "string", enum: ALLERGEN_CODES } },
              tr: { type: "object", properties: trProps, required: langs },
            },
            required: ["key", "roman", "spicy", "allergens", "tr"],
          },
        },
      },
      required: ["categories", "items"],
    },
  };
}

export async function translateBatch(
  langs: Lang[],
  categories: { key: string; nameKo: string }[],
  items: { key: string; nameKo: string; category: string }[],
): Promise<{ categories: Record<string, Partial<Record<Lang, string>>>; items: Record<string, TranslatedItem> }> {
  const payload = {
    target_languages: langs.map((l) => LANG_GUIDE[l]),
    allergen_codes: ALLERGEN_CODES,
    categories: categories.map((c) => ({ key: c.key, korean: c.nameKo })),
    items: items.map((i) => ({ key: i.key, korean: i.nameKo, category: i.category })),
  };
  const out = await callTool<{
    categories?: { key: string; tr: Record<string, string> }[];
    items?: { key: string; roman?: string; spicy?: boolean; allergens?: string[]; tr?: Record<string, { name?: string; desc?: string }> }[];
  }>({
    system: TRANSLATE_SYSTEM,
    maxTokens: Math.min(16000, 1200 + items.length * 90 * langs.length + categories.length * 60),
    content: [{ type: "text", text: `Translate this menu. Language keys in "tr" must be exactly: ${langs.join(", ")}.\n\n${JSON.stringify(payload)}` }],
    tool: translateTool(langs),
  });

  const catOut: Record<string, Partial<Record<Lang, string>>> = {};
  for (const c of out.categories ?? []) {
    if (!c?.key) continue;
    const tr: Partial<Record<Lang, string>> = {};
    for (const l of langs) {
      const v = str(c.tr?.[l], 40);
      if (v) tr[l] = v;
    }
    catOut[c.key] = tr;
  }
  const itemOut: Record<string, TranslatedItem> = {};
  for (const i of out.items ?? []) {
    if (!i?.key) continue;
    const tr: TranslatedItem["tr"] = {};
    for (const l of langs) {
      const t = i.tr?.[l];
      const name = str(t?.name, 80);
      if (name) tr[l] = { name, desc: str(t?.desc, 140) || undefined };
    }
    itemOut[i.key] = {
      roman: str(i.roman, 60) || undefined,
      spicy: !!i.spicy,
      allergens: (i.allergens ?? []).filter((a): a is AllergenCode => (ALLERGEN_CODES as string[]).includes(a)),
      tr,
    };
  }
  return { categories: catOut, items: itemOut };
}
