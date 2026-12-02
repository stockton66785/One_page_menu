import "server-only";
import { createHash } from "node:crypto";
import { store } from "./db";

export function clientIp(req: Request): string {
  const h = req.headers;
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "local").trim();
}

function today() {
  // 한국 시간 기준 날짜
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export const DAILY_LIMIT = Math.max(1, Number(process.env.AI_DAILY_LIMIT) || 20);

export const RENDER_LIMIT = Math.max(1, Number(process.env.RENDER_DAILY_LIMIT) || 100);

/** AI 호출 횟수 제한. 허용되면 true */
export async function allowAi(req: Request, kind: "ai" | "render" = "ai"): Promise<{ ok: boolean; used: number }> {
  const salt = process.env.IP_HASH_SALT || "hanjang";
  const ipHash = createHash("sha256").update(salt + clientIp(req)).digest("hex").slice(0, 32) + (kind === "ai" ? "" : `:${kind}`);
  const limit = kind === "ai" ? DAILY_LIMIT : RENDER_LIMIT;
  try {
    const used = await store().bumpUsage(ipHash, today());
    return { ok: used <= limit, used };
  } catch (e) {
    console.error("usage check failed", e);
    // 제한 확인이 실패해도 서비스는 계속 (사용자 경험 우선)
    return { ok: true, used: 0 };
  }
}

export function fail(status: number, error: string, message: string) {
  return Response.json({ ok: false, error, message }, { status });
}

export const LIMIT_MESSAGE = `오늘 AI 사용 횟수(${DAILY_LIMIT}번)를 모두 썼어요. 내일 다시 이용해 주세요. 메뉴 직접 수정과 PDF 받기는 계속 할 수 있어요.`;

export const RENDER_LIMIT_MESSAGE = "오늘 파일을 너무 많이 만들었어요. 내일 다시 받아주세요. 지금은 '휴대폰·컴퓨터로 바로 인쇄하기'를 이용할 수 있어요.";
