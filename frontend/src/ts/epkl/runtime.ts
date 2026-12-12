// Flow State: o EPKL rodando dentro do Flow State. Recebe as teclas físicas
// e devolve o que o EPKL faria (texto, Backspace, Enter...), seguindo
// pkl_keypress.ahk, pkl_send.ahk e pkl_deadkey.ahk do EPKL (DreymaR, GPLv3).
// O que só existe no Windows (mouse, mídia, abrir programas) vira uma ação
// "key" que o Flow State mostra mas não executa.

import {
  type CompiledLayout,
  type KeyDef,
  checkModName,
  deTag,
  isPrefix,
} from "./compile";
import { type IniFile, iniCSVs, iniRead, iniSect, keyVal, strEsc } from "./ini";
import { SC_TO_CODE, US_CHARS, VK_SPECIAL } from "./keys";

export type EpklAction =
  | { t: "text"; s: string }
  | { t: "bs"; word?: boolean; n?: number }
  | { t: "enter"; shift?: boolean }
  | { t: "tab" }
  | { t: "key"; name: string; mods?: string };

export type EpklKeyEvent = {
  code: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  /** estado do Caps Lock do sistema (getModifierState) */
  capsLock: boolean;
  repeat?: boolean;
  time?: number;
};

export type EpklResult = {
  /** true = o EPKL tratou a tecla; o navegador não deve fazer nada */
  handled: boolean;
  actions: EpklAction[];
};

const MOD_SC: Record<string, string[]> = {
  LShift: ["SC02A"],
  RShift: ["SC136"],
  Shift: ["SC02A", "SC136"],
  LCtrl: ["SC01D"],
  RCtrl: ["SC11D"],
  Ctrl: ["SC01D", "SC11D"],
  LAlt: ["SC038"],
  RAlt: ["SC138"],
  AltGr: ["SC138"],
  Alt: ["SC038", "SC138"],
  LWin: ["SC15B"],
  RWin: ["SC15C"],
  Win: ["SC15B", "SC15C"],
};
const MOD_PREFIX: Record<string, string> = {
  LShift: "+",
  RShift: "+",
  Shift: "+",
  LCtrl: "^",
  RCtrl: "^",
  Ctrl: "^",
  LAlt: "!",
  RAlt: "!",
  Alt: "!",
  LWin: "#",
  RWin: "#",
  Win: "#",
};
const BUF = 16;
/** teclas que encerram uma tecla morta (endDKs de inputDK) */
const DK_END_KEYS = new Set([
  "F1",
  "F2",
  "F3",
  "F4",
  "F5",
  "F6",
  "F7",
  "F8",
  "F9",
  "F10",
  "F11",
  "F12",
  "Left",
  "Right",
  "Up",
  "Down",
  "BackSpace",
  "Esc",
  "Enter",
  "Home",
  "End",
  "PgUp",
  "PgDn",
  "Del",
  "Ins",
]);
const KEY_ALIASES: Record<string, string> = {
  bs: "BackSpace",
  back: "BackSpace",
  backspace: "BackSpace",
  del: "Del",
  delete: "Del",
  enter: "Enter",
  return: "Enter",
  tab: "Tab",
  space: "Space",
  esc: "Esc",
  escape: "Esc",
  left: "Left",
  right: "Right",
  up: "Up",
  down: "Down",
  home: "Home",
  end: "End",
  pgup: "PgUp",
  pgdn: "PgDn",
  ins: "Ins",
  insert: "Ins",
  capslock: "CapsLock",
};

type Osm = { mod: string; until: number };

export class EpklRuntime {
  readonly lay: CompiledLayout;
  private held = new Map<string, number>();
  private now = 0;
  private ev: EpklKeyEvent | undefined;
  private out: EpklAction[] = [];

  capsOn = false;
  private modState = new Map<string, boolean>();
  private osm: Osm[] = [];
  private shiftTap: string | undefined;
  /** Extend tocado sozinho, para virar One-Shot ao soltar */
  private extTap: string | undefined;
  /** teclas que são Extend (modificador ou tocar/segurar) */
  private extKeys: Set<string>;

  private extLvl = 1;
  private extendUsed = false;
  private extMods = new Map<string, string>();

  private tom: { sc: string; mod: string; until: number } | undefined;

  private dkStack: string[] = [];
  private lastKeys: string[] = Array.from({ length: BUF }, () => "");

  private dkCache = new Map<string, string | number>();
  private cmpCache = new Map<string, Map<number, Map<string, string>>>();
  private cmpSendBs = new Map<string, number>();
  private strDic: Map<string, string> | undefined;

  constructor(lay: CompiledLayout) {
    this.lay = lay;
    this.extKeys = new Set(
      [...lay.keys]
        .filter(
          ([, d]) =>
            d.tom === "Extend" || (d.ent2 === -1 && d.ent1 === "Extend"),
        )
        .map(([sc]) => sc),
    );
    if (lay.extendKey !== "") this.extKeys.add(lay.extendKey);
  }

  /** Nome da tecla morta pendente (para mostrar na tela), se houver. */
  pendingDeadKey(): string | undefined {
    return this.dkStack[this.dkStack.length - 1];
  }

  isExtendActive(): boolean {
    return this.extendIsPressed();
  }

  extendLevel(): number {
    return this.extLvl;
  }

  /** Zera estados (troca de layout, perda de foco). */
  reset(): void {
    this.held.clear();
    this.modState.clear();
    this.osm = [];
    this.shiftTap = undefined;
    this.extTap = undefined;
    this.extMods.clear();
    this.extendUsed = false;
    this.tom = undefined;
    this.dkStack = [];
    this.lastKeys = Array.from({ length: BUF }, () => "");
  }

  keyDown(ev: EpklKeyEvent): EpklResult {
    this.begin(ev);
    const sc = this.scOf(ev.code);
    if (sc === undefined) return this.finish(false);
    if (ev.repeat === true && this.isModLike(sc)) return this.finish(true);
    if (ev.repeat !== true) this.held.set(sc, this.now);
    if (this.shiftTap !== undefined && !/^(SC02A|SC136)$/.test(sc)) {
      this.shiftTap = undefined;
    }
    if (this.extTap !== undefined && this.extTap !== sc) {
      this.extTap = undefined;
    }
    // um ToM ainda no tempo de toque vira modificador quando outra tecla chega
    if (this.tom && this.tom.sc !== sc && this.now >= this.tom.until) {
      this.setModState(this.tom.mod, true);
    }

    const def = this.lay.keys.get(sc);
    if (!def) return this.finish(this.nativeKey(sc));
    if (def.ent2 === -9) return this.finish(true);
    if (def.tom !== undefined) {
      if (ev.repeat !== true) {
        this.tom = {
          sc,
          mod: def.tom,
          until: this.now + this.lay.settings.tapModTime,
        };
        if (def.tom === "Extend") this.extendDown();
      }
      return this.finish(true);
    }
    if (def.ent2 === -1) {
      this.setModifierState(def.ent1, true, sc);
      return this.finish(true);
    }
    const handled = this.keyPressed(sc, def);
    return this.finish(handled);
  }

  keyUp(ev: EpklKeyEvent): EpklResult {
    this.begin(ev);
    const sc = this.scOf(ev.code);
    if (sc === undefined) return this.finish(false);
    this.held.delete(sc);
    const def = this.lay.keys.get(sc);
    if (!def) return this.finish(false);
    if (def.tom !== undefined) {
      const tom = this.tom;
      const extUsed = this.extKeys.has(sc) && this.extendUsed;
      if (tom?.sc === sc && this.now < tom.until && !extUsed) {
        this.keyPressed(sc, def);
      }
      this.setModState(def.tom, false);
      if (tom?.sc === sc) this.tom = undefined;
      this.extendUsed = false;
      return this.finish(true);
    }
    if (def.ent2 === -1) {
      this.setModifierState(def.ent1, false, sc);
      return this.finish(true);
    }
    return this.finish(def.ent2 >= -3);
  }

  // ---------------------------------------------------------------- base

  private begin(ev: EpklKeyEvent): void {
    this.ev = ev;
    this.now = ev.time ?? performance.now();
    this.out = [];
    this.osm = this.osm.filter((o) => o.until > this.now);
  }

  private finish(handled: boolean): EpklResult {
    const actions = this.out;
    this.out = [];
    return { handled, actions };
  }

  private scOf(code: string): string | undefined {
    if (code === "") return undefined;
    // o EPKL trata a tecla de Shift direito como SC136
    return Object.hasOwn(SC_TO_CODE_REV, code)
      ? SC_TO_CODE_REV[code]
      : undefined;
  }

  private isModLike(sc: string): boolean {
    const def = this.lay.keys.get(sc);
    return def !== undefined && (def.ent2 === -1 || def.tom !== undefined);
  }

  private isHeld(mod: string): boolean {
    const scs = MOD_SC[mod];
    if (scs?.some((s) => this.held.has(s) && this.physIsMod(s, mod)) === true) {
      return true;
    }
    if (this.modState.get(mod) === true) return true;
    return this.osm.some((o) => o.mod === mod);
  }

  /** A tecla física continua sendo o modificador (não foi trocada no layout). */
  private physIsMod(sc: string, mod: string): boolean {
    const def = this.lay.keys.get(sc);
    if (def === undefined || def.ent2 === -3) return true;
    const base = mod.replace(/^[LR]/, "").toLowerCase();
    if (def.ent2 === -1 || def.ent2 === -2) {
      return def.ent1.toLowerCase().includes(base);
    }
    if (def.tom !== undefined) return def.tom.toLowerCase().includes(base);
    return false;
  }

  private shiftDown(): boolean {
    return (
      this.ev?.shiftKey === true ||
      this.isHeld("Shift") ||
      this.isHeld("LShift") ||
      this.isHeld("RShift")
    );
  }

  private altGrDown(): boolean {
    return (
      this.held.has("SC138") ||
      this.modState.get("AltGr") === true ||
      this.osm.some((o) => o.mod === "AltGr" || o.mod === "RAlt")
    );
  }

  private ctrlDown(): boolean {
    if (this.altGrDown()) return this.held.has("SC11D");
    return (
      this.ev?.ctrlKey === true ||
      this.isHeld("Ctrl") ||
      this.isHeld("LCtrl") ||
      this.isHeld("RCtrl")
    );
  }

  private lAltDown(): boolean {
    return this.held.has("SC038");
  }

  private capsLocked(): boolean {
    // se o layout cuida da tecla Caps, o estado é o nosso; senão, o do sistema
    if (this.lay.keys.has("SC03A")) return this.capsOn;
    return this.ev?.capsLock === true;
  }

  private extendIsPressed(): boolean {
    for (const k of this.extKeys) if (this.held.has(k)) return true;
    return this.osm.some((o) => o.mod === "Extend");
  }

  private emit(a: EpklAction): void {
    this.out.push(a);
  }

  /** Teclas sem mapeamento seguem para o sistema (e encerram teclas mortas). */
  private nativeKey(sc: string): boolean {
    if (this.dkStack.length === 0) return false;
    const name = SC_KEY_NAME[sc];
    if (name !== undefined && DK_END_KEYS.has(name)) {
      this.dkStack = [];
      // o EPKL não manda Backspace/Delete/Esc que cancelam a tecla morta
      return name === "BackSpace" || name === "Del" || name === "Esc";
    }
    return false;
  }

  // ---------------------------------------------------------- modifiers

  private setModifierState(mod: string, down: boolean, sc: string): void {
    const sticky = new Set(
      this.lay.settings.stickyMods.map((m) =>
        checkModName(m, this.lay.hasAltGr),
      ),
    );
    if (down) {
      if (mod === "Extend") {
        this.extendDown();
        // Extend sticky: um toque sozinho vale para a próxima tecla
        if (sticky.has("Extend")) this.extTap = sc;
        return;
      }
      if (sticky.has(mod) && !this.extendIsPressed()) {
        this.shiftTap = sc;
        return;
      }
      this.setModState(mod, true);
    } else {
      if (mod === "Extend") {
        const tap = this.extTap === sc && !this.extendUsed;
        this.extTap = undefined;
        this.extMods.clear();
        this.extendUsed = false;
        if (tap) this.setOneShot("Extend");
        return;
      }
      if (this.shiftTap === sc && sticky.has(mod)) {
        // toque solto no Shift: vale para a próxima tecla (One-Shot)
        this.setOneShot(mod);
        this.shiftTap = undefined;
        return;
      }
      this.setModState(mod, false);
    }
  }

  private setModState(mod: string, on: boolean): void {
    if (mod === "Extend") {
      if (!on) {
        this.extMods.clear();
        this.extendUsed = false;
      }
      return;
    }
    if (mod === "CapsLock" && on) {
      this.capsOn = !this.capsOn;
      return;
    }
    this.modState.set(mod, on);
  }

  private setOneShot(mod: string): void {
    this.osm.push({ mod, until: this.now + this.lay.settings.stickyTime });
    if (this.osm.length > 3) this.osm.shift();
  }

  private osmClearAll(): void {
    this.osm = [];
  }

  private extendDown(): void {
    const s = this.lay.settings;
    let lvl = this.isPhysHeld(s.extendMod1) ? 2 : 1;
    lvl += this.isPhysHeld(s.extendMod2) ? 2 : 0;
    this.extLvl = lvl;
    this.extendUsed = false;
  }

  private isPhysHeld(mod: string): boolean {
    if (mod === "") return false;
    return (MOD_SC[mod] ?? []).some((s) => this.held.has(s));
  }

  // ----------------------------------------------------------- keypress

  private keyPressed(sc: string, def: KeyDef): boolean {
    if (this.extendIsPressed() && !this.extKeys.has(sc)) {
      this.osmClearAll();
      this.extendKeyPress(sc);
      return true;
    }
    if (def.ent2 < -1) {
      const handled = this.sendVkOrSc(def.ent1, def.ent2, sc);
      this.osmClearAll();
      return handled;
    }
    let state: number | "ent1" = 0;
    if (this.lay.hasAltGr && this.altGrDown()) {
      let sh = this.shiftDown() ? 1 : 0;
      if ((def.ent2 & 4) !== 0 && this.capsLocked()) sh = 1 - sh;
      state = 6 + sh;
    } else if (
      this.lAltDown() ||
      (!this.lay.hasAltGr && this.ev?.altKey === true)
    ) {
      return false; // atalho com Alt: segue para o sistema
    } else if (this.ctrlDown()) {
      state = 2;
      if (this.shiftDown()) {
        if (this.hasState(def, 3)) {
          state = 3;
        } else if (!this.hasState(def, 2)) {
          state = "ent1";
        }
      } else if (!this.hasState(def, 2)) {
        state = "ent1";
      }
    } else {
      state = this.capsState(def.ent2);
    }
    if (state === "ent1") {
      // Ctrl+tecla: atalho do sistema. Com o Ctrl físico o navegador já faz;
      // com Ctrl fixo (sticky) ou de Extend, manda o atalho daqui
      if (this.ev?.ctrlKey === true) return false;
      const m = /^VK([0-9A-F]{2})$/i.exec(def.ent1);
      const code = m ? Number.parseInt(m[1] ?? "0", 16) : 0;
      if (code < 0x30 || code > 0x5a) return false;
      this.emit({
        t: "key",
        name: String.fromCharCode(code).toLowerCase(),
        mods: `^${this.shiftDown() ? "+" : ""}`,
      });
      this.osmClearAll();
      return true;
    }
    if (this.modState.get("SwiSh") === true) state += 8;
    if (this.modState.get("FliCK") === true) state += 16;

    const se = def.states.get(state);
    if (se === undefined || se.pri === "") {
      this.osmClearAll();
      return true;
    }
    if (se.pri === -2) {
      this.sendVkOrSc(se.ent, -2, sc);
    } else if (typeof se.pri === "number" && se.pri > 0) {
      this.sendChar(se.pri);
    } else {
      const ent = se.ent === "" ? (def.states.get(0)?.ent ?? "") : se.ent;
      this.parseSend(`${String(se.pri)}${ent}`);
    }
    this.osmClearAll();
    return true;
  }

  private hasState(def: KeyDef, st: number): boolean {
    const s = def.states.get(st);
    return s !== undefined && s.pri !== "";
  }

  private capsState(cap: number): number {
    if (cap === 8) {
      let res = this.capsLocked() ? 8 : 0;
      if (this.shiftDown()) res++;
      return res;
    }
    let res = this.shiftDown() ? 1 : 0;
    if ((cap & 1) !== 0 && this.capsLocked()) res = 1 - res;
    return res;
  }

  /** Tecla mapeada como VK (-2) ou SC (-3): age como a tecla de destino. */
  private sendVkOrSc(target: string, kind: number, ownSc: string): boolean {
    let sc: string | undefined;
    let vk = "";
    if (kind === -3) {
      sc = target;
      if (sc === ownSc && this.dkStack.length === 0) {
        // mapeada como ela mesma: o sistema cuida (exceto em tecla morta)
        const name = SC_KEY_NAME[sc];
        if (name === undefined || name === "Space") {
          return sc === "SC039" ? this.spaceOrNative() : false;
        }
        return false;
      }
    } else {
      vk = target.toUpperCase();
      sc = this.lay.klm.vkToSc.get(vk);
    }
    const special =
      (vk !== "" ? VK_SPECIAL[vk] : undefined) ??
      (sc !== undefined ? SC_KEY_NAME[sc] : undefined);
    if (special !== undefined && special !== "Space") {
      this.sendKeyName(special, this.ctrlDown() ? "^" : "", 1);
      return true;
    }
    const chars = sc !== undefined ? US_CHARS[sc] : undefined;
    if (!chars) return false;
    let shifted = this.shiftDown();
    if (/^[a-z]$/.test(chars[0]) && this.capsLocked()) shifted = !shifted;
    if (this.ctrlDown() || this.lAltDown()) return false;
    this.sendChar((shifted ? chars[1] : chars[0]).codePointAt(0) ?? 32);
    return true;
  }

  private spaceOrNative(): boolean {
    if (this.dkStack.length === 0) return false;
    this.sendChar(32);
    return true;
  }

  // -------------------------------------------------------------- extend

  private extendKeyPress(sc: string): void {
    const lvl = this.extLvl;
    const ext = this.lay.extend.get(sc)?.[lvl];
    if (ext === undefined || ext.entry === "" || ext.entry === "--") return;
    const xVal = ext.entry;
    const mod = /^([LR]?(?:Shift|Alt|Ctrl|Win))$/i.exec(xVal);
    if (mod) {
      this.extMods.set(sc, mod[1] ?? "");
      this.extendUsed = true;
      return;
    }
    this.extLvl = this.lay.extReturnTo[lvl - 1] ?? 1;
    if (!this.parseSend(xVal)) {
      if (xVal.toLowerCase() === "backspace") this.lastKeysPop();
      let pref = "";
      for (const [k, m] of this.extMods) {
        if (this.held.has(k)) pref += MOD_PREFIX[m] ?? "";
      }
      if (this.ctrlDown() && !pref.includes("^")) pref += "^";
      if (this.shiftDown() && !pref.includes("+")) pref += "+";
      const m = /^(\S+)(?:\s+(\d+))?/.exec(xVal);
      const count = m?.[2] !== undefined ? Number.parseInt(m[2], 10) : 1;
      this.sendKeyName(m?.[1] ?? xVal, pref, count);
    }
    for (const k of [...this.extMods.keys()]) {
      if (!this.held.has(k)) this.extMods.delete(k);
    }
    this.extendUsed = true;
  }

  /** Uma tecla por nome do AHK, com modificadores (^+!#). */
  private sendKeyName(rawName: string, mods: string, count: number): void {
    const name = KEY_ALIASES[rawName.toLowerCase()] ?? rawName;
    if (this.dkStack.length > 0 && DK_END_KEYS.has(name)) {
      this.dkStack = [];
      if (name === "BackSpace" || name === "Del" || name === "Esc") return;
    }
    for (let i = 0; i < Math.max(1, count); i++) {
      switch (name) {
        case "BackSpace":
          if (mods.includes("^")) {
            this.lastKeysNull();
            this.emit({ t: "bs", word: true });
          } else {
            this.lastKeysPop();
            this.emit({ t: "bs" });
          }
          break;
        case "Enter":
          this.lastKeysNull();
          this.emit({ t: "enter", shift: mods.includes("+") });
          break;
        case "Tab":
          this.lastKeysNull();
          this.emit({ t: "tab" });
          break;
        case "Space":
          this.sendChar(32);
          break;
        case "CapsLock":
          this.capsOn = !this.capsOn;
          break;
        default:
          if (Array.from(name).length === 1 && !/[\^!#]/.test(mods)) {
            const ch = mods.includes("+") ? name.toUpperCase() : name;
            this.emitText(ch, true);
          } else {
            if (name === "Esc" || name === "Del") this.lastKeysNull();
            this.emit({ t: "key", name, mods });
          }
      }
    }
  }

  // ---------------------------------------------------------------- send

  /** pkl_Send: um caractere pelo código, passando pelas teclas mortas. */
  private sendChar(ch: number): void {
    if (this.dkStack.length > 0) {
      this.releaseDk(ch);
      return;
    }
    if (ch === 9) {
      this.lastKeysNull();
      this.emit({ t: "tab" });
      return;
    }
    if (ch > 0 && ch < 32) return; // Ctrl+letra
    const s = String.fromCodePoint(ch);
    this.pushText(s);
    this.lastKeysPush(s);
  }

  /** Texto enviado pelo EPKL ({Text}); o 1º caractere solta tecla morta. */
  private emitText(s: string, track = false): void {
    if (s === "") return;
    const chars = Array.from(s);
    if (this.dkStack.length > 0) {
      const first = chars.shift() ?? "";
      this.releaseDk(first.codePointAt(0) ?? 0);
    }
    for (const c of chars) {
      if (c === "\n") {
        this.emit({ t: "enter" });
      } else if (c === "\t") {
        this.emit({ t: "tab" });
      } else if (c === "\b") {
        this.emit({ t: "bs" });
      } else {
        this.pushText(c);
      }
    }
    if (track && chars.length === 1) this.lastKeysPush(chars[0] ?? "");
    else if (!track) this.lastKeysNull();
  }

  private pushText(s: string): void {
    const last = this.out[this.out.length - 1];
    if (last?.t === "text") last.s += s;
    else this.emit({ t: "text", s });
  }

  /** pkl_ParseSend. Retorna false se a entrada não tem prefixo. */
  parseSend(entry: string): boolean {
    const psp = entry.slice(0, 1);
    if (!isPrefix(psp) || entry.length < 2) return false;
    const enty = entry.slice(1);
    switch (psp) {
      case "%":
      case "→":
      case "$":
      case "§":
        this.emitText(enty);
        break;
      case "*":
      case "α":
        this.lastKeysNull();
        if (enty === "{CapsLock}") this.capsOn = !this.capsOn;
        else this.runAhk(enty, false);
        break;
      case "=":
      case "β":
        this.lastKeysNull();
        if (enty === "{CapsLock}") this.capsOn = !this.capsOn;
        else this.runAhk(enty, true);
        break;
      case "~":
      case "†": {
        const cp = Number.parseInt(enty, 16);
        if (!Number.isNaN(cp)) this.emitText(String.fromCodePoint(cp));
        break;
      }
      case "@":
      case "Ð":
        this.deadKey(enty);
        break;
      case "&":
      case "¶":
        this.pwrString(enty);
        break;
      case "®":
        this.repeatKey(enty);
        break;
      case "©":
        this.composer(enty);
        break;
    }
    return true;
  }

  /** Sintaxe de Send do AutoHotkey, só no que importa para digitar texto. */
  private runAhk(src: string, blind: boolean): void {
    let s = src;
    const osms: string[] = [];
    s = s.replace(
      /\{([LR]?(?:Shift|Alt|Ctrl|Win)) OSM\}/gi,
      (_m, mod: string) => {
        osms.push(mod);
        return "";
      },
    );
    s = s.replace(/¢\[([^\]]*)\]¢/g, (_m, cmd: string) => {
      this.emit({ t: "key", name: `cmd:${cmd}` });
      return "";
    });
    let i = 0;
    let mods = "";
    let textMode = false;
    const chars = Array.from(s);
    while (i < chars.length) {
      const c = chars[i] ?? "";
      if (textMode) {
        this.emitText(c);
        i++;
        continue;
      }
      if ("^!+#".includes(c) && i + 1 < chars.length) {
        mods += c;
        i++;
        continue;
      }
      if (c === "{") {
        // {{} e {}} são chaves literais
        let close = chars.indexOf("}", i + 2);
        if (chars[i + 1] === "}" && chars[i + 2] === "}") close = i + 2;
        if (close < 0) {
          this.emitText(c);
          i++;
          continue;
        }
        const body = chars.slice(i + 1, close).join("");
        i = close + 1;
        const m = /^(\S+?)(?:\s+(\S+))?$/.exec(body.trim());
        const name = m?.[1] ?? body;
        const arg = m?.[2];
        if (/^(Text|Raw)$/i.test(name)) {
          textMode = true;
          continue;
        }
        if (/^Blind$/i.test(name)) continue;
        if (/^U\+[0-9a-f]+$/i.test(name)) {
          this.emitText(
            String.fromCodePoint(Number.parseInt(name.slice(2), 16)),
          );
          mods = "";
          continue;
        }
        if (arg !== undefined && /^(down|up|downr|downtemp)$/i.test(arg)) {
          mods = "";
          continue;
        }
        const count =
          arg !== undefined && /^\d+$/.test(arg) ? Number.parseInt(arg, 10) : 1;
        if (Array.from(name).length === 1) {
          if (/[\^!#]/.test(mods)) {
            this.emit({ t: "key", name, mods });
          } else {
            const ch = mods.includes("+") ? name.toUpperCase() : name;
            for (let k = 0; k < count; k++) {
              this.emitText(ch, true);
            }
          }
        } else {
          this.sendKeyName(
            name,
            mods + (blind && this.ctrlDown() ? "^" : ""),
            count,
          );
        }
        mods = "";
        continue;
      }
      if (/[\^!#]/.test(mods)) {
        this.emit({ t: "key", name: c, mods });
      } else if (c === "\n") {
        this.emit({ t: "enter" });
      } else {
        // no AHK, letra maiúscula sem {Text} sai com Shift
        this.emitText(mods.includes("+") ? c.toUpperCase() : c, true);
      }
      mods = "";
      i++;
    }
    for (const m of osms) {
      this.setOneShot(m.replace(/^[LR]/, "") === "Shift" ? "Shift" : m);
    }
  }

  // ----------------------------------------------------------- dead keys

  private dkName(code: string): string {
    return this.lay.dkNames.get(`@${code.toLowerCase()}`) ?? code;
  }

  /** DeadKeyValue: número (código do caractere), texto, ou 0. */
  deadKeyValue(dk: string, rChr: number | string): string | number {
    const id = `${dk}\u0000${rChr}`;
    const hit = this.dkCache.get(id);
    if (hit !== undefined) return hit;
    const stack = this.lay.dkStack;
    const sect = `dk_${dk}`;
    let val = "";
    if (typeof rChr === "string") {
      val = iniRead(stack, rChr, "", sect);
    } else {
      const chr = String.fromCodePoint(rChr);
      const upp = rChr > 64 && rChr < 91 ? "+" : "";
      const hex = rChr.toString(16).toUpperCase().padStart(4, "0");
      val =
        iniRead(stack, String(rChr), "", sect) ||
        iniRead(stack, `<${chr}>${upp}`, "", sect) ||
        iniRead(stack, `0x${hex}`, "", sect) ||
        iniRead(stack, `~${hex}`, "", sect);
    }
    val = deTag(val).ent;
    let out: string | number = 0;
    if (val === "" || val === "--" || val === "-1") {
      out = 0;
    } else if (/^\d+$/.test(val)) {
      out = Number.parseInt(val, 10);
    } else if (/^0x[0-9a-f]+$/i.test(val)) {
      out = Number.parseInt(val.slice(2), 16);
    } else {
      out = val;
    }
    this.dkCache.set(id, out);
    return out;
  }

  private deadKey(code: string): void {
    const dk = this.dkName(code);
    const base1 = this.deadKeyValue(dk, "base1");
    const base2 = this.deadKeyValue(dk, "base2");
    const top = this.dkStack[this.dkStack.length - 1];
    if (top === dk) {
      // a mesma tecla morta duas vezes solta o caractere base
      this.dkStack.pop();
      const b = typeof base2 === "number" && base2 > 0 ? base2 : base1;
      if (typeof b === "number" && b > 0) this.sendChar(b);
      return;
    }
    this.dkStack.push(dk);
  }

  private releaseDk(rChr: number): void {
    const dk = this.dkStack.pop();
    if (dk === undefined) return;
    const ent = this.deadKeyValue(dk, rChr);
    if (typeof ent === "string") {
      this.dkStack = [];
      if (!this.parseSend(ent)) this.emitText(ent);
      return;
    }
    if (ent > 0) {
      this.sendChar(ent);
      return;
    }
    // sem combinação: sai o caractere da tecla morta e depois a tecla
    const base = this.deadKeyValue(dk, "base1");
    this.dkStack = [];
    if (typeof base === "number" && base > 0) this.sendChar(base);
    this.sendChar(rChr);
  }

  // ------------------------------------------------------- compose/repeat

  private lastKeysPush(c: string): void {
    this.lastKeys.push(c);
    this.lastKeys.shift();
  }

  private lastKeysPop(): void {
    this.lastKeys.pop();
    this.lastKeys.unshift("");
  }

  private lastKeysNull(): void {
    this.lastKeys = Array.from({ length: BUF }, () => "");
  }

  private repeatKey(num: string): void {
    const lky = this.lastKeys[this.lastKeys.length - 1] ?? "";
    if (lky === "") {
      this.osmClearAll();
      return;
    }
    const n = num === "®" ? 1 : Number.parseInt(num, 16) || 1;
    for (let i = 0; i < n; i++) {
      this.emitText(lky, true);
    }
  }

  private static hexKey(c: string): string {
    const cp = c === "" ? 0 : (c.codePointAt(0) ?? 0);
    return `u${cp > 0x10000 ? cp.toString(16) : cp.toString(16).padStart(4, "0")}`;
  }

  private composeTable(sct: string): Map<number, Map<string, string>> {
    const hit = this.cmpCache.get(sct);
    if (hit) return hit;
    const byLen = new Map<number, Map<string, string>>();
    for (const file of this.lay.cmpStack) {
      for (const row of iniSect(file, `compose_${sct}`)) {
        const kv = keyVal(row);
        if (!kv) continue;
        let key = kv.key;
        let kyt: string | undefined;
        if (!/^U[0-9a-f]{4}/i.test(key)) {
          const cs = Array.from(key);
          const kys = cs.map((c) => EpklRuntime.hexKey(c)).join("_");
          const up = cs
            .map((c, i) => EpklRuntime.hexKey(i === 0 ? c.toUpperCase() : c))
            .join("_");
          key = kys;
          kyt = up === kys ? undefined : up;
        } else {
          key = key.toLowerCase();
        }
        const len = (key.match(/u/g) ?? []).length;
        const map = byLen.get(len) ?? new Map<string, string>();
        map.set(key, kv.val);
        if (kyt !== undefined && !map.has(kyt)) map.set(kyt, kv.val);
        byLen.set(len, map);
      }
    }
    this.cmpCache.set(sct, byLen);
    return byLen;
  }

  private composer(name: string): void {
    const raw = iniCSVs(this.lay.cmpStack, name, "", "compose-tables");
    if (raw.length === 0) return;
    const tables = raw.map((t) => {
      const sendBs = t.startsWith("+") ? 0 : 1;
      const sct = t.replace(/^\+/, "");
      this.cmpSendBs.set(sct, sendBs);
      return sct;
    });
    const chs = this.lastKeys.join("");
    const segs = this.lastKeys.map((c) => EpklRuntime.hexKey(c));
    // U+#### digitado: vira o caractere
    const um = /U([0-9a-fA-F]{4,5})$/.exec(chs);
    if (um?.[1] !== undefined) {
      const ch = String.fromCodePoint(Number.parseInt(um[1], 16));
      this.emit({ t: "bs", n: um[1].length + 1 });
      this.pushText(ch);
      this.lastKeysPush(ch);
      return;
    }
    for (let len = BUF; len >= 1; len--) {
      const key = segs.slice(-len).join("_");
      for (const sct of tables) {
        const val = this.composeTable(sct).get(len)?.get(key);
        if (val === undefined) continue;
        const bsp = len * (this.cmpSendBs.get(sct) ?? 1);
        if (bsp > 0) this.emit({ t: "bs", n: bsp });
        if (!this.parseSend(val)) {
          const ent = strEsc(val);
          const saved = this.dkStack;
          this.dkStack = [];
          this.emitText(ent);
          this.dkStack = saved;
          if (Array.from(ent).length === 1) this.lastKeysPush(ent);
          else this.lastKeysNull();
        }
        return;
      }
    }
    if (this.lay.settings.coDeKeys.includes(name)) this.deadKey("co0");
  }

  // --------------------------------------------------------- powerstring

  private pwrString(name: string): void {
    if (!this.strDic) {
      this.strDic = new Map();
      const f: IniFile | undefined = this.lay.strFile;
      for (const row of iniSect(f, "strings")) {
        const kv = keyVal(row);
        if (!kv) continue;
        const val = strEsc(kv.val.replace(/^['"]|['"]$/g, ""));
        this.strDic.set(kv.key.toLowerCase(), deTag(val).ent);
      }
    }
    let s = this.strDic.get(name.toLowerCase());
    if (s === undefined) return;
    if (this.parseSend(s)) return;
    const ml = /^<Multiline>\s*(\d+)/.exec(s);
    if (ml?.[1] !== undefined) {
      let all = "";
      const n = Number.parseInt(ml[1], 10);
      for (let i = 1; i <= n; i++) {
        all +=
          this.strDic.get(
            `${name}-${String(i).padStart(2, "0")}`.toLowerCase(),
          ) ?? "";
      }
      s = all;
    }
    this.emitText(s);
  }
}

const SC_TO_CODE_REV: Record<string, string> = Object.fromEntries(
  Object.entries(SC_TO_CODE).map(([sc, code]) => [code, sc]),
);

/** Nome AHK de teclas que não escrevem caracteres. */
const SC_KEY_NAME: Record<string, string> = {
  SC00E: "BackSpace",
  SC00F: "Tab",
  SC01C: "Enter",
  SC001: "Esc",
  SC039: "Space",
  SC153: "Del",
  SC152: "Ins",
  SC147: "Home",
  SC14F: "End",
  SC149: "PgUp",
  SC151: "PgDn",
  SC14B: "Left",
  SC14D: "Right",
  SC148: "Up",
  SC150: "Down",
  SC03B: "F1",
  SC03C: "F2",
  SC03D: "F3",
  SC03E: "F4",
  SC03F: "F5",
  SC040: "F6",
  SC041: "F7",
  SC042: "F8",
  SC043: "F9",
  SC044: "F10",
  SC057: "F11",
  SC058: "F12",
  SC03A: "CapsLock",
};
