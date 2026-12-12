// Flow State: idioma da interface (português ou inglês), como no MadCatEQ.
// O código continua escrito em português; em inglês, um tradutor troca na
// tela os textos (nós de texto e os atributos aria-label, title e
// placeholder) pelos de i18n-en.ts, e desfaz ao voltar para o português.
// O texto dos livros e o que se digita nunca são traduzidos.

import { createSignal } from "solid-js";

import { EN } from "./i18n-en";

export type Lang = "pt" | "en";

const LS_KEY = "flowstate.lang";

function initialLang(): Lang {
  try {
    const v = localStorage.getItem(LS_KEY);
    if (v === "pt" || v === "en") return v;
  } catch {
    // sem localStorage: segue a língua do navegador
  }
  const nav = typeof navigator !== "undefined" ? navigator.language : "pt";
  return /^pt\b/i.test(nav) ? "pt" : "en";
}

const [lang, setLangSignal] = createSignal<Lang>(initialLang());
/** O idioma atual (reativo). */
export const getLang = lang;

const norm = (s: string): string => s.replace(/\s+/g, " ").trim();

// textos fixos e modelos com {0}, {1}…
const EXACT = new Map<string, string>();
const RULES: { re: RegExp; en: string }[] = [];
for (const [pt, en] of Object.entries(EN)) {
  const k = norm(pt);
  if (/\{\d\}/.test(k)) {
    const src = k
      .split(/(\{\d\})/)
      .map((part) =>
        /^\{\d\}$/.test(part)
          ? "([\\s\\S]*?)"
          : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      )
      .join("");
    RULES.push({ re: new RegExp(`^${src}$`), en });
  } else {
    EXACT.set(k, en);
  }
}

function translateCore(t: string): string | undefined {
  const exact = EXACT.get(t);
  if (exact !== undefined) return exact;
  for (const { re, en } of RULES) {
    const m = re.exec(t);
    if (m) {
      return en.replace(/\{(\d)\}/g, (_, i: string) =>
        tr(m[Number(i) + 1] ?? ""),
      );
    }
  }
  // "Colemak · Cmk-eD-De · alemão": traduz cada parte que tiver tradução
  if (t.includes(" · ")) {
    const parts = t.split(" · ");
    const out = parts.map((p) => EXACT.get(p) ?? p);
    if (out.some((p, i) => p !== parts[i])) return out.join(" · ");
  }
  return undefined;
}

const cache = new Map<string, string>();

/** O texto no idioma atual (o português é o original). */
export function tr(s: string): string {
  if (lang() !== "en" || s === "" || !/[A-Za-zÀ-ÿ]/.test(s)) return s;
  const hit = cache.get(s);
  if (hit !== undefined) return hit;
  const t = norm(s);
  const en = translateCore(t);
  let out = s;
  if (en !== undefined) {
    const lead = /^\s*/.exec(s)?.[0] ?? "";
    const trail = /\s*$/.exec(s)?.[0] ?? "";
    out = lead + en + trail;
  }
  if (cache.size > 5000) cache.clear();
  cache.set(s, out);
  return out;
}

// ── tradução da tela ──

const ATTRS = ["aria-label", "title", "placeholder"];
/** Onde nada é traduzido: o livro, o que se digita e campos de texto. */
const SKIP =
  "#words,#wordsInput,[data-fs-par],[data-i18n-skip],textarea,input,pre,script,style";
/** Atributos não são traduzidos no livro nem onde se pede para pular. */
const SKIP_ATTR = "#words,[data-fs-par],[data-i18n-skip]";

const textOrig = new WeakMap<Text, { orig: string; out: string }>();
const attrOrig = new WeakMap<
  Element,
  Map<string, { orig: string; out: string }>
>();
let busy = false;
let started = false;

/** Texto da interface dentro do livro (o carimbo de ppm) tem data-i18n. */
function skipped(el: Element | null): boolean {
  if (el === null) return false;
  if (el.closest("[data-i18n]") !== null) return false;
  return el.closest(SKIP) !== null;
}

function doText(n: Text): void {
  const rec = textOrig.get(n);
  if (lang() === "en") {
    if (rec && n.data === rec.out) return;
    if (skipped(n.parentElement)) return;
    const o = n.data;
    const e = tr(o);
    if (e !== o) {
      textOrig.set(n, { orig: o, out: e });
      n.data = e;
    } else if (rec) {
      textOrig.delete(n);
    }
  } else if (rec) {
    if (n.data === rec.out) n.data = rec.orig;
    textOrig.delete(n);
  }
}

function doAttr(el: Element, a: string): void {
  const v = el.getAttribute(a);
  if (v === null) return;
  let m = attrOrig.get(el);
  const rec = m?.get(a);
  if (lang() === "en") {
    if (rec?.out === v) return;
    if (el.closest(SKIP_ATTR) !== null) return;
    const e = tr(v);
    if (e !== v) {
      if (!m) {
        m = new Map();
        attrOrig.set(el, m);
      }
      m.set(a, { orig: v, out: e });
      el.setAttribute(a, e);
    } else if (rec && m) {
      m.delete(a);
    }
  } else if (rec && m) {
    if (v === rec.out) el.setAttribute(a, rec.orig);
    m.delete(a);
  }
}

function walk(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    doText(root as Text);
    return;
  }
  if (
    root.nodeType !== Node.ELEMENT_NODE &&
    root.nodeType !== Node.DOCUMENT_NODE
  ) {
    return;
  }
  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    // o texto que se digita muda a cada tecla: nem entra
    if (lang() === "en" && el.closest("#words") !== null) return;
    for (const a of ATTRS) doAttr(el, a);
  }
  const w = document.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
  );
  let n: Node | null;
  while ((n = w.nextNode())) {
    if (n.nodeType === Node.TEXT_NODE) doText(n as Text);
    else for (const a of ATTRS) doAttr(n as Element, a);
  }
}

const observer =
  typeof MutationObserver !== "undefined"
    ? new MutationObserver((records) => {
        if (busy) return;
        busy = true;
        try {
          for (const r of records) {
            if (r.type === "characterData") {
              doText(r.target as Text);
            } else if (r.type === "attributes") {
              doAttr(r.target as Element, r.attributeName ?? "");
            } else {
              r.addedNodes.forEach(walk);
            }
          }
        } finally {
          busy = false;
          observer?.takeRecords();
        }
      })
    : undefined;

function apply(): void {
  document.documentElement.lang = lang() === "en" ? "en" : "pt-BR";
  busy = true;
  try {
    walk(document.body);
  } finally {
    busy = false;
    observer?.takeRecords();
  }
  // só observa a tela quando há o que traduzir
  if (lang() === "en") {
    observer?.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS,
    });
  } else {
    observer?.disconnect();
  }
}

export function setLang(l: Lang): void {
  if (l === lang()) return;
  setLangSignal(l);
  cache.clear();
  try {
    localStorage.setItem(LS_KEY, l);
  } catch {
    // ignora
  }
  if (started) apply();
}

export function toggleLang(): void {
  setLang(lang() === "en" ? "pt" : "en");
}

/** Liga o tradutor (uma vez, depois que a página existe). */
export function startI18n(): void {
  if (started) return;
  started = true;
  // confirm/alert com o texto traduzido
  if (typeof window.confirm === "function") {
    const c = window.confirm.bind(window);
    window.confirm = (m?: string) => c(m === undefined ? m : tr(m));
  }
  if (typeof window.alert === "function") {
    const a = window.alert.bind(window);
    window.alert = (m?: unknown) => a(typeof m === "string" ? tr(m) : m);
  }
  apply();
}
