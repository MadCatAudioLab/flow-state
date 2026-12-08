// Flow State: book library on top of Monkeytype's custom text.
// A book is split in paragraphs (same structure as Flow State 2); each test
// is one paragraph. Finishing it saves the progress and loads the next one.
import { createSignal } from "solid-js";
import { setConfig } from "../config/setters";
import { getConfig } from "../config/store";
import { setCustomTextIndicator } from "../states/core";
import {
  showErrorNotification,
  showNoticeNotification,
  showSuccessNotification,
} from "../states/notifications";
import * as CustomText from "../test/custom-text";
import { cleanTypographySymbols } from "../utils/strings";
import {
  type BookPos,
  type BookRound,
  getBookRound,
  consumeEndParagraphRequest,
  isBookRoundActive,
  setBookRound,
} from "./round-state";
import { deleteData, readData, readLegacySave, writeData } from "./platform";

export type BookStats = {
  /** active typing time (pauses > 2 s removed) */
  ms: number;
  /** characters of correct words, spaces included (net wpm = /5 per minute) */
  correctChars: number;
  /** keystrokes that produced a letter, and how many were wrong */
  keys: number;
  errors: number;
  rounds: number;
};

export type RoundResult = {
  t: number;
  from: BookPos;
  to: BookPos;
  wpm: number;
  acc: number;
  ms: number;
  chars?: number;
  keys?: number;
  errors?: number;
  /** closed with Enter before the end: first word not typed + its chars */
  missed?: { w: number; chars: number; acc: number };
};

export type BookMeta = {
  id: string;
  title: string;
  created: number;
  updated: number;
  paraCount: number;
  wordCount: number;
  pos: BookPos;
  stats: BookStats;
  history: RoundResult[];
  /** detected on import (english, portuguese, spanish...) */
  language?: string;
  /** per paragraph: indexes of the words typed wrong (like the old page colors) */
  marks?: Record<string, number[]>;
  /** paragraphs skipped with Shift+Enter */
  skipped?: number[];
};

type Library = {
  version: 1;
  minWords: number;
  activeBookId: string | null;
  books: BookMeta[];
};

const LIBRARY_FILE = "library.json";
const MAX_HISTORY = 1000;
/** Flow State structure: one paragraph per test */
const ROUND_MIN_WORDS = 1;
export const PARAGRAPHS_PER_PAGE = 20;
const bookFile = (id: string): string => `books/${id}.json`;

const emptyStats = (): BookStats => ({
  ms: 0,
  correctChars: 0,
  keys: 0,
  errors: 0,
  rounds: 0,
});

let library: Library = {
  version: 1,
  minWords: 40,
  activeBookId: null,
  books: [],
};
let loaded = false;
const paragraphCache = new Map<string, string[]>();

/** bumps whenever the library changes, so the UI can refresh */
const [libraryVersion, setLibraryVersion] = createSignal(0);
export { libraryVersion };

const changed = (): void => {
  setLibraryVersion((v) => v + 1);
};

// ---------- numbers ----------

export function netWpm(s: BookStats): number {
  return s.ms > 0 ? s.correctChars / 5 / (s.ms / 60000) : 0;
}

export function accuracy(s: BookStats): number {
  return s.keys > 0 ? ((s.keys - s.errors) / s.keys) * 100 : 100;
}

const wordsOf = (paragraph: string): string[] =>
  cleanTypographySymbols(paragraph)
    .split(/\s+/)
    .filter((w) => w !== "");

/** words already typed before `pos` (needs the paragraphs) */
function wordsBefore(paragraphs: string[], pos: BookPos): number {
  let n = 0;
  for (let i = 0; i < pos.p && i < paragraphs.length; i++) {
    n += wordsOf(paragraphs[i] ?? "").length;
  }
  return n + pos.w;
}

export function progressPercent(meta: BookMeta): number {
  if (meta.pos.p >= meta.paraCount) return 100;
  const paragraphs = paragraphCache.get(meta.id);
  if (paragraphs === undefined || meta.wordCount === 0) {
    return (meta.pos.p / Math.max(1, meta.paraCount)) * 100;
  }
  return (wordsBefore(paragraphs, meta.pos) / meta.wordCount) * 100;
}

// ---------- storage ----------

export async function loadLibrary(): Promise<void> {
  if (loaded) return;
  try {
    const txt = await readData(LIBRARY_FILE);
    if (txt !== null) {
      const data = JSON.parse(txt) as Partial<Library>;
      library = {
        version: 1,
        minWords: data.minWords ?? 40,
        activeBookId: data.activeBookId ?? null,
        books: data.books ?? [],
      };
    }
  } catch (e) {
    showErrorNotification(`Flow State: erro ao ler a biblioteca: ${e}`);
  }
  loaded = true;
  if (library.books.length === 0) await importLegacyOnce();
  changed();
}

async function saveLibrary(): Promise<void> {
  try {
    await writeData(LIBRARY_FILE, JSON.stringify(library));
  } catch (e) {
    showErrorNotification(`Flow State: erro ao salvar: ${e}`);
  }
  changed();
}

async function getParagraphs(id: string): Promise<string[]> {
  const cached = paragraphCache.get(id);
  if (cached) return cached;
  const txt = await readData(bookFile(id));
  if (txt === null) throw new Error("arquivo do livro não encontrado");
  const paragraphs = (JSON.parse(txt) as { paragraphs: string[] }).paragraphs;
  paragraphCache.set(id, paragraphs);
  return paragraphs;
}

/** Paragraphs of a book already loaded (undefined if not loaded yet). */
export function getLoadedParagraphs(id: string): string[] | undefined {
  libraryVersion();
  return paragraphCache.get(id);
}

export function getBook(id: string): BookMeta | undefined {
  libraryVersion();
  return library.books.find((b) => b.id === id);
}

export function getBooks(): BookMeta[] {
  return library.books;
}

export function getActiveBookId(): string | null {
  return library.activeBookId;
}

const SKIP_COLOR_KEY = "flowstate.skippedColor";
export const DEFAULT_SKIPPED_COLOR = "#e2b714";
const [skippedColor, setSkippedColorSignal] = createSignal(
  localStorage.getItem(SKIP_COLOR_KEY) ?? DEFAULT_SKIPPED_COLOR,
);
/** Color of the paragraphs skipped with Shift+Enter (reactive). */
export function getSkippedColor(): string {
  return skippedColor();
}
export function setSkippedColor(c: string): void {
  localStorage.setItem(SKIP_COLOR_KEY, c);
  setSkippedColorSignal(c);
}

export function getMinWords(): number {
  return library.minWords;
}

export async function setMinWords(n: number): Promise<void> {
  library.minWords = Math.max(1, Math.min(2000, Math.round(n)));
  await saveLibrary();
  // rebuild the loaded round with the new size
  const r = getBookRound();
  if (r && isBookRoundActive()) await loadRound(r.bookId);
}

// ---------- adding books ----------

const newId = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export async function addBook(
  title: string,
  paragraphs: string[],
  pos: BookPos = { p: 0, w: 0 },
  stats: BookStats = emptyStats(),
  history: RoundResult[] = [],
): Promise<BookMeta> {
  const clean = paragraphs.map((p) => p.trim()).filter((p) => p !== "");
  if (clean.length === 0) throw new Error("nenhum texto encontrado");
  const id = newId();
  await writeData(bookFile(id), JSON.stringify({ paragraphs: clean }));
  paragraphCache.set(id, clean);
  const meta: BookMeta = {
    id,
    title: title.replace(/\.[^/.]+$/, "") || "Livro",
    created: Date.now(),
    updated: Date.now(),
    paraCount: clean.length,
    wordCount: clean.reduce((n, p) => n + wordsOf(p).length, 0),
    pos: { p: Math.min(pos.p, clean.length), w: pos.w },
    stats,
    history,
  };
  meta.language = detectLanguage(clean);
  library.books.unshift(meta);
  await saveLibrary();
  return meta;
}

const STOPWORDS: Record<string, string[]> = {
  portuguese: ["de", "que", "não", "uma", "com", "para", "os", "se", "na", "ele", "mas", "como", "foi", "ao", "das", "é", "você", "também", "isso", "ela"],
  english: ["the", "and", "of", "to", "is", "that", "it", "with", "was", "for", "he", "she", "you", "but", "this", "they", "have", "not", "his", "her"],
  spanish: ["el", "que", "los", "del", "las", "por", "una", "con", "pero", "muy", "está", "fue", "ella", "también", "sus", "le", "es", "como", "más", "yo"],
  french: ["le", "les", "des", "est", "une", "dans", "qui", "pas", "pour", "sur", "avec", "il", "elle", "mais", "nous", "vous", "était", "ce", "du", "au"],
  german: ["der", "die", "und", "das", "ist", "nicht", "mit", "sich", "ein", "eine", "auf", "auch", "es", "zu", "dem", "den", "ich", "sie", "war", "aber"],
  italian: ["il", "che", "di", "non", "per", "una", "sono", "della", "gli", "anche", "come", "ma", "nel", "lo", "questo", "è", "le", "si", "ha", "era"],
};

/** Guesses the book language from common words (sample of the text). */
export function detectLanguage(paragraphs: string[]): string {
  const words = paragraphs
    .slice(0, 400)
    .join(" ")
    .toLowerCase()
    .split(/[^a-zà-ÿ]+/)
    .slice(0, 20000);
  let best = "english";
  let bestScore = -1;
  for (const [lang, list] of Object.entries(STOPWORDS)) {
    const set = new Set(list);
    let score = 0;
    for (const w of words) if (set.has(w)) score++;
    if (score > bestScore) {
      best = lang;
      bestScore = score;
    }
  }
  return best;
}

/** Monkeytype only ships these word lists in the app. */
const SHIPPED_LANGUAGES = new Set(["english", "portuguese"]);

type LegacyEntry = {
  s?: string;
  states?: string[];
  skipped?: boolean;
  activeMs?: number;
  keystrokes?: number;
  errors?: number;
  correct?: number;
  endPos?: number;
  ppm?: number;
};

/** Flow State 2 (Tauri) / Flow State 1 (Electron) save -> book */
async function addLegacySave(data: Record<string, unknown>): Promise<BookMeta> {
  const paragraphs = data["paragraphs"] as string[];
  const hist = ((data["history"] ?? data["pHistory"] ?? []) as (LegacyEntry | null)[]);
  const stats = emptyStats();
  for (const h of hist) {
    if (!h || h.skipped === true) continue;
    const states = typeof h.s === "string" ? h.s : (h.states ?? []).join("");
    const end = h.endPos ?? states.length;
    let correct = h.correct;
    let errors = h.errors;
    if (correct === undefined || errors === undefined) {
      correct = 0;
      errors = 0;
      for (let i = 0; i < end && i < states.length; i++) {
        if (states[i] === "c") correct++;
        else if (states[i] === "i") errors++;
      }
    }
    const ms =
      h.activeMs ?? ((h.ppm ?? 0) > 0 ? (end / 5 / (h.ppm as number)) * 60000 : 0);
    stats.ms += ms;
    stats.correctChars += correct;
    stats.keys += h.keystrokes ?? correct + errors;
    stats.errors += errors;
    stats.rounds++;
  }
  const pIndex = typeof data["pIndex"] === "number" ? data["pIndex"] : 0;
  const name = typeof data["fileName"] === "string" ? data["fileName"] : "Livro";
  // old per-letter colors -> wrong words per paragraph
  const marks: Record<string, number[]> = {};
  const skipped: number[] = [];
  hist.forEach((h, p) => {
    if (!h) return;
    if (h.skipped === true) {
      skipped.push(p);
      return;
    }
    const states = typeof h.s === "string" ? h.s : (h.states ?? []).join("");
    const text = paragraphs[p] ?? "";
    const wrong: number[] = [];
    let w = 0;
    let inWord = false;
    let bad = false;
    for (let i = 0; i <= text.length; i++) {
      const ch = text[i];
      if (ch === undefined || /\s/.test(ch)) {
        if (inWord) {
          if (bad) wrong.push(w);
          w++;
        }
        inWord = false;
        bad = false;
      } else {
        inWord = true;
        if (states[i] === "i") bad = true;
      }
    }
    marks[String(p)] = wrong;
  });
  const meta = await addBook(name, paragraphs, { p: pIndex, w: 0 }, stats);
  meta.marks = marks;
  meta.skipped = skipped;
  await saveLibrary();
  return meta;
}

async function importLegacyOnce(): Promise<void> {
  if (localStorage.getItem("flowstate.legacyChecked") !== null) return;
  localStorage.setItem("flowstate.legacyChecked", "1");
  const txt = await readLegacySave();
  if (txt === null) return;
  try {
    const meta = await addLegacySave(JSON.parse(txt) as Record<string, unknown>);
    showSuccessNotification(
      `Progresso do Flow State antigo importado: ${meta.title}`,
      { durationMs: 6000 },
    );
  } catch (e) {
    console.warn("legacy import failed", e);
  }
}

/** Imports a PDF, TXT or JSON (book export, full backup or old Flow State save). */
export async function importFile(
  file: File,
  onProgress?: (msg: string) => void,
): Promise<string> {
  const name = file.name;
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) {
    const { processPdf } = await import("./pdf");
    const paragraphs = await processPdf(await file.arrayBuffer(), (i, n) =>
      onProgress?.(`lendo página ${i} de ${n}`),
    );
    const meta = await addBook(name, paragraphs);
    return `"${meta.title}" importado (${meta.paraCount} parágrafos)`;
  }
  if (lower.endsWith(".json")) {
    const data = JSON.parse(await file.text()) as Record<string, unknown>;
    return importJsonData(data);
  }
  const { processTxt } = await import("./pdf");
  const meta = await addBook(name, processTxt(await file.text()));
  return `"${meta.title}" importado (${meta.paraCount} parágrafos)`;
}

type BookExport = {
  flowstateBook: 1;
  meta: BookMeta;
  paragraphs: string[];
};

async function importBookExport(b: BookExport): Promise<BookMeta> {
  return addBook(b.meta.title, b.paragraphs, b.meta.pos, b.meta.stats, b.meta.history);
}

async function importJsonData(data: Record<string, unknown>): Promise<string> {
  if (data["flowstateLibrary"] === 1) {
    const books = data["books"] as BookExport[];
    for (const b of books) await importBookExport(b);
    if (typeof data["minWords"] === "number") library.minWords = data["minWords"];
    if (data["monkeytypeConfig"] !== undefined) {
      localStorage.setItem("config", JSON.stringify(data["monkeytypeConfig"]));
    }
    await saveLibrary();
    return `${books.length} livro(s) restaurado(s)`;
  }
  if (data["flowstateBook"] === 1) {
    const meta = await importBookExport(data as unknown as BookExport);
    return `"${meta.title}" importado`;
  }
  if (Array.isArray(data["paragraphs"])) {
    const meta = await addLegacySave(data);
    return `"${meta.title}" importado do Flow State antigo`;
  }
  throw new Error("arquivo JSON não reconhecido");
}

// ---------- export ----------

export async function exportBookData(id: string): Promise<BookExport> {
  const meta = library.books.find((b) => b.id === id);
  if (!meta) throw new Error("livro não encontrado");
  return { flowstateBook: 1, meta, paragraphs: await getParagraphs(id) };
}

export async function exportAllData(): Promise<unknown> {
  const books: BookExport[] = [];
  for (const b of library.books) books.push(await exportBookData(b.id));
  let monkeytypeConfig: unknown = undefined;
  try {
    monkeytypeConfig = JSON.parse(localStorage.getItem("config") ?? "null");
  } catch {
    // ignore
  }
  return {
    flowstateLibrary: 1,
    savedAt: Date.now(),
    minWords: library.minWords,
    books,
    monkeytypeConfig,
  };
}

// ---------- editing ----------

export async function deleteBook(id: string): Promise<void> {
  library.books = library.books.filter((b) => b.id !== id);
  paragraphCache.delete(id);
  if (library.activeBookId === id) library.activeBookId = null;
  if (getBookRound()?.bookId === id) {
    setBookRound(null);
    setCustomTextIndicator(undefined);
  }
  await deleteData(bookFile(id));
  await saveLibrary();
}

export async function resetBook(id: string): Promise<void> {
  const meta = library.books.find((b) => b.id === id);
  if (!meta) return;
  meta.pos = { p: 0, w: 0 };
  meta.stats = emptyStats();
  meta.history = [];
  meta.marks = {};
  meta.skipped = [];
  meta.updated = Date.now();
  await saveLibrary();
  if (getBookRound()?.bookId === id) await loadRound(id);
}

/** Moves the position by whole paragraphs (skip / go back). */
export async function moveParagraph(id: string, delta: number): Promise<void> {
  const meta = library.books.find((b) => b.id === id);
  if (!meta) return;
  const p =
    delta < 0 && meta.pos.w > 0 ? meta.pos.p : meta.pos.p + delta;
  meta.pos = { p: Math.max(0, Math.min(meta.paraCount, p)), w: 0 };
  await saveLibrary();
  if (getBookRound()?.bookId === id) await loadRound(id);
}

// ---------- rounds ----------

/** Loads the next round of a book into the custom text. False when finished. */
export async function loadRound(id: string): Promise<boolean> {
  const meta = library.books.find((b) => b.id === id);
  if (!meta) return false;
  const paragraphs = await getParagraphs(id);
  meta.language ??= detectLanguage(paragraphs);
  const words: string[] = [];
  const wordMap: BookPos[] = [];
  let p = meta.pos.p;
  let w = meta.pos.w;
  while (p < paragraphs.length) {
    const pw = wordsOf(paragraphs[p] ?? "");
    for (; w < pw.length; w++) {
      words.push(pw[w] as string);
      wordMap.push({ p, w });
    }
    p++;
    w = 0;
    if (words.length >= ROUND_MIN_WORDS) break;
    // paragraph break inside the round: Enter ends the paragraph
    if (words.length > 0 && p < paragraphs.length) {
      words[words.length - 1] += "\n";
    }
  }
  if (words.length === 0) {
    setBookRound(null);
    return false;
  }
  // a round never ends with a newline
  words[words.length - 1] = (words[words.length - 1] as string).replace(/\n$/, "");

  const label = `📖 ${meta.title}`;
  const round: BookRound = {
    bookId: id,
    label,
    start: { ...meta.pos },
    wordMap,
    end: { p, w: 0 },
  };
  CustomText.setMode("repeat");
  CustomText.setPipeDelimiter(false);
  CustomText.setText(words);
  CustomText.setLimitMode("word");
  CustomText.setLimitValue(words.length);
  setCustomTextIndicator({ name: label, isLong: false });
  setBookRound(round);
  if (library.activeBookId !== id) {
    library.activeBookId = id;
    await saveLibrary();
  }
  return true;
}

/**
 * Starts (or continues) a book: loads its round and switches to custom mode.
 * The caller restarts the test. False when the book is finished.
 */
export async function startBook(id: string): Promise<boolean> {
  const ok = await loadRound(id);
  if (!ok) {
    showNoticeNotification(
      "Este livro já foi concluído. Zere o progresso para recomeçar.",
    );
    return false;
  }
  applyBookSettings(id);
  return true;
}

function applyBookSettings(id: string): void {
  if (getConfig.mode !== "custom") setConfig("mode", "custom");
  // Flow State: words can always be corrected (freedom mode), once by default
  if (localStorage.getItem("flowstate.freedomSet") === null) {
    localStorage.setItem("flowstate.freedomSet", "1");
    if (!getConfig.freedomMode) setConfig("freedomMode", true);
  }
  const meta = library.books.find((b) => b.id === id);
  const lang = meta?.language;
  if (lang !== undefined && SHIPPED_LANGUAGES.has(lang) && getConfig.language !== lang) {
    setConfig("language", lang as never);
  }
}

/** On app start: puts the last book back in the custom text. */
export async function resumeOnBoot(): Promise<boolean> {
  await loadLibrary();
  const id = library.activeBookId;
  if (id === null) return false;
  try {
    const ok = await loadRound(id);
    if (ok) applyBookSettings(id);
    return ok;
  } catch (e) {
    console.warn("Flow State resume failed", e);
    return false;
  }
}

/**
 * Called when a test ends. Saves the round's stats and position and loads
 * the next round. Returns false when the test was not a book round.
 */
export async function onBookTestEnd(opts: {
  wpm: number;
  acc: number;
  testDurationS: number;
  correctWordChars: number;
  keys: number;
  errors: number;
  bailedOut: boolean;
  typedWords: number;
  /** indexes (in the round) of the words typed wrong */
  wrongWords: number[];
}): Promise<"next" | "stay" | false> {
  const round = getBookRound();
  if (round === null || !isBookRoundActive()) return false;
  const meta = library.books.find((b) => b.id === round.bookId);
  if (!meta) return false;

  const endParagraph = consumeEndParagraphRequest();
  const typed = opts.bailedOut
    ? Math.max(0, Math.min(opts.typedWords, round.wordMap.length))
    : round.wordMap.length;
  // Enter closes the paragraph: the words not typed are marked as missed
  if (endParagraph) {
    for (let i = typed; i < round.wordMap.length; i++) opts.wrongWords.push(i);
  }
  const marked = endParagraph ? round.wordMap.length : typed;
  const newPos =
    endParagraph || typed >= round.wordMap.length
      ? round.end
      : (round.wordMap[typed] as BookPos);

  if (typed > 0) {
    meta.marks ??= {};
    for (let i = 0; i < marked; i++) {
      const at = round.wordMap[i] as BookPos;
      const key = String(at.p);
      if (at.w === 0 || meta.marks[key] === undefined) meta.marks[key] = [];
    }
    for (const i of opts.wrongWords) {
      const at = round.wordMap[i];
      if (at === undefined || i >= marked) continue;
      (meta.marks[String(at.p)] ??= []).push(at.w);
    }
    if (meta.skipped) {
      meta.skipped = meta.skipped.filter((p) => p !== round.start.p);
    }
    // closed early with Enter: the untyped chars count as errors
    let missed: RoundResult["missed"];
    if (endParagraph && typed < round.wordMap.length) {
      const paras = await getParagraphs(meta.id);
      let chars = 0;
      for (let i = typed; i < round.wordMap.length; i++) {
        const at = round.wordMap[i] as BookPos;
        chars += (wordsOf(paras[at.p] ?? "")[at.w] ?? "").length + 1;
      }
      missed = { w: (round.wordMap[typed] as BookPos).w, chars, acc: opts.acc };
      opts.keys += chars;
      opts.errors += chars;
      opts.acc = opts.keys > 0 ? ((opts.keys - opts.errors) / opts.keys) * 100 : 0;
    }
    const ms = Math.round(opts.testDurationS * 1000);
    meta.stats.ms += ms;
    meta.stats.correctChars += opts.correctWordChars;
    meta.stats.keys += opts.keys;
    meta.stats.errors += opts.errors;
    meta.stats.rounds++;
    meta.history.push({
      t: Date.now(),
      from: round.start,
      to: newPos,
      wpm: Math.round(opts.wpm * 100) / 100,
      acc: Math.round(opts.acc * 100) / 100,
      ms,
      chars: opts.correctWordChars,
      keys: opts.keys,
      errors: opts.errors,
      ...(missed && { missed }),
    });
    if (meta.history.length > MAX_HISTORY) {
      meta.history = meta.history.slice(-MAX_HISTORY);
    }
  }
  meta.pos = { ...newPos };
  meta.updated = Date.now();
  // load the next round first, so "next test" already gets it
  const hasMore = await loadRound(meta.id);
  await saveLibrary();

  if (opts.bailedOut && typed > 0 && !endParagraph) {
    showSuccessNotification("Progresso do livro salvo", { durationMs: 3000 });
  }
  if (!hasMore) {
    showSuccessNotification(`Livro concluído: ${meta.title}! 🎉`, {
      durationMs: 8000,
      important: true,
    });
  }
  return hasMore && (!opts.bailedOut || endParagraph) ? "next" : "stay";
}

/** Shift+Enter: skips the paragraph on screen and loads the next one. */
export async function skipCurrentParagraph(): Promise<boolean> {
  const round = getBookRound();
  if (round === null || !isBookRoundActive()) return false;
  const meta = library.books.find((b) => b.id === round.bookId);
  if (!meta) return false;
  const p = round.start.p;
  meta.skipped = [...(meta.skipped ?? []).filter((x) => x !== p), p];
  if (meta.marks) delete meta.marks[String(p)];
  meta.pos = { p: p + 1, w: 0 };
  meta.updated = Date.now();
  const hasMore = await loadRound(meta.id);
  await saveLibrary();
  if (!hasMore) {
    showSuccessNotification(`Livro concluído: ${meta.title}! 🎉`, {
      durationMs: 8000,
      important: true,
    });
  }
  return hasMore;
}

/**
 * Backspace at the start of a paragraph: goes back to the previous one to
 * type it again. Its last result is taken out of the book stats.
 */
/**
 * Backspace right after closing a paragraph early with Enter: reopen it at
 * the first word not typed. The missed words stop counting as errors.
 */
export async function resumeClosedParagraph(): Promise<boolean> {
  const round = getBookRound();
  if (round === null || !isBookRoundActive() || round.start.w > 0) return false;
  const meta = library.books.find((b) => b.id === round.bookId);
  if (!meta) return false;
  const p = round.start.p - 1;
  const last = meta.history[meta.history.length - 1];
  if (p < 0 || last?.missed === undefined || last.from.p !== p) return false;
  const m = last.missed;
  meta.stats.keys = Math.max(0, meta.stats.keys - m.chars);
  meta.stats.errors = Math.max(0, meta.stats.errors - m.chars);
  last.keys = Math.max(0, (last.keys ?? 0) - m.chars);
  last.errors = Math.max(0, (last.errors ?? 0) - m.chars);
  last.acc = m.acc;
  last.to = { p, w: m.w };
  delete last.missed;
  if (meta.marks?.[String(p)]) {
    meta.marks[String(p)] = meta.marks[String(p)]!.filter((w) => w < m.w);
  }
  meta.pos = { p, w: m.w };
  meta.updated = Date.now();
  const ok = await loadRound(meta.id);
  await saveLibrary();
  return ok;
}

/** Stats of a finished paragraph (all its rounds), for its stamp. */
export function paragraphStamp(
  meta: BookMeta,
  p: number,
): { wpm: number; acc: number; ms: number; missed: boolean } | null {
  const entries: RoundResult[] = [];
  for (let i = meta.history.length - 1; i >= 0; i--) {
    const h = meta.history[i] as RoundResult;
    if (h.from.p !== p) continue;
    entries.push(h);
    if (h.from.w === 0) break;
  }
  if (entries.length === 0) return null;
  const s = { ms: 0, correctChars: 0, keys: 0, errors: 0, rounds: 0 };
  for (const h of entries) {
    s.ms += h.ms;
    s.correctChars += h.chars ?? (h.wpm * 5 * h.ms) / 60000;
    s.keys += h.keys ?? 0;
    s.errors += h.errors ?? 0;
  }
  const acc =
    s.keys > 0 ? accuracy(s) : (entries[0] as RoundResult).acc;
  return {
    wpm: netWpm(s),
    acc,
    ms: s.ms,
    missed: entries.some((h) => h.missed !== undefined),
  };
}

export async function goBackParagraph(): Promise<boolean> {
  const round = getBookRound();
  if (round === null || !isBookRoundActive()) return false;
  const meta = library.books.find((b) => b.id === round.bookId);
  if (!meta) return false;
  const p = round.start.w > 0 ? round.start.p : round.start.p - 1;
  if (p < 0) return false;
  // the paragraph's last attempt (it may be split in several rounds)
  for (;;) {
    const idx = meta.history.map((h) => h.from.p).lastIndexOf(p);
    const last = idx >= 0 ? meta.history[idx] : undefined;
    if (last === undefined) break;
    meta.stats.ms = Math.max(0, meta.stats.ms - last.ms);
    meta.stats.correctChars = Math.max(0, meta.stats.correctChars - (last.chars ?? 0));
    meta.stats.keys = Math.max(0, meta.stats.keys - (last.keys ?? 0));
    meta.stats.errors = Math.max(0, meta.stats.errors - (last.errors ?? 0));
    meta.stats.rounds = Math.max(0, meta.stats.rounds - 1);
    meta.history.splice(idx, 1);
    if (last.from.w === 0) break;
  }
  if (meta.marks) delete meta.marks[String(p)];
  if (meta.skipped) meta.skipped = meta.skipped.filter((x) => x !== p);
  meta.pos = { p, w: 0 };
  meta.updated = Date.now();
  const ok = await loadRound(meta.id);
  await saveLibrary();
  return ok;
}
