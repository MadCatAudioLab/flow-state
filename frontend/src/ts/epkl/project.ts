// Flow State: o "projeto" de layout do editor EPKL. O projeto vira arquivos
// .ini do EPKL (Layout.ini + overrides); o motor do Flow State roda esses
// mesmos arquivos, e o download leva exatamente o que foi testado.

import { tr } from "../flowstate/i18n";
import { type CompiledLayout, EpklFs, compileLayout } from "./compile";
import {
  type IniFile,
  iniRead,
  iniSect,
  keyVal,
  splitLayoutEntries,
} from "./ini";
import { keyToSc, scToQwName } from "./keys";

export const FS_DIR = "_FlowState";

export type EpklProject = {
  version: 1;
  /** nome mostrado no EPKL */
  name: string;
  /** layout do EPKL usado como ponto de partida (caminho em Layouts/) */
  base: string;
  kbdType: string;
  /** QW### -> entradas (o que vem depois do "=") */
  keys: Record<string, string>;
  /** teclas que o usuário mudou */
  edited: string[];
  /** linhas extras por seção, no topo da pilha (Extend, teclas mortas...) */
  sections: Record<string, string[]>;
  /** [pkl] do Layout.ini (imagens, mapSC_extend...) */
  pkl: Record<string, string>;
  /** EPKL_Settings_Override.ini [pkl] */
  settings: Record<string, string>;
  /** incluir QWERTY como 2º layout (Ctrl+Shift+2) */
  qwertySecond: boolean;
};

export type EpklBundle = { version: string; files: Record<string, string> };

let bundlePromise: Promise<EpklBundle> | undefined;

export async function loadBundle(url: string): Promise<EpklBundle> {
  bundlePromise ??= fetch(url).then(async (r) => {
    if (!r.ok) throw new Error(`EPKL: ${r.status}`);
    return (await r.json()) as EpklBundle;
  });
  return bundlePromise;
}

/** Nome de pasta seguro para o Windows. */
export function folderName(name: string): string {
  const s = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9._ -]+/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return s === "" ? "MeuLayout" : s.slice(0, 40);
}

export function projectLayoutPath(p: EpklProject): string {
  return `${FS_DIR}/${folderName(p.name)}`;
}

const SKIP_SECTIONS = new Set([
  "pkl",
  "layout",
  "information",
  "fingers",
  "pkl-ortho",
  "testing",
]);
const PKL_COPY =
  /^(img_|icons_OnOff$|mapSC_extend$|mapVK_|extendFile$|dkListFile$|cmposrFile$|stringFile$|remapsFile$|ext\d$|extHardLayers$|extReturnTo$)/i;

/** Pasta do arquivo, no formato do EPKL (barras invertidas). */
function dirOf(path: string): string {
  return path.replace(/\\/g, "/").replace(/\/[^/]*$/, "");
}

/** Caminho relativo à raiz do EPKL, resolvendo .\ e ..\ do arquivo de origem. */
function rootPath(val: string, fileDir: string): string {
  const v = val.replace(/\\/g, "/");
  let out = v;
  if (v.startsWith("../")) out = `${dirOf(fileDir)}/${v.slice(3)}`;
  else if (v.startsWith("./")) out = `${fileDir}/${v.slice(2)}`;
  else if (v === "." || v === "./") out = fileDir;
  return out.replace(/\//g, "\\");
}

/**
 * Cria um projeto a partir de um layout do EPKL: todas as teclas do layout
 * (já com os remapeamentos de ergonomia aplicados) ficam explícitas.
 */
export function projectFromBase(
  bundle: EpklBundle,
  base: string,
  name?: string,
): EpklProject {
  const fs = new EpklFs(bundle.files);
  const lay = compileLayout(fs, { layoutPath: base });
  const own = lay.layStack.filter((f) => /^Layouts\//i.test(f.path));
  const keys: Record<string, string> = {};
  for (const def of lay.keys.values()) {
    const kv = keyVal(def.raw, false);
    if (!kv) continue;
    // teclas do padrão do EPKL ficam de fora (o EPKL as lê de novo), a não ser
    // que o remapeamento do layout as tenha mudado de lugar: o Layout.ini do
    // Flow State não usa remapeamento, então elas vão já no lugar final
    const moved = keyToSc(lay.klm, kv.key) !== def.sc;
    if (!own.some((f) => f.path === def.file) && !moved) continue;
    keys[scToQwName(lay.klm, def.sc)] = splitLayoutEntries(kv.val).join(" ");
  }
  // linhas sem mapeamento (Unmapped) também contam, para não herdar do padrão
  for (const f of own) {
    for (const row of iniSect(f, "layout")) {
      const kv = keyVal(row, false);
      if (!kv || /^shiftStates$/i.test(kv.key)) continue;
      const qw = scToQwName(lay.klm, keyToSc(lay.klm, kv.key));
      const ents = splitLayoutEntries(kv.val);
      if (!(qw in keys) && /^(unmapped|<>)$/i.test(ents[0] ?? "")) {
        keys[qw] = ents.join(" ");
      }
    }
  }
  const pkl: Record<string, string> = {};
  for (const f of own) {
    const fdir = dirOf(f.path);
    for (const row of iniSect(f, "pkl")) {
      const kv = keyVal(row);
      if (!kv || !PKL_COPY.test(kv.key) || kv.key in pkl) continue;
      const isPath = /(Dir|Image|bgImage|Extend\d|OnOff|File)$/i.test(kv.key);
      pkl[kv.key] = isPath ? rootPath(kv.val, fdir) : kv.val;
    }
  }
  if (!("img_MainDir" in pkl)) {
    pkl["img_MainDir"] = `Layouts\\${base.replace(/\//g, "\\")}`;
  }
  const sections: Record<string, string[]> = {};
  const dkNameRows: string[][] = [];
  for (const f of own) {
    for (const [sect, rows] of f.sections) {
      if (SKIP_SECTIONS.has(sect)) continue;
      if (sect === "deadkeynames") {
        dkNameRows.unshift(rows);
        continue;
      }
      const name = originalSectionName(f, sect);
      (sections[name] ??= []).push(...rows);
    }
  }
  if (dkNameRows.length > 0) sections["deadKeyNames"] = dkNameRows.flat();
  // Camadas Extend "soft" (mnemônicas) seguem o remapeamento do layout. O
  // Layout.ini do Flow State não remapeia (as teclas já vão no lugar final),
  // então essas camadas vão escritas por inteiro, já no lugar final.
  const hasLayRemap = !/^(--)?$/.test(
    iniRead(lay.layStack, "mapSC_layout", "").trim(),
  );
  if (hasLayRemap) {
    const ext = iniRead(lay.layStack, "extendFile", "Files\\_eD_Extend.ini");
    const extFile = fs.get(ext.replace(/@K/g, lay.kbdType));
    const hardStack = extFile ? [...lay.layStack, extFile] : lay.layStack;
    const hard = iniRead(hardStack, "extHardLayers", "1/1/1/1").split("/");
    lay.extSections.forEach((sect, i) => {
      if (sect === "" || hard[i]?.trim() === "1") return;
      const rows: string[] = [];
      for (const [sc, arr] of lay.extend) {
        const e = arr[i + 1];
        if (!e) continue;
        const val = e.tag !== undefined ? `«${e.tag}»${e.entry}` : e.entry;
        rows.push(`${scToQwName(lay.klm, sc).padEnd(5, " ")} = ${val}`);
      }
      // teclas que a seção original usava e que, no lugar final, ficam vazias:
      // "--" para não herdar a seção do arquivo de Extend no lugar errado
      for (const f of hardStack) {
        for (const row of iniSect(f, sect)) {
          const kv = keyVal(row);
          if (!kv) continue;
          const sc = keyToSc(lay.klm, kv.key);
          if (lay.extend.get(sc)?.[i + 1] !== undefined) continue;
          const line = `${scToQwName(lay.klm, sc).padEnd(5, " ")} = --`;
          if (!rows.includes(line)) rows.push(line);
        }
      }
      const name =
        Object.keys(sections).find(
          (k) => k.toLowerCase() === sect.toLowerCase(),
        ) ?? sect;
      sections[name] = rows;
    });
  }
  const shift = iniRead(own, "shiftStates", "0:1", "layout").replace(
    /\s+/g,
    "",
  );
  sections["__shiftStates"] = [shift];
  return {
    version: 1,
    name: name ?? lay.layoutName,
    base,
    kbdType: lay.kbdGeo ? `${lay.kbdType}-${lay.kbdGeo}` : lay.kbdType,
    keys,
    edited: [],
    sections,
    pkl,
    settings: {},
    qwertySecond: true,
  };
}

/** O nome da seção como está no arquivo (o parser guarda em minúsculas). */
function originalSectionName(_f: IniFile, lower: string): string {
  const known: Record<string, string> = {
    deadkeynames: "deadKeyNames",
    remapcycles: "RemapCycles",
    remaps: "Remaps",
  };
  if (known[lower] !== undefined) return known[lower];
  return lower;
}

/** Alinha as colunas como nos arquivos do DreymaR (tabs entre entradas). */
export function formatKeyLine(qw: string, entries: string): string {
  const parts = entries.trim().split(/[ \t]+/);
  const cols = parts.map((p, i) => {
    if (p === ";" && i >= 2) return ";  "; // a entrada ";" precisa de 2+ espaços
    return p.padEnd(i === 0 ? 8 : 4, " ");
  });
  return `${qw.padEnd(5, " ")} = ${cols.join("\t")}`;
}

export function layoutIni(p: EpklProject): string {
  const date = new Date().toISOString().slice(0, 10);
  const lines: string[] = [];
  lines.push(
    ";",
    ";;  ================================================================================================================",
    `;;  ${p.name} – layout feito no editor EPKL do Flow State (${date})`,
    ";;  https://madcataudiolab.github.io/flow-state/epkl",
    `;;  Ponto de partida: Layouts\\${p.base.replace(/\//g, "\\")} do EPKL.`,
    ';;  EPKL (EPiKaL Portable Keyboard Layout) © Øystein "DreymaR" Bech-Aase, baseado no PKL de Máté Farkas. GPL v3.',
    ";;  Big Bag of Keyboard Tricks: https://dreymar.colemak.org · https://github.com/DreymaR/BigBagKbdTrixPKL",
    ";;  ================================================================================================================",
    ";",
    "",
    "[information]",
    `layoutName      = ${p.name}`,
    `layoutCode      = FS-${folderName(p.name)}`,
    "localeID        = 00000409",
    "copyright       = DreymaR (GPL v3); editado no Flow State",
    "company         = DreymaR, Flow State",
    "homepage        = https://madcataudiolab.github.io/flow-state/epkl",
    "version         = 1.0",
    "",
    "[pkl]",
    `KbdType         = ${p.kbdType}`,
  );
  for (const [k, v] of Object.entries(p.pkl)) {
    lines.push(`${k.padEnd(15, " ")} = ${v}`);
  }
  lines.push("", "[layout]");
  const shift = p.sections["__shiftStates"]?.[0] ?? "0:1:2:6:7";
  lines.push(`shiftStates    = ${shift.split(":").join("\t:\t")}`);
  lines.push(";; SC = VKEY    \tCStat\tBase\tShift\tCtrl\tAltGr\tAGrSh");
  for (const [qw, val] of Object.entries(p.keys)) {
    const mark = p.edited.includes(qw) ? "\t; [Flow State] alterada" : "";
    lines.push(formatKeyLine(qw, val) + mark);
  }
  for (const [sect, rows] of Object.entries(p.sections)) {
    if (sect.startsWith("__") || rows.length === 0) continue;
    lines.push("", `[${sect}]`, ...rows);
  }
  lines.push("");
  return lines.map(tr).join("\r\n");
}

export function layoutsOverrideIni(p: EpklProject): string {
  const path = projectLayoutPath(p).replace(/\//g, "\\");
  const kbd = p.kbdType.split("-")[0] === "ANS" ? "ANS" : "ISO";
  const list = [`${path}:${p.name}`];
  if (p.qwertySecond) list.push(`QWERTY\\QWE-VK_${kbd}:QWERTY`);
  return [
    ";",
    ";;  EPKL_Layouts_Override.ini – gerado pelo editor EPKL do Flow State.",
    ";;  Deixa o seu layout ativo. Apague este arquivo para voltar ao padrão do EPKL.",
    ";;  Ctrl+Shift+2 troca entre os layouts da lista. Ctrl+Shift+6 abre as configurações do EPKL.",
    ";",
    "",
    "[pkl]",
    `layout = ${list.join(", ")}`,
    `KbdType = ${p.kbdType}`,
    "",
  ]
    .map(tr)
    .join("\r\n");
}

export function settingsOverrideIni(p: EpklProject): string | undefined {
  const entries = Object.entries(p.settings);
  if (entries.length === 0) return undefined;
  return [
    ";",
    ";;  EPKL_Settings_Override.ini – gerado pelo editor EPKL do Flow State.",
    ";;  O resto das configurações vem do EPKL_Settings_Default.ini.",
    ";",
    "",
    "[pkl]",
    ...entries.map(([k, v]) => `${k.padEnd(15, " ")} = ${v}`),
    "",
  ]
    .map(tr)
    .join("\r\n");
}

/** Arquivos do usuário, por caminho relativo à pasta do EPKL. */
export function projectFiles(p: EpklProject): Record<string, string> {
  const files: Record<string, string> = {
    [`Layouts/${projectLayoutPath(p)}/Layout.ini`]: layoutIni(p),
    "EPKL_Layouts_Override.ini": layoutsOverrideIni(p),
  };
  const set = settingsOverrideIni(p);
  if (set !== undefined) files["EPKL_Settings_Override.ini"] = set;
  return files;
}

export function compileProject(
  bundle: EpklBundle,
  p: EpklProject,
): CompiledLayout {
  const fs = new EpklFs(bundle.files, projectFiles(p));
  return compileLayout(fs, { layoutPath: projectLayoutPath(p) });
}

// ------------------------------------------------------------ persistência

const LS_KEY = "fs-epkl-project";
const LS_ACTIVE = "fs-epkl-active";

export function saveProject(p: EpklProject): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(p));
  } catch {
    // sem espaço: segue só na memória
  }
}

export function loadProject(): EpklProject | undefined {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw === null) return undefined;
    const p = JSON.parse(raw) as EpklProject;
    return p.version === 1 ? p : undefined;
  } catch {
    return undefined;
  }
}

/** Apaga o layout guardado neste navegador (o botão de resetar). */
export function clearProject(): void {
  try {
    localStorage.removeItem(LS_KEY);
    localStorage.removeItem(LS_ACTIVE);
  } catch {
    // ignora
  }
}

export function isEpklActive(): boolean {
  return localStorage.getItem(LS_ACTIVE) === "1";
}

export function setEpklActive(on: boolean): void {
  localStorage.setItem(LS_ACTIVE, on ? "1" : "0");
}
