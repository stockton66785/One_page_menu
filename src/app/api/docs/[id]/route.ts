import { store } from "@/lib/server/db";
import { fail } from "@/lib/server/guard";
import { sanitizeDoc } from "@/lib/validate";

const ID_RE = /^[A-Za-z0-9_-]{20,40}$/;

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!ID_RE.test(id)) return fail(404, "not_found", "메뉴판을 찾을 수 없어요.");
  try {
    const doc = await store().getMenu(id);
    if (!doc) return fail(404, "not_found", "메뉴판을 찾을 수 없어요.");
    return Response.json({ ok: true, doc }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("load failed", e);
    return fail(500, "load_failed", "메뉴판을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
}

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!ID_RE.test(id)) return fail(404, "not_found", "메뉴판을 찾을 수 없어요.");
  let body: { doc?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, "bad_request", "저장할 내용을 읽지 못했어요.");
  }
  const doc = sanitizeDoc(body.doc);
  if (!doc) return fail(400, "bad_doc", "메뉴판 내용이 올바르지 않아요.");
  try {
    const ok = await store().updateMenu(id, doc);
    if (!ok) return fail(404, "not_found", "메뉴판을 찾을 수 없어요.");
    return Response.json({ ok: true, id });
  } catch (e) {
    console.error("update failed", e);
    return fail(500, "save_failed", "저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
}
