import { supabase } from "@/integrations/supabase/client";

export const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const ACCEPT_ATTR = "image/jpeg,image/png,image/webp,image/avif";
export const MAX_FILE_LABEL = "Max 8 MB · JPG, PNG, WEBP or AVIF";

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return `${file.name}: unsupported format. Use JPG, PNG, WEBP or AVIF.`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `${file.name}: file is larger than 8 MB.`;
  }
  return null;
}

/** Downscale + re-encode to webp so the public site loads fast. */
export async function compressImage(file: File, maxSize = 1600, quality = 0.82): Promise<Blob> {
  if (typeof window === "undefined" || typeof createImageBitmap === "undefined") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );
    return blob && blob.size > 0 ? blob : file;
  } catch {
    return file;
  }
}

export type UploadResult = { bucket: string; path: string; reference: string };

/**
 * Uploads an image into `bucket/folder/<random>.webp`.
 * Each product/category gets its own folder so deletions never affect others.
 */
export async function uploadImage(
  bucket: string,
  folder: string,
  file: File,
): Promise<UploadResult> {
  const blob = await compressImage(file);
  const ext = blob.type === "image/webp" ? "webp" : (file.name.split(".").pop() || "jpg");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType: blob.type || file.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;
  return { bucket, path, reference: `${bucket}/${path}` };
}

export async function removeStoredImage(reference: string | null | undefined) {
  if (!reference || reference.startsWith("http") || reference.startsWith("/")) return;
  const [bucket, ...rest] = reference.split("/");
  if (!bucket || !rest.length) return;
  await supabase.storage.from(bucket).remove([rest.join("/")]);
}
