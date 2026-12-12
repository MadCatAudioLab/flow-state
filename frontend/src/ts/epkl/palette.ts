// Flow State: a paleta de teclas do editor EPKL, no jeito do VIA/Vial.
// Cada item é algo que uma tecla pode fazer; clicar num item aplica na tecla
// escolhida (na camada aberta), ou arrastar o item até a tecla.

import type { CompiledLayout } from "./compile";
import type { EpklProject } from "./project";
import type { EpklRuntime } from "./runtime";
import {
  encodeText,
  entriesOf,
  setExtend,
  setKeyKind,
  setSetting,
  setStateEntry,
} from "./edit";
import { keyToSc } from "./keys";

export type PaletteKind =
  | "char"
  | "text"
  | "dk"
  | "nav"
  | "ahk"
  | "mod"
  | "sticky"
  | "tom"
  | "compose"
  | "repeat"
  | "none"
  | "self"
  | "disabled";

export type PaletteItem = {
  label: string;
  kind: PaletteKind;
  /** char/text: o texto; dk: nome; nav/ahk: nome AHK; mod: nome do EPKL */
  value: string;
  title?: string;
};

export type PaletteGroup = { id: string; name: string; items: PaletteItem[] };

const chars = (s: string): PaletteItem[] =>
  Array.from(s).map((c) => ({ label: c, kind: "char", value: c }));

const nav = (
  label: string,
  value: string,
  title: string,
  kind: PaletteKind = "nav",
): PaletteItem => ({ label, kind, value, title });

/** Tecla do Windows (VK) para itens de navegação, quando a tecla toda vira ela. */
const NAV_VK: Record<string, string> = {
  Left: "LEFT",
  Right: "RIGHT",
  Up: "UP",
  Down: "DOWN",
  Home: "HOME",
  End: "END",
  PgUp: "PRIOR",
  PgDn: "NEXT",
  BackSpace: "BACK",
  Del: "DELETE",
  Enter: "RETURN",
  Tab: "TAB",
  Esc: "ESCAPE",
  Ins: "INSERT",
  Space: "SPACE",
};

const STATIC_GROUPS: PaletteGroup[] = [
  { id: "letras", name: "letras", items: chars("abcdefghijklmnopqrstuvwxyz") },
  {
    id: "simbolos",
    name: "números e símbolos",
    items: chars("1234567890-=[]\\;',./`~!@#$%^&*()_+{}|:\"<>?"),
  },
  {
    id: "acentos",
    name: "acentuadas e extras",
    items: chars(
      "áàâãäéèêëíìîïóòôõöúùûüçñýÿßæøåœÁÀÂÃÉÊÍÓÔÕÚÇÑ€£¥¢©®™°ºª§¶¿¡«»‹›“”‘’–—…·•×÷±≠≤≥∞µπ¹²³½¼¾",
    ),
  },
  {
    id: "nav",
    name: "navegação e edição",
    items: [
      nav("←", "Left", "seta para a esquerda"),
      nav("→", "Right", "seta para a direita"),
      nav("↑", "Up", "seta para cima"),
      nav("↓", "Down", "seta para baixo"),
      nav("Home", "Home", "início da linha"),
      nav("End", "End", "fim da linha"),
      nav("PgUp", "PgUp", "página acima"),
      nav("PgDn", "PgDn", "página abaixo"),
      nav("⌫", "BackSpace", "Backspace"),
      nav("Del", "Del", "Delete"),
      nav("⏎", "Enter", "Enter"),
      nav("Tab", "Tab", "Tab"),
      nav("Esc", "Esc", "Esc"),
      nav("Ins", "Ins", "Insert"),
      nav("␣", "Space", "espaço"),
      nav("Ctrl+←", "^Left", "palavra anterior", "ahk"),
      nav("Ctrl+→", "^Right", "próxima palavra", "ahk"),
      nav("Ctrl+⌫", "^BackSpace", "apaga a palavra", "ahk"),
      nav("desfazer", "^z", "Ctrl+Z", "ahk"),
      nav("refazer", "^y", "Ctrl+Y", "ahk"),
      nav("recortar", "^x", "Ctrl+X", "ahk"),
      nav("copiar", "^c", "Ctrl+C", "ahk"),
      nav("colar", "^v", "Ctrl+V", "ahk"),
      nav("tudo", "^a", "selecionar tudo (Ctrl+A)", "ahk"),
    ],
  },
  {
    id: "mods",
    name: "modificadores",
    items: [
      {
        label: "sticky",
        kind: "sticky",
        value: "",
        title:
          "solte em Shift, Ctrl, Alt ou AltGr: tocar sozinho vale para a próxima tecla (clique de novo para tirar)",
      },
      { label: "Shift", kind: "mod", value: "LShift" },
      { label: "Shift dir.", kind: "mod", value: "RShift" },
      { label: "Ctrl", kind: "mod", value: "LCtrl" },
      { label: "Ctrl dir.", kind: "mod", value: "RCtrl" },
      { label: "Alt", kind: "mod", value: "LAlt" },
      { label: "AltGr", kind: "mod", value: "RAlt" },
      { label: "Win", kind: "mod", value: "LWin" },
      { label: "Extend", kind: "mod", value: "Extend" },
      { label: "Caps", kind: "mod", value: "CapsLock" },
      {
        label: "⌫ / Extend",
        kind: "tom",
        value: "BACK/Extend",
        title: "tocar = Backspace, segurar = Extend",
      },
      {
        label: "Esc / Ctrl",
        kind: "tom",
        value: "ESCAPE/LCtrl",
        title: "tocar = Esc, segurar = Ctrl",
      },
      {
        label: "⏎ / Shift",
        kind: "tom",
        value: "RETURN/RShift",
        title: "tocar = Enter, segurar = Shift",
      },
    ],
  },
  {
    id: "midia",
    name: "mouse, mídia e F",
    items: [
      nav("clique", "LButton", "clique esquerdo"),
      nav("clique dir.", "RButton", "clique direito"),
      nav("clique meio", "MButton", "clique do meio"),
      nav("roda ↑", "WheelUp", "rolar para cima"),
      nav("roda ↓", "WheelDown", "rolar para baixo"),
      nav("roda ←", "WheelLeft", "rolar para a esquerda"),
      nav("roda →", "WheelRight", "rolar para a direita"),
      nav("⏯", "Media_Play_Pause", "tocar/pausar"),
      nav("⏭", "Media_Next", "próxima faixa"),
      nav("⏮", "Media_Prev", "faixa anterior"),
      nav("🔊", "Volume_Up", "volume +"),
      nav("🔉", "Volume_Down", "volume −"),
      nav("🔇", "Volume_Mute", "mudo"),
      nav("voltar", "Browser_Back", "navegador: voltar"),
      nav("avançar", "Browser_Forward", "navegador: avançar"),
      nav("PrtSc", "PrintScreen", "Print Screen"),
      nav("Menu", "AppsKey", "tecla de menu"),
      ...Array.from({ length: 12 }, (_, i) =>
        nav(`F${i + 1}`, `F${i + 1}`, `F${i + 1}`),
      ),
    ],
  },
  {
    id: "especiais",
    name: "especiais",
    items: [
      {
        label: "Compose",
        kind: "compose",
        value: "Def",
        title: "Compose do EPKL: digite a sequência depois (ex.: o c = ©)",
      },
      {
        label: "Repeat",
        kind: "repeat",
        value: "",
        title: "repete a última letra",
      },
      {
        label: "nada",
        kind: "none",
        value: "",
        title: "esta camada não faz nada",
      },
      {
        label: "ela mesma",
        kind: "self",
        value: "",
        title: "a tecla volta a ser a do Windows",
      },
      {
        label: "desativada",
        kind: "disabled",
        value: "",
        title: "a tecla não faz nada",
      },
    ],
  },
];

/** Os grupos, com as teclas mortas do layout aberto. */
export function paletteGroups(
  lay: CompiledLayout | undefined,
  rt: EpklRuntime | undefined,
): PaletteGroup[] {
  const groups = [...STATIC_GROUPS];
  if (lay && rt) {
    const names = new Set<string>();
    for (const v of lay.dkNames.values()) {
      if (!/^deadkey\d+$/i.test(v)) names.add(v);
    }
    const items: PaletteItem[] = [];
    for (const name of [...names].sort()) {
      const b = rt.deadKeyValue(name, "base1");
      const glyph =
        typeof b === "number" && b > 0 ? String.fromCodePoint(b) : "◌";
      items.push({
        label: glyph,
        kind: "dk",
        value: name,
        title: `tecla morta ${name}`,
      });
    }
    if (items.length > 0) {
      groups.splice(3, 0, {
        id: "mortas",
        name: "teclas mortas",
        items,
      });
    }
  }
  return groups;
}

export type Target = { t: "layer"; state: number } | { t: "ext"; lvl: number };

/** O nome do modificador que a tecla é (ou ""), para o "sticky". */
export function keyModName(p: EpklProject, qw: string): string {
  const e = entriesOf(p, qw);
  if (!e) return "";
  if (/^modifier$/i.test(e[1] ?? "")) return e[0] ?? "";
  const tom = (e[0] ?? "").split("/")[1];
  return tom ?? "";
}

/**
 * Aplica um item da paleta numa tecla. Retorna um aviso quando não dá
 * (ou "" se deu certo).
 */
export function applyPaletteItem(
  p: EpklProject,
  lay: CompiledLayout,
  qw: string,
  target: Target,
  item: PaletteItem,
): string {
  if (item.kind === "sticky") {
    const own = keyModName(p, qw);
    const mod = own || defaultModOf(lay, qw);
    if (!canBeSticky(mod)) {
      return "o sticky só vale para Shift, Ctrl, Alt, Win e Extend";
    }
    // o EPKL só faz sticky em teclas mapeadas como modificador
    if (own === "") setKeyKind(p, lay, qw, { kind: "mod", mod });
    setSticky(p, lay, mod, !stickyList(p, lay).includes(normMod(mod)));
    return "";
  }
  if (target.t === "ext") {
    setExtend(p, lay, qw, target.lvl, extValue(item));
    return "";
  }
  const st = target.state;
  switch (item.kind) {
    case "mod":
      setKeyKind(p, lay, qw, { kind: "mod", mod: item.value });
      return "";
    case "tom": {
      const [vk = "", mod = ""] = item.value.split("/");
      setKeyKind(p, lay, qw, { kind: "tom", vk, mod });
      return "";
    }
    case "self":
      setKeyKind(p, lay, qw, { kind: "system" });
      return "";
    case "disabled":
      setKeyKind(p, lay, qw, { kind: "disabled" });
      return "";
    case "nav": {
      const vk = NAV_VK[item.value];
      if (st === 0 && vk !== undefined) {
        setKeyKind(p, lay, qw, { kind: "vk", vk });
        return "";
      }
      setStateEntry(p, lay, qw, st, `α{${item.value}}`);
      return "";
    }
    case "ahk":
      setStateEntry(p, lay, qw, st, `α${item.value}`);
      return "";
    case "dk":
      setStateEntry(p, lay, qw, st, `@${item.value}`);
      return "";
    case "compose":
      setStateEntry(p, lay, qw, st, `©${item.value}`);
      return "";
    case "repeat":
      setStateEntry(p, lay, qw, st, "®®");
      return "";
    case "none":
      setStateEntry(p, lay, qw, st, "--");
      return "";
    case "char":
    case "text": {
      setStateEntry(p, lay, qw, st, encodeText(item.value));
      // letra minúscula na camada normal: o Shift ganha a maiúscula
      const up = item.value.toUpperCase();
      if (
        st === 0 &&
        Array.from(item.value).length === 1 &&
        up !== item.value &&
        lay.shiftStates.includes(1)
      ) {
        setStateEntry(p, lay, qw, 1, encodeText(up));
      }
      return "";
    }
    default:
      return "";
  }
}

function extValue(item: PaletteItem): string {
  switch (item.kind) {
    case "char":
    case "text":
      return `→${item.value}`;
    case "nav":
      return item.value;
    case "ahk":
      return `β${item.value}`;
    case "mod": {
      const m = /^[LR]?(Shift|Ctrl|Alt|Win)$/i.exec(item.value);
      return m ? item.value.replace(/^R(Alt)$/i, "RAlt") : "--";
    }
    case "tom":
      return item.value.split("/")[0] === "BACK" ? "BackSpace" : "--";
    case "dk":
      return `@${item.value}`;
    case "compose":
      return `©${item.value}`;
    case "repeat":
      return "®®";
    default:
      return "--";
  }
}

function normMod(m: string): string {
  const x = m.trim().toLowerCase();
  const map: Record<string, string> = {
    shift: "LShift",
    lshift: "LShift",
    rshift: "RShift",
    ctrl: "LCtrl",
    lctrl: "LCtrl",
    lcontrol: "LCtrl",
    rctrl: "RCtrl",
    rcontrol: "RCtrl",
    alt: "LAlt",
    lalt: "LAlt",
    lmenu: "LAlt",
    ralt: "RAlt",
    rmenu: "RAlt",
    altgr: "RAlt",
    lwin: "LWin",
    rwin: "RWin",
  };
  return map[x] ?? m.trim();
}

/** Teclas de modificador do Windows sem linha no layout (Shift, Ctrl...). */
function defaultModOf(lay: CompiledLayout, qw: string): string {
  const sc = keyToSc(lay.klm, qw);
  const def = sc !== undefined ? lay.keys.get(sc) : undefined;
  if (def?.ent2 === -1) return def.ent1;
  const bySc: Record<string, string> = {
    SC02A: "LShift",
    SC136: "RShift",
    SC01D: "LCtrl",
    SC11D: "RCtrl",
    SC038: "LAlt",
    SC138: "RAlt",
    SC15B: "LWin",
    SC15C: "RWin",
  };
  return sc !== undefined ? (bySc[sc] ?? "") : "";
}

/** O sticky está ligado nesta tecla? */
export function isStickyKey(
  p: EpklProject,
  lay: CompiledLayout,
  qw: string,
): boolean {
  const mod = keyModName(p, qw) || defaultModOf(lay, qw);
  if (mod === "") return false;
  const cur = (p.settings["stickyMods"] ?? lay.settings.stickyMods.join(","))
    .split(",")
    .map((s) => normMod(s));
  return cur.includes(normMod(mod));
}

/** O EPKL faz One-Shot (sticky) nestes; AltGr e Caps Lock não. */
function canBeSticky(mod: string): boolean {
  return (
    /^([LR]?(Shift|Ctrl|Alt|Win)|Extend|SwiSh|FliCK)$/i.test(mod) &&
    !/^RAlt$/i.test(mod)
  );
}

function stickyList(p: EpklProject, lay: CompiledLayout): string[] {
  return (p.settings["stickyMods"] ?? lay.settings.stickyMods.join(","))
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "" && s !== "--")
    .map(normMod);
}

function setSticky(
  p: EpklProject,
  lay: CompiledLayout,
  mod: string,
  on: boolean,
): void {
  const norm = normMod(mod);
  const cur = stickyList(p, lay).filter((m) => m !== norm);
  const next = on ? [...cur, norm] : cur;
  setSetting(p, "stickyMods", next.length === 0 ? "--" : next.join(","));
}

/** Como um modificador funciona: segurar, um toque, tocar/segurar ou trava. */
export type ModBehavior = "hold" | "oneshot" | "tom" | "lock";

export function modBehavior(
  p: EpklProject,
  lay: CompiledLayout,
  qw: string,
): ModBehavior | undefined {
  const e = entriesOf(p, qw);
  const sc = keyToSc(lay.klm, qw);
  const def = sc !== undefined ? lay.keys.get(sc) : undefined;
  if (def?.tom !== undefined) return "tom";
  if (def?.ent2 !== -1 && !/^modifier$/i.test(e?.[1] ?? "")) return undefined;
  const mod = keyModName(p, qw) || (def?.ent1 ?? "");
  if (/^CapsLock$/i.test(mod)) return "lock";
  return stickyList(p, lay).includes(normMod(mod)) ? "oneshot" : "hold";
}

/**
 * Muda como o modificador `mod` funciona nesta tecla. Retorna um aviso
 * quando o EPKL não faz isso (ou "").
 */
export function setModBehavior(
  p: EpklProject,
  lay: CompiledLayout,
  qw: string,
  mod: string,
  b: ModBehavior,
): string {
  const isShift = /^[LR]?Shift$/i.test(mod);
  switch (b) {
    case "hold":
      setKeyKind(p, lay, qw, { kind: "mod", mod });
      if (canBeSticky(mod)) setSticky(p, lay, mod, false);
      return "";
    case "oneshot":
      if (!canBeSticky(mod)) {
        return "o EPKL não faz um toque (One-Shot) com AltGr nem Caps Lock";
      }
      setKeyKind(p, lay, qw, { kind: "mod", mod });
      setSticky(p, lay, mod, true);
      return "";
    case "tom": {
      const tomMod = /^Extend$/i.test(mod) ? "Ext" : mod;
      setKeyKind(p, lay, qw, { kind: "tom", vk: "BACK", mod: tomMod });
      return "";
    }
    case "lock":
      if (!isShift) {
        return "o EPKL ainda não trava modificadores; só o Shift pode virar Caps Lock";
      }
      setKeyKind(p, lay, qw, { kind: "mod", mod: "CapsLock" });
      return "";
    default:
      return "";
  }
}
