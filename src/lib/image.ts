"use client";

export const MAX_PHOTOS = 5;
export const MAX_BYTES = 15 * 1024 * 1024;

/** 사진을 긴 변 1568px JPEG로 줄인다 (전송량·비용 절감) */
export async function resizeImage(file: File, maxSide = 1568, quality = 0.82): Promise<string> {
  if (file.size > MAX_BYTES * 2) throw new Error("too_big");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode"));
      el.src = url;
    });
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function filesToPhotos(files: FileList | File[], already: number): Promise<{ photos: string[]; error?: string }> {
  const list = Array.from(files).filter((f) => f.type.startsWith("image/") || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
  if (!list.length) return { photos: [], error: "사진 파일만 올릴 수 있어요." };
  const room = MAX_PHOTOS - already;
  if (room <= 0) return { photos: [], error: `사진은 최대 ${MAX_PHOTOS}장까지 올릴 수 있어요.` };
  const take = list.slice(0, room);
  const photos: string[] = [];
  let failed = 0;
  for (const f of take) {
    try {
      photos.push(await resizeImage(f));
    } catch {
      failed++;
    }
  }
  let error: string | undefined;
  if (list.length > room) error = `사진은 최대 ${MAX_PHOTOS}장까지라서 ${room}장만 올렸어요.`;
  if (failed) error = `사진 ${failed}장을 열 수 없었어요. 다른 사진으로 다시 올려주세요.`;
  return { photos, error };
}
