// Flow State: aplica as ações do motor EPKL num campo de texto (o teste rápido
// do editor), como o Windows faria: setas, Home/End, PgUp/PgDn, Delete,
// seleção com Shift, palavra com Ctrl, Ctrl+A/Z/Y/X/C/V.

import type { EpklAction } from "./runtime";

export type FieldState = { value: string; start: number; end: number };

const WORD = /[\p{L}\p{N}_]/u;

function lineStart(v: string, i: number): number {
  return v.lastIndexOf("\n", i - 1) + 1;
}
function lineEnd(v: string, i: number): number {
  const n = v.indexOf("\n", i);
  return n < 0 ? v.length : n;
}
function wordLeft(v: string, i: number): number {
  let j = i;
  while (j > 0 && !WORD.test(v[j - 1] ?? "")) j--;
  while (j > 0 && WORD.test(v[j - 1] ?? "")) j--;
  return j;
}
function wordRight(v: string, i: number): number {
  let j = i;
  while (j < v.length && WORD.test(v[j] ?? "")) j++;
  while (j < v.length && !WORD.test(v[j] ?? "")) j++;
  return j;
}
function vertical(v: string, i: number, lines: number): number {
  let pos = i;
  const col = i - lineStart(v, i);
  for (let n = 0; n < Math.abs(lines); n++) {
    if (lines < 0) {
      const ls = lineStart(v, pos);
      if (ls === 0) return 0;
      const prev = lineStart(v, ls - 1);
      pos = Math.min(prev + col, ls - 1);
    } else {
      const le = lineEnd(v, pos);
      if (le >= v.length) return v.length;
      pos = Math.min(le + 1 + col, lineEnd(v, le + 1));
    }
  }
  return pos;
}

export class FieldEditor {
  private undo: FieldState[] = [];
  private redo: FieldState[] = [];
  /** ponta fixa da seleção (a outra é o cursor) */
  private anchor: number | undefined;
  clipboard = "";

  /** Aplica as ações; retorna o novo estado. */
  apply(s0: FieldState, actions: EpklAction[]): FieldState {
    let s = { ...s0 };
    const caret = (): number => (this.anchor === s.start ? s.end : s.start);
    const save = (): void => {
      this.undo.push({ ...s });
      if (this.undo.length > 100) this.undo.shift();
      this.redo = [];
    };
    const insert = (t: string): void => {
      save();
      s = {
        value: s.value.slice(0, s.start) + t + s.value.slice(s.end),
        start: s.start + t.length,
        end: s.start + t.length,
      };
      this.anchor = undefined;
    };
    const move = (to: number, select: boolean): void => {
      const t = Math.max(0, Math.min(s.value.length, to));
      if (select) {
        const a = this.anchor ?? (s.start === s.end ? s.start : s.start);
        this.anchor = a;
        s = { ...s, start: Math.min(a, t), end: Math.max(a, t) };
      } else {
        this.anchor = undefined;
        s = { ...s, start: t, end: t };
      }
    };
    const del = (from: number, to: number): void => {
      if (from === to) return;
      save();
      s = {
        value: s.value.slice(0, from) + s.value.slice(to),
        start: from,
        end: from,
      };
      this.anchor = undefined;
    };
    for (const a of actions) {
      switch (a.t) {
        case "text":
          insert(a.s);
          break;
        case "enter":
          insert("\n");
          break;
        case "tab":
          insert("\t");
          break;
        case "bs":
          for (let i = 0; i < (a.n ?? 1); i++) {
            if (s.start !== s.end) {
              del(s.start, s.end);
            } else if (a.word === true) {
              del(wordLeft(s.value, s.start), s.start);
            } else {
              const before = Array.from(s.value.slice(0, s.start));
              const last = before.pop() ?? "";
              del(s.start - last.length, s.start);
            }
          }
          break;
        case "key": {
          const mods = a.mods ?? "";
          const sel = mods.includes("+");
          const ctrl = mods.includes("^");
          const c = caret();
          const n = a.name.toLowerCase();
          if (n === "left") {
            if (!sel && s.start !== s.end) move(s.start, false);
            else move(ctrl ? wordLeft(s.value, c) : c - 1, sel);
          } else if (n === "right") {
            if (!sel && s.start !== s.end) move(s.end, false);
            else move(ctrl ? wordRight(s.value, c) : c + 1, sel);
          } else if (n === "up") {
            move(vertical(s.value, c, -1), sel);
          } else if (n === "down") {
            move(vertical(s.value, c, 1), sel);
          } else if (n === "pgup") {
            move(vertical(s.value, c, -10), sel);
          } else if (n === "pgdn") {
            move(vertical(s.value, c, 10), sel);
          } else if (n === "home") {
            move(ctrl ? 0 : lineStart(s.value, c), sel);
          } else if (n === "end") {
            move(ctrl ? s.value.length : lineEnd(s.value, c), sel);
          } else if (n === "del" || n === "delete") {
            if (s.start !== s.end) {
              del(s.start, s.end);
            } else if (ctrl) {
              del(s.start, wordRight(s.value, s.start));
            } else {
              const ch = Array.from(s.value.slice(s.start))[0] ?? "";
              del(s.start, s.start + ch.length);
            }
          } else if (n === "esc") {
            move(c, false);
          } else if (ctrl && n === "a") {
            this.anchor = 0;
            s = { ...s, start: 0, end: s.value.length };
          } else if (ctrl && n === "z") {
            const u = this.undo.pop();
            if (u) {
              this.redo.push({ ...s });
              s = u;
            }
          } else if (ctrl && n === "y") {
            const r = this.redo.pop();
            if (r) {
              this.undo.push({ ...s });
              s = r;
            }
          } else if (ctrl && (n === "c" || n === "x")) {
            this.clipboard = s.value.slice(s.start, s.end);
            void navigator.clipboard?.writeText(this.clipboard).catch(() => {
              // sem permissão: fica só na memória do teste
            });
            if (n === "x") del(s.start, s.end);
          } else if (ctrl && n === "v") {
            insert(this.clipboard);
          }
          break;
        }
      }
    }
    return s;
  }

  /** Teclas que o editor entende (as outras: mídia, mouse, apps...). */
  static understands(a: EpklAction): boolean {
    if (a.t !== "key") return true;
    const n = a.name.toLowerCase();
    if (
      [
        "left",
        "right",
        "up",
        "down",
        "home",
        "end",
        "pgup",
        "pgdn",
        "del",
        "delete",
        "esc",
      ].includes(n)
    ) {
      return true;
    }
    return (
      (a.mods ?? "").includes("^") && ["a", "z", "y", "x", "c", "v"].includes(n)
    );
  }
}
