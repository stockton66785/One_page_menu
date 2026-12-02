import { nanoid } from "nanoid";
import { store } from "@/lib/server/db";
import { fail } from "@/lib/server/guard";
import { sanitizeDoc } from "@/lib/validate";

export async function POST(req: Request) {
  let body: { doc?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, "bad_request", "저장할 내용을 읽지 못했어요.");
  }
  const doc = sanitizeDoc(body.doc);
  if (!doc) return fail(400, "bad_doc", "메뉴판 내용이 올바르지 않아요.");
  const id = nanoid(22);
  try {
    await store().createMenu(id, doc);
  } catch (e) {
    console.error("save failed", e);
    return fail(500, "save_failed", "저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  return Response.json({ ok: true, id });
}
