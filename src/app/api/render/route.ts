import { getBrowser } from "@/lib/server/browser";
import { RENDER_LIMIT_MESSAGE, allowAi, fail } from "@/lib/server/guard";
import { sanitizeDoc } from "@/lib/validate";
import { SIZES } from "@/lib/templates";

export const maxDuration = 60;

export async function POST(req: Request) {
  let body: { doc?: unknown; format?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, "bad_request", "요청을 읽지 못했어요.");
  }
  const doc = sanitizeDoc(body.doc);
  if (!doc || !doc.categories.length) return fail(400, "bad_doc", "메뉴판 내용이 올바르지 않아요.");
  const gate = await allowAi(req, "render");
  if (!gate.ok) return fail(429, "rate_limited", RENDER_LIMIT_MESSAGE);
  const format = body.format === "png" ? "png" : "pdf";
  const size = SIZES[doc.design.size];
  const origin = process.env.RENDER_ORIGIN || new URL(req.url).origin;

  let page: Awaited<ReturnType<Awaited<ReturnType<typeof getBrowser>>["newPage"]>> | null = null;
  try {
    const browser = await getBrowser();
    page = await browser.newPage();
    await page.setViewport({ width: size.w, height: size.h, deviceScaleFactor: format === "png" ? 2 : 1 });
    await page.evaluateOnNewDocument((data) => {
      (window as unknown as { __PRINT_DATA__: unknown }).__PRINT_DATA__ = data;
    }, { doc, format });
    await page.goto(`${origin}/print`, { waitUntil: "networkidle0", timeout: 30000 });
    await page.waitForFunction(() => !!(window as unknown as { __PRINT_READY__?: unknown }).__PRINT_READY__, { timeout: 30000 });

    let data: Uint8Array;
    if (format === "pdf") {
      data = await page.pdf({ width: `${size.w}px`, height: `${size.h}px`, printBackground: true, preferCSSPageSize: true });
    } else {
      data = await page.screenshot({ type: "png", fullPage: true, omitBackground: false });
    }
    const filename = encodeURIComponent(`${doc.shopName || "메뉴판"}.${format}`);
    return new Response(Buffer.from(data), {
      headers: {
        "Content-Type": format === "pdf" ? "application/pdf" : "image/png",
        "Content-Disposition": `attachment; filename*=UTF-8''${filename}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("render failed", e);
    return fail(500, "render_failed", "파일을 만들다가 문제가 생겼어요. 잠시 후 다시 시도하거나, 아래 '바로 인쇄하기'를 이용해 주세요.");
  } finally {
    await page?.close().catch(() => {});
  }
}
