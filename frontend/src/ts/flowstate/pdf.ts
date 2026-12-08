// Flow State: PDF / TXT to typable paragraphs (ported from Flow State 2).
// Uses line positions (vertical gap, indent, short line) to find paragraphs,
// drops repeated headers/footers and page numbers, fixes end-of-line hyphens.
/* eslint-disable */
// oxlint-disable
type Line = { y: number; x: number; right: number; h: number; text: string };
type Item = { str: string; transform: number[]; width?: number; height?: number };


// Usa a posição das linhas (espaçamento vertical, recuo, linha curta) para
// detectar parágrafos, remove cabeçalhos/rodapés/números de página e
// normaliza caracteres que não existem no teclado.

const CLITICS = /^(se|me|te|nos|vos|lhe|lhes|o|a|os|as|lo|la|los|las|no|na|nos|nas)\b/i;
const SENTENCE_END = /[.!?:;…»"”’)\]]$/;
const MAX_PARAGRAPH = 2500;

// Deixa o texto digitável sem perder a leitura
export const normalizeText = (txt: string): string =>
  txt
    .normalize('NFC') // acentos decompostos (a + ´) viram uma letra só
    .replace(/[­​-‍⁠﻿]/g, '') // hífen invisível e zero-width
    .replace(/[  -   　\t]/g, ' ') // espaços especiais
    .replace(/ﬀ/g, 'ff').replace(/ﬁ/g, 'fi').replace(/ﬂ/g, 'fl')
    .replace(/ﬃ/g, 'ffi').replace(/ﬄ/g, 'ffl').replace(/ﬅ|ﬆ/g, 'st')
    .replace(/…/g, '...')
    .replace(/--/g, '—')
    .replace(/\s+([.,:;!?])/g, '$1')
    .replace(/ {2,}/g, ' ')
    .trim();

const percentile = (arr: number[], q: number): number => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0;
};
const median = (arr: number[]): number => percentile(arr, 0.5);

// Agrupa os itens do pdf.js em linhas (mesmo y, com tolerância)
const buildLines = (items: Item[]): Line[] => {
  const parts = items
    .filter((it) => it.str && it.str.trim())
    .map((it) => ({
      str: it.str,
      x: it.transform[4] ?? 0,
      y: it.transform[5] ?? 0,
      w: it.width || 0,
      h: Math.abs(it.height || (it.transform[3] ?? 0) || 10),
    }))
    .sort((a, b) => b.y - a.y || a.x - b.x);

  const lines: { y: number; items: any[] }[] = [];
  for (const p of parts) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - p.y) <= Math.max(2, p.h * 0.4)) {
      last.items.push(p);
    } else {
      lines.push({ y: p.y, items: [p] });
    }
  }
  return lines.map((l) => {
    l.items.sort((a, b) => a.x - b.x);
    let text = '';
    let prevEnd = null;
    for (const it of l.items) {
      if (prevEnd !== null && it.x - prevEnd > it.h * 0.15 && !text.endsWith(' ') && !it.str.startsWith(' ')) text += ' ';
      text += it.str;
      prevEnd = it.x + it.w;
    }
    return {
      y: l.y,
      x: l.items[0].x,
      right: Math.max(...l.items.map((i) => i.x + i.w)),
      h: median(l.items.map((i) => i.h)),
      text: text.replace(/\s+/g, ' ').trim(),
    };
  }).filter((l) => l.text);
};

const headerKey = (t: string): string => t.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
const isPageNumber = (t: string): boolean => /^[\s\-–—|•·]*([0-9]{1,4}|[ivxlcdm]{1,6})[\s\-–—|•·]*$/i.test(t);

// Junta uma linha ao parágrafo tratando hifenização de fim de linha
const joinLine = (para: string, line: string): string => {
  if (!para) return line;
  if (/[A-Za-zÀ-ÿ][-\u00AD]$/.test(para)) {
    const nextWord = line.split(' ')[0] ?? '';
    if (para.endsWith('-') && (CLITICS.test(nextWord) || /^[A-ZÀ-Ý]/.test(nextWord))) return para + line; // mantém "disse-se", "Rio-Grande"
    return para.slice(0, -1) + line; // "pala-\nvra" -> "palavra"
  }
  return para + ' ' + line;
};

// Quebra parágrafos gigantes em pontos finais, para não pesar na digitação
const splitLong = (p: string): string[] => {
  if (p.length <= MAX_PARAGRAPH) return [p];
  const out: string[] = [];
  let rest = p;
  while (rest.length > MAX_PARAGRAPH) {
    const window = rest.slice(0, MAX_PARAGRAPH);
    const m = [...window.matchAll(/[.!?…]["”’»)]?\s/g)].pop();
    const cut = m && (m.index ?? 0) > MAX_PARAGRAPH * 0.4 ? (m.index ?? 0) + m[0].length : (window.lastIndexOf(' ') > 0 ? window.lastIndexOf(' ') + 1 : MAX_PARAGRAPH);
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut);
  }
  if (rest.trim()) out.push(rest.trim());
  return out;
};

export const processPdf = async (
  arrayBuffer: ArrayBuffer,
  onProgress?: (page: number, total: number) => void,
): Promise<string[]> => {
  const pdfjsLib: any = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: Line[][] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    pages.push(buildLines(content.items));
    page.cleanup();
    if (onProgress) onProgress(i, pdf.numPages);
  }

  // Cabeçalhos/rodapés: primeira/última linha que se repete em várias páginas
  const counts = new Map<string, number>();
  for (const lines of pages) {
    const edges = new Set([lines[0], lines[1], lines[lines.length - 1], lines[lines.length - 2]].filter((l): l is Line => l !== undefined));
    for (const l of edges) counts.set(headerKey(l.text), (counts.get(headerKey(l.text)) || 0) + 1);
  }
  const minRepeat = Math.max(3, Math.floor(pages.length * 0.25));
  const cleanPages = pages.map((lines) =>
    lines.filter((l, idx) => {
      const edge = idx < 2 || idx >= lines.length - 2;
      if (!edge) return true;
      if (isPageNumber(l.text)) return false;
      return (counts.get(headerKey(l.text)) || 0) < minRepeat;
    })
  );

  // Margens típicas do livro
  const allLines = cleanPages.flat();
  const leftMargin = percentile(allLines.map((l) => Math.round(l.x)), 0.1); // recuos ficam acima disso
  const rightMargin = percentile(allLines.map((l) => Math.round(l.right)), 0.9);
  const bodyWidth = Math.max(1, rightMargin - leftMargin);

  const paragraphs: string[] = [];
  let current = '';
  let prev: Line | null = null;

  const flush = () => {
    const t = normalizeText(current);
    if (t && !isPageNumber(t)) paragraphs.push(...splitLong(t));
    current = '';
  };

  for (const lines of cleanPages) {
    const gaps: number[] = [];
    for (let k = 1; k < lines.length; k++) gaps.push(lines[k - 1]!.y - lines[k]!.y);
    const normalGap = median(gaps.filter((g) => g > 0)) || 0;

    lines.forEach((line, k) => {
      let newPara = false;
      if (prev) {
        const gap = k > 0 ? lines[k - 1]!.y - line.y : 0;
        const bigGap = k > 0 && normalGap > 0 && gap > normalGap * 1.45;
        const indented = line.x - leftMargin > Math.max(line.h * 0.8, bodyWidth * 0.02);
        const prevShort = rightMargin - prev.right > bodyWidth * 0.12;
        const prevEnds = SENTENCE_END.test(prev.text);
        const startsLower = /^[a-zà-ÿ]/.test(line.text);
        newPara = !startsLower && (bigGap || (prevEnds && (indented || prevShort)));
      }
      if (newPara) flush();
      current = joinLine(current, line.text);
      prev = line;
    });
  }
  flush();

  return paragraphs;
};

/** Plain text: blank lines separate paragraphs (single newlines when there are none). */
export const processTxt = (txt: string): string[] => {
  const clean = txt.replace(/\r\n?/g, "\n");
  const blocks = /\n\s*\n/.test(clean) ? clean.split(/\n\s*\n/) : clean.split("\n");
  const out: string[] = [];
  for (const b of blocks) {
    const t = normalizeText(b.replace(/\s*\n\s*/g, " "));
    if (t) out.push(...splitLong(t));
  }
  return out;
};
