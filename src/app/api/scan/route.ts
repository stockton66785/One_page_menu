import { AiQuotaError, aiEnabled, scanMenu } from "@/lib/server/ai";
import { AI_QUOTA_MESSAGE, LIMIT_MESSAGE, allowAi, fail } from "@/lib/server/guard";
import { DEMO_SCAN } from "@/lib/dictionary";

export const maxDuration = 90;

const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const MAX_IMAGES = 5;
const MAX_B64 = 3_000_000; // 장당 약 2.2MB

export async function POST(req: Request) {
  let body: { images?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, "bad_request", "사진을 받지 못했어요. 다시 올려주세요.");
  }
  const raw = Array.isArray(body.images) ? body.images : [];
  if (!raw.length) return fail(400, "no_images", "사진을 1장 이상 올려주세요.");
  if (raw.length > MAX_IMAGES) return fail(400, "too_many", `사진은 최대 ${MAX_IMAGES}장까지 올릴 수 있어요.`);
  const images: { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string }[] = [];
  for (const r of raw) {
    const m = typeof r === "string" ? r.match(DATA_URL) : null;
    if (!m) return fail(400, "bad_image", "사진 형식을 읽을 수 없어요. 다른 사진으로 올려주세요.");
    if (m[2].length > MAX_B64) return fail(413, "too_large", "사진 용량이 너무 커요. 다시 찍어서 올려주세요.");
    images.push({ mediaType: m[1] as "image/jpeg", data: m[2] });
  }

  if (!aiEnabled()) {
    await new Promise((r) => setTimeout(r, 1800));
    return Response.json({ ok: true, demo: true, categories: DEMO_SCAN.categories });
  }

  const gate = await allowAi(req);
  if (!gate.ok) return fail(429, "rate_limited", LIMIT_MESSAGE);

  try {
    const r = await scanMenu(images);
    if (!r.isMenu)
      return fail(
        422,
        "not_menu",
        r.reason ? `${r.reason} 메뉴판 전체가 잘 보이게 다시 찍어주세요.` : "사진에서 메뉴를 찾지 못했어요. 메뉴판 전체가 잘 보이게, 밝은 곳에서 다시 찍어주세요.",
      );
    return Response.json({ ok: true, categories: r.categories });
  } catch (e) {
    console.error("scan failed", e);
    if (e instanceof AiQuotaError) return fail(503, "ai_quota", AI_QUOTA_MESSAGE);
    return fail(502, "ai_error", "메뉴를 읽다가 문제가 생겼어요. 잠시 후 다시 시도해 주세요. 계속 안 되면 '사진 없이 직접 입력'으로 진행할 수 있어요.");
  }
}
