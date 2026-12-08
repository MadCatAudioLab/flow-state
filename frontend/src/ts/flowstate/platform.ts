// Flow State: file access. In the desktop app (Tauri) files live in the app
// data folder (%APPDATA%\com.victornery.flowstate.mt); in a plain browser
// (the online version on GitHub Pages, or pnpm dev) they live in IndexedDB,
// which has room for whole books (localStorage stops at ~5 MB).

type TauriGlobal = {
  core: { invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T> };
};

function tauri(): TauriGlobal | undefined {
  return (window as unknown as { __TAURI__?: TauriGlobal }).__TAURI__;
}

export function isDesktop(): boolean {
  return tauri() !== undefined;
}

/** Older browser builds kept the files in localStorage under this prefix. */
const LS_PREFIX = "flowstate.file.";
const DB_NAME = "flowstate";
const STORE = "files";

let dbPromise: Promise<IDBDatabase> | undefined;

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => {
      // ask the browser not to evict the books when space runs low
      void navigator.storage?.persist?.().catch(() => undefined);
      resolve(req.result);
    };
    req.onerror = () => reject(req.error ?? new Error("IndexedDB unavailable"));
  }).catch((e: unknown) => {
    dbPromise = undefined;
    throw e;
  });
  return dbPromise;
}

async function idb<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest,
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = run(tx.objectStore(STORE));
    let result: T;
    req.onsuccess = () => {
      result = req.result as T;
    };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error ?? req.error ?? new Error("IndexedDB error"));
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB aborted"));
  });
}

/** Reads a file of the app data folder, null when it doesn't exist. */
export async function readData(name: string): Promise<string | null> {
  const t = tauri();
  if (t) return t.core.invoke<string | null>("fs_read", { name });
  const stored = await idb<string | undefined>("readonly", (s) => s.get(name));
  if (stored !== undefined) return stored;
  // moves a save from the localStorage era into IndexedDB
  const legacy = localStorage.getItem(LS_PREFIX + name);
  if (legacy !== null) {
    await idb("readwrite", (s) => s.put(legacy, name));
    localStorage.removeItem(LS_PREFIX + name);
  }
  return legacy;
}

/** Writes a file of the app data folder (atomically in the desktop app). */
export async function writeData(name: string, data: string): Promise<void> {
  const t = tauri();
  if (t) {
    await t.core.invoke("fs_write", { name, data });
    return;
  }
  await idb("readwrite", (s) => s.put(data, name));
}

export async function deleteData(name: string): Promise<void> {
  const t = tauri();
  if (t) {
    await t.core.invoke("fs_delete", { name });
    return;
  }
  await idb("readwrite", (s) => s.delete(name));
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
