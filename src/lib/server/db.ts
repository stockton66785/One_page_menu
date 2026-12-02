import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { MenuDoc } from "../types";

/**
 * 저장소.
 * - SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY 가 있으면 Supabase 사용
 * - 없으면 로컬 파일(개발용). Vercel에서는 /tmp라서 재배포·재시작 시 사라짐 → 운영에서는 Supabase 필수
 */
interface Store {
  getMenu(id: string): Promise<MenuDoc | null>;
  createMenu(id: string, doc: MenuDoc): Promise<void>;
  updateMenu(id: string, doc: MenuDoc): Promise<boolean>;
  getTranslations(keys: string[]): Promise<Record<string, unknown>>;
  putTranslations(entries: Record<string, unknown>): Promise<void>;
  bumpUsage(ipHash: string, day: string): Promise<number>;
}

let supa: SupabaseClient | null = null;
function supabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  supa ??= createClient(url, key, { auth: { persistSession: false } });
  return supa;
}

const supabaseStore = (sb: SupabaseClient): Store => ({
  async getMenu(id) {
    const { data, error } = await sb.from("menus").select("doc").eq("id", id).maybeSingle();
    if (error) throw error;
    return (data?.doc as MenuDoc) ?? null;
  },
  async createMenu(id, doc) {
    const { error } = await sb.from("menus").insert({ id, doc });
    if (error) throw error;
  },
  async updateMenu(id, doc) {
    const { data, error } = await sb.from("menus").update({ doc, updated_at: new Date().toISOString() }).eq("id", id).select("id");
    if (error) throw error;
    return !!data?.length;
  },
  async getTranslations(keys) {
    if (!keys.length) return {};
    const { data, error } = await sb.from("translations").select("key,data").in("key", keys);
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((r) => [r.key as string, r.data]));
  },
  async putTranslations(entries) {
    const rows = Object.entries(entries).map(([key, data]) => ({ key, data }));
    if (!rows.length) return;
    const { error } = await sb.from("translations").upsert(rows);
    if (error) throw error;
  },
  async bumpUsage(ipHash, day) {
    const { data, error } = await sb.rpc("bump_usage", { p_ip: ipHash, p_day: day });
    if (error) throw error;
    return Number(data) || 0;
  },
});

const DIR = process.env.DATA_DIR || (process.env.VERCEL ? "/tmp/hanjang" : path.join(process.cwd(), ".data"));
async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(path.join(DIR, file), "utf8")) as T;
  } catch {
    return fallback;
  }
}
async function writeJson(file: string, value: unknown) {
  await fs.mkdir(path.dirname(path.join(DIR, file)), { recursive: true });
  const tmp = path.join(DIR, `${file}.${process.pid}.tmp`);
  await fs.writeFile(tmp, JSON.stringify(value));
  await fs.rename(tmp, path.join(DIR, file));
}
const usageMem = new Map<string, number>();

const fileStore: Store = {
  async getMenu(id) {
    return readJson<MenuDoc | null>(`menus/${id}.json`, null);
  },
  async createMenu(id, doc) {
    await writeJson(`menus/${id}.json`, doc);
  },
  async updateMenu(id, doc) {
    const prev = await readJson<MenuDoc | null>(`menus/${id}.json`, null);
    if (!prev) return false;
    await writeJson(`menus/${id}.json`, doc);
    return true;
  },
  async getTranslations(keys) {
    const all = await readJson<Record<string, unknown>>("translations.json", {});
    return Object.fromEntries(keys.filter((k) => k in all).map((k) => [k, all[k]]));
  },
  async putTranslations(entries) {
    const all = await readJson<Record<string, unknown>>("translations.json", {});
    await writeJson("translations.json", { ...all, ...entries });
  },
  async bumpUsage(ipHash, day) {
    const k = `${day}:${ipHash}`;
    const n = (usageMem.get(k) ?? 0) + 1;
    usageMem.set(k, n);
    return n;
  },
};

export function store(): Store {
  const sb = supabase();
  return sb ? supabaseStore(sb) : fileStore;
}

export function storageMode(): "supabase" | "file" {
  return supabase() ? "supabase" : "file";
}
