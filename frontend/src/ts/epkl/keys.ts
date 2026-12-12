// Flow State: tabelas de teclas do EPKL (KeyLayoutMap do _eD_Remap.ini) e a
// ligação entre o código físico do navegador (KeyboardEvent.code) e o
// scancode do Windows que o EPKL usa.

import { type IniFile, iniRead } from "./ini";

/** KeyboardEvent.code -> scancode do EPKL ("SC010" etc.). */
export const CODE_TO_SC: Record<string, string> = {
  Escape: "SC001",
  Digit1: "SC002",
  Digit2: "SC003",
  Digit3: "SC004",
  Digit4: "SC005",
  Digit5: "SC006",
  Digit6: "SC007",
  Digit7: "SC008",
  Digit8: "SC009",
  Digit9: "SC00A",
  Digit0: "SC00B",
  Minus: "SC00C",
  Equal: "SC00D",
  Backspace: "SC00E",
  Tab: "SC00F",
  KeyQ: "SC010",
  KeyW: "SC011",
  KeyE: "SC012",
  KeyR: "SC013",
  KeyT: "SC014",
  KeyY: "SC015",
  KeyU: "SC016",
  KeyI: "SC017",
  KeyO: "SC018",
  KeyP: "SC019",
  BracketLeft: "SC01A",
  BracketRight: "SC01B",
  Enter: "SC01C",
  ControlLeft: "SC01D",
  KeyA: "SC01E",
  KeyS: "SC01F",
  KeyD: "SC020",
  KeyF: "SC021",
  KeyG: "SC022",
  KeyH: "SC023",
  KeyJ: "SC024",
  KeyK: "SC025",
  KeyL: "SC026",
  Semicolon: "SC027",
  Quote: "SC028",
  Backquote: "SC029",
  ShiftLeft: "SC02A",
  Backslash: "SC02B",
  KeyZ: "SC02C",
  KeyX: "SC02D",
  KeyC: "SC02E",
  KeyV: "SC02F",
  KeyB: "SC030",
  KeyN: "SC031",
  KeyM: "SC032",
  Comma: "SC033",
  Period: "SC034",
  Slash: "SC035",
  ShiftRight: "SC136",
  AltLeft: "SC038",
  Space: "SC039",
  CapsLock: "SC03A",
  F1: "SC03B",
  F2: "SC03C",
  F3: "SC03D",
  F4: "SC03E",
  F5: "SC03F",
  F6: "SC040",
  F7: "SC041",
  F8: "SC042",
  F9: "SC043",
  F10: "SC044",
  ScrollLock: "SC046",
  IntlBackslash: "SC056",
  F11: "SC057",
  F12: "SC058",
  IntlRo: "SC073",
  ControlRight: "SC11D",
  AltRight: "SC138",
  Home: "SC147",
  ArrowUp: "SC148",
  PageUp: "SC149",
  ArrowLeft: "SC14B",
  ArrowRight: "SC14D",
  End: "SC14F",
  ArrowDown: "SC150",
  PageDown: "SC151",
  Insert: "SC152",
  Delete: "SC153",
  MetaLeft: "SC15B",
  MetaRight: "SC15C",
  ContextMenu: "SC15D",
};

export const SC_TO_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(CODE_TO_SC).map(([c, s]) => [s, c]),
);

/**
 * Caractere que cada tecla dá num Windows em inglês (EUA), usado quando o
 * EPKL manda uma tecla "VK" para o sistema. [normal, Shift]
 */
export const US_CHARS: Record<string, [string, string]> = {
  SC029: ["`", "~"],
  SC002: ["1", "!"],
  SC003: ["2", "@"],
  SC004: ["3", "#"],
  SC005: ["4", "$"],
  SC006: ["5", "%"],
  SC007: ["6", "^"],
  SC008: ["7", "&"],
  SC009: ["8", "*"],
  SC00A: ["9", "("],
  SC00B: ["0", ")"],
  SC00C: ["-", "_"],
  SC00D: ["=", "+"],
  SC010: ["q", "Q"],
  SC011: ["w", "W"],
  SC012: ["e", "E"],
  SC013: ["r", "R"],
  SC014: ["t", "T"],
  SC015: ["y", "Y"],
  SC016: ["u", "U"],
  SC017: ["i", "I"],
  SC018: ["o", "O"],
  SC019: ["p", "P"],
  SC01A: ["[", "{"],
  SC01B: ["]", "}"],
  SC01E: ["a", "A"],
  SC01F: ["s", "S"],
  SC020: ["d", "D"],
  SC021: ["f", "F"],
  SC022: ["g", "G"],
  SC023: ["h", "H"],
  SC024: ["j", "J"],
  SC025: ["k", "K"],
  SC026: ["l", "L"],
  SC027: [";", ":"],
  SC028: ["'", '"'],
  SC02B: ["\\", "|"],
  SC02C: ["z", "Z"],
  SC02D: ["x", "X"],
  SC02E: ["c", "C"],
  SC02F: ["v", "V"],
  SC030: ["b", "B"],
  SC031: ["n", "N"],
  SC032: ["m", "M"],
  SC033: [",", "<"],
  SC034: [".", ">"],
  SC035: ["/", "?"],
  SC039: [" ", " "],
  SC056: ["\\", "|"],
};

/** Teclas com nome de VK do Windows que importam ao digitar texto. */
export const VK_SPECIAL: Record<string, string> = {
  VK08: "BackSpace",
  VK09: "Tab",
  VK0D: "Enter",
  VK1B: "Esc",
  VK20: "Space",
  VK14: "CapsLock",
  VK2E: "Del",
  VK2D: "Ins",
  VK21: "PgUp",
  VK22: "PgDn",
  VK23: "End",
  VK24: "Home",
  VK25: "Left",
  VK26: "Up",
  VK27: "Right",
  VK28: "Down",
};

/** Nomes de VK do Windows aceitos pelo EPKL -> código VK## (maiúsculo). */
const VK_NAMES: Record<string, number> = {
  BACK: 0x08,
  TAB: 0x09,
  RETURN: 0x0d,
  ENTER: 0x0d,
  SHIFT: 0x10,
  CONTROL: 0x11,
  MENU: 0x12,
  PAUSE: 0x13,
  CAPITAL: 0x14,
  ESCAPE: 0x1b,
  SPACE: 0x20,
  PRIOR: 0x21,
  NEXT: 0x22,
  END: 0x23,
  HOME: 0x24,
  LEFT: 0x25,
  UP: 0x26,
  RIGHT: 0x27,
  DOWN: 0x28,
  SNAPSHOT: 0x2c,
  INSERT: 0x2d,
  DELETE: 0x2e,
  LWIN: 0x5b,
  RWIN: 0x5c,
  APPS: 0x5d,
  LSHIFT: 0xa0,
  RSHIFT: 0xa1,
  LCONTROL: 0xa2,
  RCONTROL: 0xa3,
  LMENU: 0xa4,
  RMENU: 0xa5,
  SCROLL: 0x91,
  OEM_1: 0xba,
  OEM_PLUS: 0xbb,
  OEM_COMMA: 0xbc,
  OEM_MINUS: 0xbd,
  OEM_PERIOD: 0xbe,
  OEM_2: 0xbf,
  OEM_3: 0xc0,
  OEM_4: 0xdb,
  OEM_5: 0xdc,
  OEM_6: 0xdd,
  OEM_7: 0xde,
  OEM_8: 0xdf,
  OEM_102: 0xe2,
  POWER: 0xff,
  SLEEP: 0x5f,
};

/** "VK" + 2 dígitos hex, ou "" se o nome não for reconhecido. */
export function vkFromName(name: string): string {
  const n = name.trim().toUpperCase();
  let num: number | undefined;
  if (/^VK[0-9A-F]{2}$/.test(n)) {
    num = parseInt(n.slice(2), 16);
  } else if (/^[A-Z0-9]$/.test(n)) {
    num = n.charCodeAt(0);
  } else if (/^F([1-9]|1[0-9]|2[0-4])$/.test(n)) {
    num = 0x6f + parseInt(n.slice(1), 10);
  } else {
    num = VK_NAMES[n.replace(/^VK_?/, "")] ?? VK_NAMES[n];
  }
  if (num === undefined) return "";
  return `VK${num.toString(16).toUpperCase().padStart(2, "0")}`;
}

export type Klm = {
  /** "QW"/"Co"/"SC"/"VK"... -> lista de 5 linhas de entradas */
  rows: Map<string, string[][]>;
  /** QW nome (sem o prefixo, ex. "_Q") -> SC */
  qwToSc: Map<string, string>;
  coToSc: Map<string, string>;
  qwToVk: Map<string, string>;
  scToQw: Map<string, string>;
  /** VK## -> SC (pelo mapa QW, ou seja, posição no Windows em inglês) */
  vkToSc: Map<string, string>;
};

function rowEntries(val: string): string[] {
  return val.split("|").map((s) => s.trim());
}

/** ReadKeyLayMapPDic para todos os tipos de linha do [KeyLayoutMap]. */
export function readKlm(remapFile: IniFile | undefined): Klm {
  const rows = new Map<string, string[][]>();
  const lines = remapFile?.sections.get("keylayoutmap") ?? [];
  for (const line of lines) {
    const m = /^([A-Za-z]{2})([0-4])\s*=\s*"?(.*?)"?\s*$/.exec(line);
    if (!m) continue;
    const [, type = "", idx = "0", val = ""] = m;
    const list = rows.get(type) ?? [[], [], [], [], []];
    list[Number(idx)] = rowEntries(val);
    rows.set(type, list);
  }
  const pdic = (keyType: string, valType: string): Map<string, string> => {
    const out = new Map<string, string>();
    const k = rows.get(keyType);
    const v = rows.get(valType);
    if (!k || !v) return out;
    for (let r = 0; r < 5; r++) {
      const kr = k[r] ?? [];
      const vr = v[r] ?? [];
      kr.forEach((key, i) => {
        if (i >= vr.length || key === "") return;
        let val = (vr[i] ?? "").toUpperCase();
        if (valType === "VK") val = vkFromName(val) || val;
        let kk = keyType === "SC" ? key.toUpperCase() : key;
        if (keyType === "VK") kk = vkFromName(kk) || kk;
        out.set(kk, val);
      });
    }
    return out;
  };
  const qwToSc = pdic("QW", "SC");
  const scToQw = new Map<string, string>();
  for (const [qw, sc] of qwToSc) if (!scToQw.has(sc)) scToQw.set(sc, qw);
  const vkToSc = new Map<string, string>();
  for (const [vk, sc] of pdic("VK", "SC")) vkToSc.set(vk, sc);
  return {
    rows,
    qwToSc,
    coToSc: pdic("Co", "SC"),
    qwToVk: pdic("QW", "VK"),
    scToQw,
    vkToSc,
  };
}

/** Converte nomes de tecla Co###/QW###/vc###/SC### para SC###. */
export function keyToSc(klm: Klm, key: string): string {
  const k = key.trim();
  const pre = k.slice(0, 2).toLowerCase();
  const rest = k.slice(2);
  if (pre === "qw" || pre === "vc") {
    return (
      klm.qwToSc.get(rest) ??
      klm.qwToSc.get(rest.toUpperCase()) ??
      k.toUpperCase()
    );
  }
  if (pre === "co") {
    return (
      klm.coToSc.get(rest) ??
      klm.coToSc.get(rest.toUpperCase()) ??
      k.toUpperCase()
    );
  }
  return k.toUpperCase();
}

/** VK de uma entrada de tecla: Co/QW/vc via KLM, ou nome de VK. */
export function entryToVk(klm: Klm, name: string): string {
  const pre = name.slice(0, 2).toLowerCase();
  if (pre === "qw" || pre === "vc" || pre === "co") {
    const rest = name.slice(2);
    if (pre === "co") {
      const sc = klm.coToSc.get(rest);
      const qw = sc !== undefined ? klm.scToQw.get(sc) : undefined;
      return (qw !== undefined ? klm.qwToVk.get(qw) : undefined) ?? "";
    }
    return klm.qwToVk.get(rest) ?? "";
  }
  return vkFromName(name);
}

export function scToQwName(klm: Klm, sc: string): string {
  const qw = klm.scToQw.get(sc);
  return qw !== undefined ? `QW${qw}` : sc;
}

/** Atalho: lê um valor do [pkl] tratando "--" como vazio. */
export function readSetting(
  stack: readonly (IniFile | undefined)[],
  key: string,
  def = "",
): string {
  const v = iniRead(stack, key, def);
  return v === "--" ? "" : v;
}
