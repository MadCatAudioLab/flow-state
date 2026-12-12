// Flow State: desenho do teclado (ISO/ANSI) e o texto que cada tecla mostra
// no editor e nas imagens de ajuda do EPKL.

import type { CompiledLayout, KeyDef } from "./compile";
import { US_CHARS } from "./keys";
import type { EpklRuntime } from "./runtime";

export type BoardKey = {
  sc: string;
  /** posição e tamanho em unidades de tecla (1u) */
  x: number;
  y: number;
  w: number;
  h?: number;
  /** rótulo fixo para teclas de função (Tab, Enter...) */
  label?: string;
};

function row(y: number, x0: number, scs: string[], w = 1): BoardKey[] {
  return scs.map((sc, i) => ({ sc, x: x0 + i * w, y, w }));
}

const NUM = [
  "SC029",
  "SC002",
  "SC003",
  "SC004",
  "SC005",
  "SC006",
  "SC007",
  "SC008",
  "SC009",
  "SC00A",
  "SC00B",
  "SC00C",
  "SC00D",
];
const TOP = [
  "SC010",
  "SC011",
  "SC012",
  "SC013",
  "SC014",
  "SC015",
  "SC016",
  "SC017",
  "SC018",
  "SC019",
  "SC01A",
  "SC01B",
];
const HOME = [
  "SC01E",
  "SC01F",
  "SC020",
  "SC021",
  "SC022",
  "SC023",
  "SC024",
  "SC025",
  "SC026",
  "SC027",
  "SC028",
];
const BOT = [
  "SC02C",
  "SC02D",
  "SC02E",
  "SC02F",
  "SC030",
  "SC031",
  "SC032",
  "SC033",
  "SC034",
  "SC035",
];

export function boardKeys(kbd: string): BoardKey[] {
  const iso = kbd !== "ANS";
  const keys: BoardKey[] = [
    ...row(0, 0, NUM),
    { sc: "SC00E", x: 13, y: 0, w: 2, label: "⌫" },
    { sc: "SC00F", x: 0, y: 1, w: 1.5, label: "Tab" },
    ...row(1, 1.5, TOP),
    { sc: "SC03A", x: 0, y: 2, w: 1.75, label: "Caps" },
    ...row(2, 1.75, HOME),
  ];
  if (iso) {
    keys.push(
      { sc: "SC01C", x: 13.5, y: 1, w: 1.5, h: 2, label: "Enter" },
      { sc: "SC02B", x: 12.75, y: 2, w: 1 },
      { sc: "SC02A", x: 0, y: 3, w: 1.25, label: "Shift" },
      { sc: "SC056", x: 1.25, y: 3, w: 1 },
      ...row(3, 2.25, BOT),
      { sc: "SC136", x: 12.25, y: 3, w: 2.75, label: "Shift" },
    );
  } else {
    keys.push(
      { sc: "SC02B", x: 13.5, y: 1, w: 1.5 },
      { sc: "SC01C", x: 12.75, y: 2, w: 2.25, label: "Enter" },
      { sc: "SC02A", x: 0, y: 3, w: 2.25, label: "Shift" },
      ...row(3, 2.25, BOT),
      { sc: "SC136", x: 12.25, y: 3, w: 2.75, label: "Shift" },
    );
  }
  keys.push(
    { sc: "SC01D", x: 0, y: 4, w: 1.25, label: "Ctrl" },
    { sc: "SC15B", x: 1.25, y: 4, w: 1.25, label: "Win" },
    { sc: "SC038", x: 2.5, y: 4, w: 1.25, label: "Alt" },
    { sc: "SC039", x: 3.75, y: 4, w: 6.25, label: "" },
    { sc: "SC138", x: 10, y: 4, w: 1.25, label: "AltGr" },
    { sc: "SC15C", x: 11.25, y: 4, w: 1.25, label: "Win" },
    { sc: "SC15D", x: 12.5, y: 4, w: 1.25, label: "Menu" },
    { sc: "SC11D", x: 13.75, y: 4, w: 1.25, label: "Ctrl" },
  );
  return keys;
}

export type Legend = {
  text: string;
  kind: "char" | "dk" | "text" | "cmd" | "sys" | "none" | "mod" | "compose";
  title?: string;
};

const NONE: Legend = { text: "", kind: "none" };

function show(ch: string): string {
  if (ch === " ") return "␣";
  if (ch === " ") return "⍽";
  return ch;
}

const VK_LABELS: Record<string, string> = {
  BACK: "⌫",
  RETURN: "Enter",
  TAB: "Tab",
  ESCAPE: "Esc",
  DELETE: "Del",
  SPACE: "␣",
  CAPITAL: "Caps",
  LSHIFT: "Shift",
  RSHIFT: "Shift",
  LCONTROL: "Ctrl",
  RCONTROL: "Ctrl",
  LMENU: "Alt",
  RMENU: "AltGr",
};

function vkLabel(name: string): string {
  const n = name.toUpperCase().replace(/^VK_?/, "");
  return VK_LABELS[n] ?? (n.startsWith("SC") ? n : name);
}

/** O que a camada `state` de uma tecla faz, em forma curta para o teclado. */
export function stateLegend(
  rt: EpklRuntime,
  def: KeyDef | undefined,
  state: number,
): Legend {
  if (!def) return NONE;
  if (def.ent2 === -9) return { text: "⊘", kind: "none", title: "desativada" };
  if (def.ent2 === -1) {
    return state === 0 ? { text: def.ent1, kind: "mod" } : NONE;
  }
  if (def.ent2 < -1) {
    if (state !== 0 && state !== 1) return NONE;
    const sc = def.ent2 === -3 ? def.ent1 : rt.lay.klm.vkToSc.get(def.ent1);
    const c = sc !== undefined ? US_CHARS[sc] : undefined;
    const tom = def.tom !== undefined ? `/${def.tom}` : "";
    if (c) return { text: show(c[state] ?? c[0]) + tom, kind: "sys" };
    if (state !== 0) return NONE;
    // a própria tecla (sistema): o teclado mostra o nome dela
    if (/^SC/i.test(def.ent1) && tom === "") return NONE;
    return { text: vkLabel(def.ent1) + tom, kind: "sys" };
  }
  const se = def.states.get(state);
  if (!se || se.pri === "") return NONE;
  if (se.tag !== undefined && se.tag !== "") {
    return { text: se.tag, kind: "text", title: se.ent };
  }
  if (se.pri === -2) {
    const sc = rt.lay.klm.vkToSc.get(se.ent);
    const c = sc !== undefined ? US_CHARS[sc] : undefined;
    return { text: c ? show(c[0]) : "##", kind: "sys" };
  }
  if (typeof se.pri === "number") {
    return { text: show(String.fromCodePoint(se.pri)), kind: "char" };
  }
  switch (se.pri) {
    case "@":
    case "Ð": {
      const dk = rt.lay.dkNames.get(`@${se.ent.toLowerCase()}`) ?? se.ent;
      const b = rt.deadKeyValue(dk, "base1");
      const glyph =
        typeof b === "number" && b > 0 ? String.fromCodePoint(b) : "◌";
      return { text: glyph, kind: "dk", title: `tecla morta ${dk}` };
    }
    case "%":
    case "→":
    case "$":
    case "§":
      return {
        text: show(se.ent),
        kind: Array.from(se.ent).length > 1 ? "text" : "char",
      };
    case "~":
    case "†": {
      const cp = Number.parseInt(se.ent, 16);
      return {
        text: Number.isNaN(cp) ? "†" : show(String.fromCodePoint(cp)),
        kind: "char",
      };
    }
    case "&":
    case "¶":
      return { text: se.ent, kind: "text", title: `PowerString ${se.ent}` };
    case "©":
      return { text: "©", kind: "compose", title: `Compose ${se.ent}` };
    case "®":
      return { text: "®", kind: "compose", title: "repete a última letra" };
    default:
      return { text: "⚙", kind: "cmd", title: se.ent };
  }
}

/** Rótulo da camada Extend de uma tecla. */
export function extendLegend(
  lay: CompiledLayout,
  sc: string,
  lvl: number,
): Legend {
  const e = lay.extend.get(sc)?.[lvl];
  if (!e || e.entry === "") return NONE;
  if (e.tag !== undefined && e.tag !== "") {
    return { text: e.tag, kind: "cmd", title: e.entry };
  }
  const short: Record<string, string> = {
    backspace: "⌫",
    del: "⌦",
    enter: "⏎",
    esc: "Esc",
    left: "←",
    right: "→",
    up: "↑",
    down: "↓",
    home: "⇤",
    end: "⇥",
    pgup: "⇞",
    pgdn: "⇟",
    shift: "⇧",
    ctrl: "Ctrl",
    alt: "Alt",
    tab: "Tab",
    capslock: "⇪",
  };
  // texto enviado (→ % $): mostra o próprio texto
  const sent = /^[→%$§]\s*(.*)$/u.exec(e.entry);
  if (sent) {
    const t = Array.from(sent[1] ?? "");
    return {
      text: t.length > 6 ? `${t.slice(0, 5).join("")}…` : t.join(""),
      kind: "text",
      title: e.entry,
    };
  }
  const name = e.entry.split(/\s+/)[0] ?? e.entry;
  const s = short[name.toLowerCase()];
  if (s !== undefined) return { text: s, kind: "cmd", title: e.entry };
  if (/^[αβ*=]\^?[zxcvay]$/i.test(e.entry)) {
    const k = e.entry.slice(-1).toUpperCase();
    return { text: `^${k}`, kind: "cmd", title: e.entry };
  }
  return {
    text: name.length > 6 ? `${name.slice(0, 5)}…` : name,
    kind: "cmd",
    title: e.entry,
  };
}
