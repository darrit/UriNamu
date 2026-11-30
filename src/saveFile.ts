import { invoke } from "@tauri-apps/api/core";
import { save } from "@tauri-apps/plugin-dialog";
import { desktop } from "./storage";
import { t } from "./i18n";

export function exportFileName(name: string, extension: "pdf" | "ics") {
  const safe = name.replace(/[\/:*?"<>|]+/g, " ").trim() || "Stammbaum";
  return `UriNamu-${safe}.${extension}`;
}

function encodePath(path: string) {
  const bytes = new TextEncoder().encode(path);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Download in the browser preview, save dialog in the app. False when cancelled. */
export async function saveFile(
  name: string,
  bytes: Uint8Array,
  type: string,
  filter: { name: string; extensions: string[] },
) {
  if (!desktop) {
    const blob = new Blob([new Uint8Array(bytes)], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return true;
  }
  const path = await save({ defaultPath: name, filters: [filter] });
  if (!path) return false;
  await invoke("save_file", bytes, { headers: { "x-path": encodePath(path) } });
  return true;
}

export const savePdfFile = (name: string, bytes: Uint8Array) =>
  saveFile(name, bytes, "application/pdf", {
    name: t("pdfFilter"),
    extensions: ["pdf"],
  });

export const saveIcsFile = (name: string, content: string) =>
  saveFile(name, new TextEncoder().encode(content), "text/calendar;charset=utf-8", {
    name: t("icsFilter"),
    extensions: ["ics"],
  });
