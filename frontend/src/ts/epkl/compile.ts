// Flow State: monta um layout do EPKL a partir dos arquivos .ini, seguindo a
// mesma ordem e as mesmas regras do EPKL (initPklIni/initLayIni de
// pkl_init.ahk, ReadRemaps/ReadCycles). EPKL © DreymaR, GPLv3.

import {
  type IniFile,
  iniCSVs,
  iniRead,
  iniSect,
  keyVal,
  parseIni,
  splitLayoutEntries,
} from "./ini";
import {
  type Klm,
  entryToVk,
  keyToSc,
  readKlm,
  readSetting,
  vkFromName,
  scToQwName,
} from "./keys";

/** Os arquivos do EPKL por caminho relativo à pasta do EPKL. */
export class EpklFs {
  private texts = new Map<string, { path: string; text: string }>();
  private cache = new Map<string, IniFile | null>();

  constructor(...layers: Record<string, string>[]) {
    // camadas posteriores substituem as anteriores (arquivos do usuário)
    for (const layer of layers) {
      for (const [path, text] of Object.entries(layer)) {
        this.texts.set(EpklFs.norm(path), { path, text });
      }
    }
  }

  static norm(path: string): string {
    let p = path.replace(/\\/g, "/").replace(/\/+/g, "/");
    p = p.replace(/^\.\//, "");
    const out: string[] = [];
    for (const part of p.split("/")) {
      if (part === "" || part === ".") continue;
      if (part === "..") out.pop();
      else out.push(part);
    }
    return out.join("/").toLowerCase();
  }

  has(path: string): boolean {
    return this.texts.has(EpklFs.norm(path));
  }

  text(path: string): string | undefined {
    return this.texts.get(EpklFs.norm(path))?.text;
  }

  get(path: string): IniFile | undefined {
    const key = EpklFs.norm(path);
    const hit = this.cache.get(key);
    if (hit !== undefined) return hit ?? undefined;
    const t = this.texts.get(key);
    const parsed = t ? parseIni(t.path, t.text) : null;
    this.cache.set(key, parsed);
    return parsed ?? undefined;
  }

  /** Pastas de layout (que têm Layout.ini) dentro de Layouts/. */
  layoutDirs(): string[] {
    const dirs: string[] = [];
    for (const { path } of this.texts.values()) {
      const m = /^Layouts\/(.+)\/Layout\.ini$/i.exec(path.replace(/\\/g, "/"));
      if (m?.[1] !== undefined) dirs.push(m[1]);
    }
    return dirs.sort((a, b) => a.localeCompare(b));
  }
}

/** Uma camada (shift state) de uma tecla. pri: código do caractere, -2 = VK, ou o prefixo. */
export type StateEntry = { pri: number | string; ent: string; tag?: string };

export type KeyDef = {
  sc: string;
  /** VK##, SC### ou nome do modificador */
  ent1: string;
  /** 0-5 = Caps state; -1 modificador; -2 VK; -3 SC; -9 desativada */
  ent2: number;
  tom?: string;
  states: Map<number, StateEntry>;
  /** linha original e arquivo de onde veio (para o editor) */
  raw: string;
  file: string;
};

export type ExtEntry = { entry: string; tag?: string };

export type EpklSettings = {
  stickyMods: string[];
  stickyTime: number;
  tapModTime: number;
  extendMod1: string;
  extendMod2: string;
  coDeKeys: string[];
};

export type CompiledLayout = {
  fs: EpklFs;
  klm: Klm;
  layoutPath: string;
  layoutName: string;
  layStack: IniFile[];
  setStack: IniFile[];
  kbdType: string;
  kbdGeo: string;
  shiftStates: number[];
  hasAltGr: boolean;
  keys: Map<string, KeyDef>;
  extendKey: string;
  /** SC -> [camada 1..4] */
  extend: Map<string, (ExtEntry | undefined)[]>;
  extReturnTo: number[];
  /** nomes das seções de cada camada Extend (ext1..ext4) */
  extSections: string[];
  /** nome da tecla (QW_…) a escrever na seção Extend `lvl` para mexer na tecla física `sc` */
  extKeyName: (sc: string, lvl: number) => string;
  dkNames: Map<string, string>;
  dkStack: IniFile[];
  cmpStack: IniFile[];
  cmpFile: IniFile | undefined;
  strFile: IniFile | undefined;
  composeKeys: Set<string>;
  settings: EpklSettings;
  warnings: string[];
};

const MOD_NAMES = [
  "LShift",
  "RShift",
  "CapsLock",
  "Extend",
  "SGCaps",
  "LCtrl",
  "RCtrl",
  "LAlt",
  "RAlt",
  "LWin",
  "RWin",
  "SwiSh",
  "FliCK",
];
const MOD_ALIAS: Record<string, string> = {
  Shift: "SHF|SH|SHIFT",
  Ctrl: "CTL|CT|CONTROL",
  Alt: "ALT|AL|MENU",
  Win: "WIN|WI|WIN",
};

export function checkModName(key: string, hasAltGr: boolean): string {
  let k = key;
  for (const [name, aliases] of Object.entries(MOD_ALIAS)) {
    const m = new RegExp(`^(?:vc)?([LR]?)(?:${aliases})$`, "i").exec(k);
    if (m) k = (m[1] ?? "").toUpperCase() + name;
  }
  for (const name of MOD_NAMES) {
    if (name.toLowerCase().startsWith(k.toLowerCase())) {
      k = name;
      break;
    }
  }
  return hasAltGr && k === "RAlt" ? "AltGr" : k;
}

/** Tira a etiqueta «x» do começo de uma entrada (hig_deTag). */
export function deTag(ent: string): { ent: string; tag?: string } {
  if (!ent.startsWith("«")) return { ent };
  const pos = ent.indexOf("»", 1);
  if (pos < 0) return { ent };
  return { ent: ent.slice(pos + 1).trim(), tag: ent.slice(1, pos) };
}

const PREFIXES = "%→$§*α=β~†@Ð&¶®©";
export function isPrefix(ch: string): boolean {
  return ch !== "" && PREFIXES.includes(ch);
}

/** dotPath do EPKL: .\ e ..\ relativos à pasta; o resto relativo a mainDir. */
function dotPath(path: string, sameDir: string, mainDir?: string): string {
  const p = path.replace(/\\/g, "/");
  if (p.startsWith("../")) {
    const over = sameDir.replace(/\/[^/]*$/, "");
    return `${over}/${p.slice(3)}`;
  }
  if (p.startsWith("./")) return `${sameDir}/${p.slice(2)}`;
  return mainDir !== undefined ? `${mainDir}/${p}` : p;
}

function dirOf(path: string): string {
  return path.replace(/\\/g, "/").replace(/\/[^/]*$/, "");
}

function readRemaps(mapList: string, stack: IniFile[], depth = 0): string {
  if (depth > 8) return "";
  const out: string[] = [];
  const val = iniRead(stack, mapList, mapList, "Remaps");
  for (const alist of val.split(",").map((s) => s.trim())) {
    const parts: string[] = [];
    for (const list of alist.split("+").map((s) => s.trim())) {
      if (list.startsWith("^")) {
        parts.push(list.slice(1));
      } else if (alist !== mapList) {
        parts.push(readRemaps(list, stack, depth + 1));
      } else {
        parts.push("");
      }
    }
    out.push(parts.join(" + "));
  }
  return out.join(", ");
}

function readCycles(
  mapList: string,
  stack: IniFile[],
  klm: Klm,
  warnings: string[],
): Map<string, string> {
  const pdic = new Map<string, string>();
  for (const row of klm.rows.get("SC") ?? []) {
    for (const sc of row) {
      if (sc !== "") pdic.set(sc.toUpperCase(), sc.toUpperCase());
    }
  }
  const rdic = new Map(pdic);
  const tdic = new Map<string, string>();
  for (const clist of mapList.split(",").map((s) => s.trim())) {
    if (clist === "") continue;
    let fullCycle = "";
    let thisType = "";
    for (const plist of clist.split("+").map((s) => s.trim())) {
      if (plist === "") continue;
      const cyc = iniRead(stack, plist, "", "RemapCycles");
      if (!cyc) warnings.push(`Remap '${plist}' não encontrado`);
      thisType = cyc.slice(0, 2);
      const inner = cyc.replace(/^.*?\|(.*)\|$/, "$1");
      fullCycle = fullCycle ? `${fullCycle} | ${inner}` : inner;
    }
    const mapDic = new Map<string, string>();
    const kr = klm.rows.get(thisType);
    const sr = klm.rows.get("SC");
    if (kr && sr) {
      for (let r = 0; r < 5; r++) {
        (kr[r] ?? []).forEach((k, i) => {
          const s = sr[r]?.[i];
          if (k !== "" && s !== undefined) mapDic.set(k, s.toUpperCase());
        });
      }
    }
    for (const minCycl of fullCycle.split("/")) {
      const steps = minCycl
        .split("|")
        .map((s) => s.trim())
        .filter((s) => s !== "")
        .map((s) => mapDic.get(s) ?? s);
      steps.forEach((step, i) => {
        const self = rdic.get(step) ?? step;
        const that = steps[(i + 1) % steps.length] ?? step;
        pdic.set(self, that);
        tdic.set(that, self);
      });
      for (const [k, v] of tdic) rdic.set(k, v);
    }
  }
  return pdic;
}

const NO_STR = /^(--|disabled)$/i;
const VK_STR = /^(vk|vkey|virtualkey)$/i;
const SC_STR = /^(sc|skey|scancode|system)$/i;
const UN_STR = /^(<>|unmapped)$/i;

export function parseStateEntry(ksE: string): StateEntry | undefined {
  if (ksE.length === 0) return undefined;
  if (Array.from(ksE).length === 1) {
    return { pri: ksE.codePointAt(0) ?? 0, ent: "" };
  }
  if (ksE === "--" || ksE === "-1") return { pri: "", ent: "" };
  if (ksE === "##") return { pri: -2, ent: "" };
  if (/^(spc|=.space.)/i.test(ksE)) return { pri: 32, ent: "" };
  const { ent, tag } = deTag(ksE);
  const p = ent.slice(0, 1);
  if (isPrefix(p) && ent.length > 1) return { pri: p, ent: ent.slice(1), tag };
  if (Array.from(ent).length === 1) {
    return { pri: ent.codePointAt(0) ?? 0, ent: "", tag };
  }
  return { pri: "%", ent, tag };
}

export type CompileOptions = {
  /** caminho do layout dentro de Layouts/, ex. "Colemak/Cmk-eD/Cmk-eD_ISO" */
  layoutPath?: string;
};

/** Lê a linha `layout = ...` do EPKL_Layouts e resolve os atalhos @. */
export function resolveLayoutLine(
  fs: EpklFs,
): { code: string; name: string }[] {
  const pklLays = [
    fs.get("EPKL_Layouts_Override.ini"),
    fs.get("EPKL_Layouts_Default.ini"),
  ].filter((f): f is IniFile => f !== undefined);
  const rd = (k: string, def = "--"): string => {
    const v = iniRead(pklLays, k, def);
    return v === "--" ? "" : v;
  };
  let layMain = rd("LayMain", "Colemak");
  let lay3 = "";
  if (layMain.includes("/")) {
    [layMain = "", lay3 = ""] = layMain.split("/");
  } else {
    const short = new Map<string, string>([["Colemak", "Cmk"]]);
    lay3 = short.get(layMain) ?? layMain.slice(0, 3);
  }
  const layPath = rd("LayPath", "@L\\@3-@T@V");
  const layType = rd("LayType", "eD");
  const vari = iniRead(pklLays, "LayVari", "--");
  const layVari = vari === "--" ? "" : `-${vari}`;
  let kbd = iniRead(pklLays, "KbdType", "ISO");
  kbd = kbd.split("-")[0] ?? kbd;
  if (kbd === "ANSI") kbd = "ANS";
  const curl = rd("CurlMod");
  const hard = rd("HardMod");
  const othr = rd("OthrMod");
  let s = iniRead(pklLays, "layout", "");
  s = s
    .replace(/@Ʃ/g, "@P-@T@V")
    .replace(/@Ç/g, "@K@C@H@O")
    .replace(/@E/g, "@C@H@O");
  s = s
    .replace(/@P/g, `${layPath}\\@3`)
    .replace(/@L/g, layMain)
    .replace(/@3/g, lay3);
  s = s.replace(/@T/g, layType).replace(/@V/g, layVari);
  const j = curl || hard || othr ? "_" : "";
  s = s.replace(/@K@/g, `@K${j}@`).replace(/@K/g, kbd);
  s = s.replace(/@C/g, curl).replace(/@H/g, hard).replace(/@O/g, othr);
  return s
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x !== "")
    .map((x) => {
      const [c = "", ...rest] = x.split(":");
      const code = c.replace(/_$/, "").replace(/_\\/g, "\\").trim();
      return { code, name: rest.length > 0 ? rest.join(":").trim() : code };
    });
}

export function compileLayout(
  fs: EpklFs,
  opts: CompileOptions = {},
): CompiledLayout {
  const warnings: string[] = [];
  const setStack = [
    fs.get("EPKL_Settings_Override.ini"),
    fs.get("EPKL_Settings_Default.ini"),
  ].filter((f): f is IniFile => f !== undefined);
  const pklLaysFiles = [
    "EPKL_Layouts_Override.ini",
    "EPKL_Layouts_Default.ini",
  ];

  const lays = resolveLayoutLine(fs);
  const layoutPath = (opts.layoutPath ?? lays[0]?.code ?? "").replace(
    /\\/g,
    "/",
  );
  const layoutName =
    lays.find((l) => l.code.replace(/\\/g, "/") === layoutPath)?.name ??
    layoutPath;

  const mainDir = `Layouts/${layoutPath}`;
  const mainLay = `${mainDir}/Layout.ini`;
  const mainOvr = `${mainDir}/Layout_Override.ini`;
  if (!fs.has(mainLay)) warnings.push(`Layout não encontrado: ${layoutPath}`);

  const order: string[] = [mainOvr, mainLay];
  // _seekBaseLayout: até 4 níveis
  let seekFrom = [fs.get(mainOvr), fs.get(mainLay)].filter(
    (f): f is IniFile => f !== undefined,
  );
  let seekDir = mainDir;
  for (let i = 0; i < 4; i++) {
    const base = iniRead(seekFrom, "baseLayout");
    if (!base) break;
    const path = `${dotPath(base, seekDir, "Layouts")}.ini`;
    if (
      !fs.has(path) ||
      order.some((o) => EpklFs.norm(o) === EpklFs.norm(path))
    ) {
      if (!fs.has(path)) warnings.push(`BaseLayout não encontrado: ${base}`);
      break;
    }
    order.push(path);
    const f = fs.get(path);
    seekFrom = f ? [f] : [];
    seekDir = dirOf(path);
  }
  order.push(...pklLaysFiles);
  const layStack: IniFile[] = [];
  const seen = new Set<string>();
  for (const p of order) {
    const n = EpklFs.norm(p);
    const f = fs.get(p);
    if (f && !seen.has(n)) {
      seen.add(n);
      layStack.push(f);
    }
  }

  let kbd = iniRead(layStack, "KbdType", "ISO");
  let geo = "";
  const dash = kbd.indexOf("-");
  if (dash > 0) {
    geo = kbd.slice(dash + 1);
    kbd = kbd.slice(0, dash);
  }
  if (kbd === "ANSI") kbd = "ANS";
  const atK = (s: string): string =>
    s.replace(/@K/g, geo ? `${kbd}-${geo}` : kbd);

  const fileFor = (key: string, def: string): IniFile | undefined => {
    const p = iniRead(layStack, key, def);
    return fs.get(atK(p));
  };
  const mapFile = fileFor("remapsFile", "Files\\_eD_Remap.ini");
  const extFile = fileFor("extendFile", "Files\\_eD_Extend.ini");
  const dksFile = fileFor("dkListFile", "Files\\_eD_DeadKeys.ini");
  const cmpFile = fileFor("cmposrFile", "Files\\_eD_Compose.ini");
  const strFile =
    fileFor("stringFile", "Files\\_eD_PwrStrings.ini") ?? fs.get(mainLay);
  const withFile = (f: IniFile | undefined, first = false): IniFile[] =>
    f ? (first ? [f, ...layStack] : [...layStack, f]) : Array.from(layStack);
  const mapStack = withFile(mapFile);
  const extStack = withFile(extFile);
  const dkStack = withFile(dksFile);
  const cmpStack = withFile(cmpFile, true);

  const klm = readKlm(mapFile);
  const remap = (sect: string): Map<string, string> => {
    const list = atK(iniRead(layStack, sect));
    if (!list || list === "--") return new Map();
    return readCycles(readRemaps(list, mapStack), mapStack, klm, warnings);
  };
  const scMapLay = remap("mapSC_layout");
  const scMapExt = remap("mapSC_extend");

  let shStats = iniRead(layStack, "shiftStates", "0:1", "global");
  shStats = iniRead(layStack, "shiftStates", shStats, "layout");
  const hasAltGr = shStats.includes("6");
  const shiftStates = shStats
    .replace(/[ \t]+/g, "")
    .split(":")
    .filter((s) => s !== "")
    .map((s) => parseInt(s, 16));

  const keys = new Map<string, KeyDef>();
  const setKeys = new Set<string>();
  let extendKey = "";
  const composeKeys = new Set<string>();

  for (const file of layStack) {
    const rows = [...iniSect(file, "layout")];
    const extKeyLine = iniRead([file], "extend_key", "");
    if (extKeyLine) rows.push(`${extKeyLine} = Extend Modifier`);
    let fileExtKey = "";
    for (const row of rows) {
      const kv = keyVal(row, false);
      if (!kv) continue;
      if (/^shiftStates$/i.test(kv.key)) continue;
      let sc = keyToSc(klm, kv.key);
      sc = scMapLay.get(sc) ?? sc;
      if (setKeys.has(sc)) continue;
      setKeys.add(sc);
      const entry = splitLayoutEntries(kv.val);
      let entr1 = entry[0] ?? "";
      let entr2 = entry[1] ?? "";
      let tom: string | undefined;
      if (entr1.includes("/")) {
        const [a = "", b = ""] = entr1.split("/");
        entr1 = a;
        tom = checkModName(b, hasAltGr);
        if (tom.toLowerCase() === "extend") fileExtKey = sc;
      }
      const ownVk = entryToVk(klm, `QW${klm.scToQw.get(sc) ?? ""}`) || "";
      let ent1: string;
      let ent2: number;
      if (NO_STR.test(entr1)) {
        keys.set(sc, {
          sc,
          ent1: "",
          ent2: -9,
          states: new Map(),
          raw: row,
          file: file.path,
        });
        continue;
      } else if (VK_STR.test(entr1)) {
        ent1 = ownVk;
        ent2 = -2;
      } else if (SC_STR.test(entr1)) {
        ent1 = sc;
        ent2 = -3;
      } else if (
        entry.length < 2 ||
        entr2.startsWith(";") ||
        UN_STR.test(entr1)
      ) {
        continue; // sem mapeamento: a tecla fica com o sistema
      } else if ("modifier".startsWith(entr2.toLowerCase())) {
        ent1 = checkModName(entr1, hasAltGr);
        if (ent1 === "Extend") fileExtKey = sc;
        ent2 = -1;
      } else if (SC_STR.test(entr2)) {
        ent1 = /^qw/i.test(entr1) ? keyToSc(klm, entr1) : entr1.toUpperCase();
        ent2 = -3;
      } else {
        ent1 = entryToVk(klm, entr1) || vkFromName(entr1) || entr1;
        ent2 = VK_STR.test(entr2) ? -2 : Number.parseInt(entr2, 10);
        if (Number.isNaN(ent2)) ent2 = 0;
      }
      const def: KeyDef = {
        sc,
        ent1,
        ent2,
        tom,
        states: new Map(),
        raw: row,
        file: file.path,
      };
      if (ent2 >= 0) {
        for (let i = 0; i < entry.length - 2; i++) {
          const st = shiftStates[i];
          const e = entry[i + 2];
          if (st === undefined || e === undefined) continue;
          const se = parseStateEntry(e);
          if (!se) continue;
          if (se.pri === -2) se.ent = ent1;
          if (se.pri === "©") composeKeys.add(se.ent);
          def.states.set(st, se);
        }
      }
      keys.set(sc, def);
    }
    if (fileExtKey && !extendKey) extendKey = fileExtKey;
  }

  const extend = new Map<string, (ExtEntry | undefined)[]>();
  let extReturnTo = [1, 2, 3, 4];
  const extSections = [1, 2, 3, 4].map((n) => iniRead(extStack, `ext${n}`));
  const hard = iniRead(extStack, "extHardLayers", "1/1/1/1")
    .split("/")
    .map((s) => s.trim() === "1");
  // a seção Extend usa nomes QW que passam por mapSC_extend (camada "hard")
  // ou mapSC_layout; para editar a tecla física `sc`, acha a origem do remap
  const extKeyName = (sc: string, lvl: number): string => {
    const map = hard[lvl - 1] ? scMapExt : scMapLay;
    let src = sc;
    for (const [from, to] of map) {
      if (to === sc) {
        src = from;
        break;
      }
    }
    return scToQwName(klm, src);
  };
  if (extendKey) {
    const extTaken = new Set<string>();
    for (const file of extStack) {
      for (let n = 1; n <= 4; n++) {
        const sect = iniRead(extStack, `ext${n}`);
        if (!sect) continue;
        for (const row of iniSect(file, sect)) {
          const kv = keyVal(row);
          if (!kv) continue;
          let sc = keyToSc(klm, kv.key);
          sc = (hard[n - 1] ? scMapExt.get(sc) : scMapLay.get(sc)) ?? sc;
          const arr = extend.get(sc) ?? [];
          if (arr[n] !== undefined || extTaken.has(`${sc}:${n}`)) continue;
          extTaken.add(`${sc}:${n}`);
          // "--": nada nesta camada (não cai no arquivo de Extend)
          if (kv.val === "--") continue;
          if (kv.val.startsWith("©")) composeKeys.add(kv.val.slice(1));
          const d = deTag(kv.val);
          arr[n] = { entry: d.ent, tag: d.tag };
          extend.set(sc, arr);
        }
      }
    }
    extReturnTo = iniRead(extStack, "extReturnTo", "1/2/3/4")
      .split("/")
      .map((s) => Number.parseInt(s.trim(), 10) || 1);
  }

  const dkNames = new Map<string, string>();
  for (let i = 1; i <= 32; i++) {
    dkNames.set(`@${String(i).padStart(2, "0")}`, `deadkey${i}`);
    dkNames.set(`@${i}`, `deadkey${i}`);
  }
  for (const f of dkStack) {
    for (const row of iniSect(f, "deadKeyNames")) {
      const kv = keyVal(row);
      if (kv !== undefined && kv.val !== "") {
        dkNames.set(kv.key.toLowerCase(), kv.val);
      }
    }
  }

  const num = (k: string, d: number): number => {
    const v = Number.parseInt(readSetting(setStack, k, String(d)), 10);
    return Number.isNaN(v) ? d : v;
  };
  const extMods = iniCSVs(setStack, "extendMods");
  const settings: EpklSettings = {
    stickyMods: readSetting(setStack, "stickyMods", "LShift")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s !== ""),
    stickyTime: num("stickyTime", 600),
    tapModTime: num("tapModTime", 200),
    extendMod1: extMods[0] ?? "",
    extendMod2: extMods[1] ?? "",
    coDeKeys: iniCSVs(setStack, "CoDeKeys"),
  };

  return {
    fs,
    klm,
    layoutPath,
    layoutName: iniRead(layStack, "layoutName", layoutName, "information"),
    layStack,
    setStack,
    kbdType: kbd,
    kbdGeo: geo,
    shiftStates,
    hasAltGr,
    keys,
    extendKey,
    extend,
    extReturnTo,
    extSections,
    extKeyName,
    dkNames,
    dkStack,
    cmpStack,
    cmpFile,
    strFile,
    composeKeys,
    settings,
    warnings,
  };
}
