"use client";

const KEY = "hanjang:history:v1";

export interface HistoryEntry {
  id: string;
  shopName: string;
  count: number;
  at: number;
}

export function readHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function rememberDoc(e: HistoryEntry) {
  try {
    const list = readHistory().filter((x) => x.id !== e.id);
    list.unshift(e);
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 10)));
  } catch {
    /* 무시 */
  }
}

export function editUrl(id: string) {
  return `${window.location.origin}/edit/${id}`;
}
