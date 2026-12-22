"use client";

import { en } from "@/i18n/en";
import { api } from "@/lib/api";
import type { StoredFile } from "@/lib/api/admin-types";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** Limits of the API (MAX_UPLOAD_MB; product images have their own). */
const MAX_MB = { categories: 10, products: 5, banners: 10, content: 10 } as const;
export type UploadFolder = keyof typeof MAX_MB;

/** What is wrong with a chosen file, before it is sent; null = fine. The API checks the content again. */
export function imageProblem(file: File, folder: UploadFolder): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return en.admin.upload.type;
  return file.size > MAX_MB[folder] * 1024 * 1024 ? en.admin.upload.size(MAX_MB[folder]) : null;
}

/** Sends one image. The answer has the `path` to save and the `url` to show. */
export async function uploadImage(
  file: File,
  folder: UploadFolder,
  signal?: AbortSignal,
  onProgress?: (percent: number) => void,
): Promise<StoredFile> {
  const form = new FormData();
  form.append("files", file);
  // Phone photos on a slow connection need more than the usual 15 seconds.
  const { data } = await api.post<StoredFile[]>("/uploads/images", form, {
    query: { folder },
    signal,
    timeoutMs: 120_000,
    onUploadProgress: onProgress,
  });
  return data[0];
}
