// Flow State: as mudanças que o editor faz num projeto EPKL. Tudo continua
// sendo a sintaxe do EPKL (entradas da linha [layout]), para exportar sem
// tradução.

import type { CompiledLayout } from "./compile";
import { isPrefix } from "./compile";
import { keyVal } from "./ini";
import { scToQwName } from "./keys";
import type { EpklProject } from "./project";

/** Índices das colunas de estado na linha: estado -> coluna. */
export function stateColumn(lay: CompiledLayout, state: number): number {
  const i = lay.shiftStates.indexOf(state);
  return i < 0 ? -1 : i + 2;
}

export function entriesOf(p: EpklProject, qw: string): string[] | undefined {
  const v = p.keys[qw];
  if (v === undefined) return undefined;
  return v.trim().split(/[ \t]+/);
}

function setEntries(p: EpklProject, qw: string, ents: string[]): void {
  p.keys[qw] = ents.join(" ");
  if (!p.edited.includes(qw)) p.edited.push(qw);
}

const US_VK: Record<string, string> = {
  "`": "vc_GR",
  "~": "vc_GR",
  "-": "vc_MN",
  _: "vc_MN",
  "=": "vc_PL",
  "+": "vc_PL",
  "[": "vc_LB",
  "{": "vc_LB",
  "]": "vc_RB",
  "}": "vc_RB",
  "\\": "vc_BS",
  "|": "vc_BS",
  ";": "vc_SC",
  ":": "vc_SC",
  "'": "vc_QU",
  '"': "vc_QU",
  ",": "vc_CM",
  "<": "vc_CM",
  ".": "vc_PD",
  ">": "vc_PD",
  "/": "vc_SL",
  "?": "vc_SL",
};

/** Texto -> entrada do EPKL. */
export function encodeText(t: string): string {
  if (t === "") return "--";
  if (t === " ") return "Spc";
  const cs = Array.from(t);
  if (cs.length === 1) {
    const c = cs[0] ?? "";
    return isPrefix(c) || c === ";" ? `→${c}` : c;
  }
  if (t === "--" || t === "##") return `→${t}`;
  if (/\s/.test(t)) {
    // espaços não cabem numa entrada: vai como AHK com {Space}
    return `α${cs.map((c) => (c === " " ? "{Space}" : /[+^!#{}]/.test(c) ? `{${c}}` : c)).join("")}`;
  }
  return `→${t}`;
}

/** Entrada do EPKL -> texto (ou undefined se não for texto simples). */
export function decodeText(e: string): string | undefined {
  if (e === "--" || e === "") return "";
  if (e === "Spc") return " ";
  if (Array.from(e).length === 1) return e;
  if (e.startsWith("→") || e.startsWith("%")) return e.slice(1);
  return undefined;
}

export type EntryKind =
  | "text"
  | "dk"
  | "ahk"
  | "unicode"
  | "pwr"
  | "compose"
  | "repeat"
  | "none"
  | "sys"
  | "raw";

export function entryKind(e: string): EntryKind {
  if (e === "--" || e === "") return "none";
  if (e === "##") return "sys";
  if (decodeText(e) !== undefined) return "text";
  const c = e.replace(/^«[^»]*»/, "").slice(0, 1);
  if (c === "@" || c === "Ð") return "dk";
  if (c === "α" || c === "*" || c === "β" || c === "=") return "ahk";
  if (c === "†" || c === "~") return "unicode";
  if (c === "&" || c === "¶") return "pwr";
  if (c === "©") return "compose";
  if (c === "®") return "repeat";
  return "raw";
}

/** Valor editável (sem prefixo) e o prefixo usado ao montar de volta. */
export function entryValue(e: string): string {
  const kind = entryKind(e);
  if (kind === "text") return decodeText(e) ?? "";
  if (kind === "none" || kind === "sys") return "";
  if (kind === "raw") return e;
  return e.replace(/^«[^»]*»/, "").slice(1);
}

export function buildEntry(kind: EntryKind, value: string): string {
  switch (kind) {
    case "text":
      return encodeText(value);
    case "dk":
      return value === "" ? "--" : `@${value}`;
    case "ahk":
      return value === "" ? "--" : `α${value}`;
    case "unicode":
      return value === "" ? "--" : `†${value.replace(/^u\+/i, "")}`;
    case "pwr":
      return value === "" ? "--" : `&${value}`;
    case "compose":
      return `©${value === "" ? "Def" : value}`;
    case "repeat":
      return value === "" ? "®®" : `®${value}`;
    case "none":
      return "--";
    case "sys":
      return "##";
    case "raw":
      return value === "" ? "--" : value.replace(/\s+/g, "");
    default:
      return "--";
  }
}

/** Uma tecla que ainda não tem linha: começa mapeada como ela mesma. */
function defaultEntries(lay: CompiledLayout, qw: string): string[] {
  const n = Math.max(2, lay.shiftStates.length);
  return [`vc${qw.slice(2)}`, "0", ...Array.from({ length: n }, () => "--")];
}

function isStateMapped(ents: string[]): boolean {
  return ents.length >= 2 && /^\d+$/.test(ents[1] ?? "");
}

function letterPair(a: string, b: string): boolean {
  const x = decodeText(a);
  const y = decodeText(b);
  return (
    x !== undefined &&
    y !== undefined &&
    Array.from(x).length === 1 &&
    x !== x.toUpperCase() &&
    x.toUpperCase() === y
  );
}

/** Caps Lock afeta letras: 1 = normal/Shift, 4 = AltGr, 5 = os dois. */
export function autoCaps(lay: CompiledLayout, ents: string[]): number {
  const c = (st: number): string => ents[stateColumn(lay, st)] ?? "--";
  let v = 0;
  if (letterPair(c(0), c(1))) v += 1;
  if (letterPair(c(6), c(7))) v += 4;
  return v;
}

function autoVk(ents: string[]): string | undefined {
  const base = decodeText(ents[2] ?? "") ?? "";
  if (/^[a-z]$/i.test(base)) return base.toUpperCase();
  if (/^[0-9]$/.test(base)) return base;
  return US_VK[base];
}

/** Muda uma camada (shift state) de uma tecla. */
export function setStateEntry(
  p: EpklProject,
  lay: CompiledLayout,
  qw: string,
  state: number,
  entry: string,
): void {
  let ents = entriesOf(p, qw);
  if (!ents || !isStateMapped(ents)) ents = defaultEntries(lay, qw);
  const col = stateColumn(lay, state);
  if (col < 0) return;
  while (ents.length <= col) ents.push("--");
  ents[col] = entry;
  if (state === 0) {
    const vk = autoVk(ents);
    if (vk !== undefined) ents[0] = vk;
  }
  ents[1] = String(autoCaps(lay, ents));
  setEntries(p, qw, ents);
}

export type KeyKindChoice =
  | { kind: "states" }
  | { kind: "system" }
  | { kind: "vk"; vk: string }
  | { kind: "mod"; mod: string }
  | { kind: "tom"; vk: string; mod: string }
  | { kind: "unmapped" }
  | { kind: "disabled" };

export function setKeyKind(
  p: EpklProject,
  lay: CompiledLayout,
  qw: string,
  choice: KeyKindChoice,
): void {
  const cur = entriesOf(p, qw);
  switch (choice.kind) {
    case "states": {
      const ents = cur && isStateMapped(cur) ? cur : defaultEntries(lay, qw);
      setEntries(p, qw, ents);
      break;
    }
    case "system":
      setEntries(p, qw, ["System"]);
      break;
    case "vk":
      setEntries(p, qw, [choice.vk, "VKey"]);
      break;
    case "mod":
      setEntries(p, qw, [choice.mod, "Modifier"]);
      break;
    case "tom": {
      // toque = VK, segurar = modificador; MoDK do DreymaR guarda os estados
      const states =
        cur && isStateMapped(cur) && cur[0]?.includes("/")
          ? cur.slice(1)
          : ["VKey"];
      setEntries(p, qw, [`${choice.vk}/${choice.mod}`, ...states]);
      break;
    }
    case "unmapped":
      setEntries(p, qw, ["Unmapped"]);
      break;
    case "disabled":
      setEntries(p, qw, ["--", "VKey"]);
      break;
  }
}

/** Troca duas teclas: a linha inteira ou só uma camada. */
export function swapKeys(
  p: EpklProject,
  lay: CompiledLayout,
  a: string,
  b: string,
  state?: number,
): void {
  if (a === b) return;
  if (state === undefined) {
    const va = p.keys[a];
    const vb = p.keys[b];
    const keys = without(without(p.keys, a), b);
    if (vb !== undefined) keys[a] = vb;
    if (va !== undefined) keys[b] = va;
    p.keys = keys;
    for (const k of [a, b]) if (!p.edited.includes(k)) p.edited.push(k);
    return;
  }
  const col = stateColumn(lay, state);
  if (col < 0) return;
  const ea = entriesOf(p, a);
  const eb = entriesOf(p, b);
  const A = ea && isStateMapped(ea) ? Array.from(ea) : defaultEntries(lay, a);
  const B = eb && isStateMapped(eb) ? Array.from(eb) : defaultEntries(lay, b);
  while (A.length <= col) A.push("--");
  while (B.length <= col) B.push("--");
  const t = A[col] ?? "--";
  A[col] = B[col] ?? "--";
  B[col] = t;
  for (const [qw, ents] of [
    [a, A],
    [b, B],
  ] as const) {
    if (state === 0) {
      const vk = autoVk(ents);
      if (vk !== undefined) ents[0] = vk;
    }
    ents[1] = String(autoCaps(lay, ents));
    setEntries(p, qw, ents);
  }
}

/** Troca o que duas teclas fazem na camada Extend `lvl` (1..4). */
export function swapExtend(
  p: EpklProject,
  lay: CompiledLayout,
  a: string,
  b: string,
  lvl: number,
): void {
  if (a === b) return;
  const va = lay.extend.get(a)?.[lvl]?.entry ?? "";
  const vb = lay.extend.get(b)?.[lvl]?.entry ?? "";
  setExtend(p, lay, a, lvl, vb);
  setExtend(p, lay, b, lvl, va);
}

/** Muda a camada Extend `lvl` (1..4) da tecla física `sc`. "" desativa. */
export function setExtend(
  p: EpklProject,
  lay: CompiledLayout,
  sc: string,
  lvl: number,
  value: string,
): void {
  const qw = lay.extKeyName(sc, lvl);
  const mark = `ext:${scToQwName(lay.klm, sc)}`;
  const sect = lay.extSections[lvl - 1];
  if (sect === undefined || sect === "") return;
  const key =
    Object.keys(p.sections).find(
      (s) => s.toLowerCase() === sect.toLowerCase(),
    ) ?? sect;
  const rows = (p.sections[key] ?? []).filter((r) => {
    const kv = keyVal(r);
    return kv === undefined || kv.key.toUpperCase() !== qw.toUpperCase();
  });
  // "--" desativa a tecla nessa camada (sem cair no Extend padrão)
  rows.unshift(`${qw.padEnd(5, " ")} = ${value === "" ? "--" : value}`);
  p.sections[key] = rows;
  if (!p.edited.includes(mark)) p.edited.push(mark);
}

function without(
  rec: Record<string, string>,
  key: string,
): Record<string, string> {
  return Object.fromEntries(Object.entries(rec).filter(([k]) => k !== key));
}

export function setSetting(
  p: EpklProject,
  key: string,
  value: string | undefined,
): void {
  p.settings =
    value === undefined || value === ""
      ? without(p.settings, key)
      : { ...p.settings, [key]: value };
}

/** Grava a linha inteira de uma tecla ("" apaga e volta ao padrão do EPKL). */
export function setRawKey(p: EpklProject, qw: string, value: string): void {
  p.keys = value === "" ? without(p.keys, qw) : { ...p.keys, [qw]: value };
  if (!p.edited.includes(qw)) p.edited.push(qw);
}
