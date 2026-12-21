import { api, type Query } from "@/lib/api";

/**
 * Downloads a file from the API (AM-105). Not a plain link: this renews a login that has run out, and an
 * error becomes a message instead of a broken file. `Blob` keeps the first bytes that tell Excel it is UTF-8.
 */
export async function downloadFile(path: string, name: string, query?: Query): Promise<void> {
  const { data } = await api.get<Blob>(path, { query, as: "blob", timeoutMs: 60_000 });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers start reading only after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Today in Bangladesh, for file names: "2026-12-21". */
export const todayInDhaka = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
