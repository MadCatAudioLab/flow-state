// Flow State: file access. In the desktop app (Tauri) files live in the app
// data folder (%APPDATA%\com.victornery.flowstate.mt); in a plain browser
// (pnpm dev) they fall back to localStorage.

type TauriGlobal = {
  core: { invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T> };
};

function tauri(): TauriGlobal | undefined {
  return (window as unknown as { __TAURI__?: TauriGlobal }).__TAURI__;
}

export function isDesktop(): boolean {
  return tauri() !== undefined;
}

const LS_PREFIX = "flowstate.file.";

/** Reads a file of the app data folder, null when it doesn't exist. */
export async function readData(name: string): Promise<string | null> {
  const t = tauri();
  if (t) return t.core.invoke<string | null>("fs_read", { name });
  return localStorage.getItem(LS_PREFIX + name);
}

/** Writes a file of the app data folder (atomically in the desktop app). */
export async function writeData(name: string, data: string): Promise<void> {
  const t = tauri();
  if (t) {
    await t.core.invoke("fs_write", { name, data });
    return;
  }
  localStorage.setItem(LS_PREFIX + name, data);
}

export async function deleteData(name: string): Promise<void> {
  const t = tauri();
  if (t) {
    await t.core.invoke("fs_delete", { name });
    return;
  }
  localStorage.removeItem(LS_PREFIX + name);
}

/** The save of the previous Flow State apps (Tauri v2 or Electron), if any. */
export async function readLegacySave(): Promise<string | null> {
  const t = tauri();
  if (!t) return null;
  try {
    return await t.core.invoke<string | null>("load_legacy");
  } catch {
    return null;
  }
}

/** Lets the user pick where to save a JSON file. False when cancelled. */
export async function exportJson(fileName: string, data: unknown): Promise<boolean> {
  const txt = JSON.stringify(data);
  const t = tauri();
  if (t) {
    const path = await t.core.invoke<string | null>("export_file", {
      fileName,
      contents: txt,
    });
    return path !== null;
  }
  const url = URL.createObjectURL(new Blob([txt], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
