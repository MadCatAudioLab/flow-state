// Flow State: aplica no teste o que o motor EPKL decidiu para cada tecla.

import { getEpklRuntime, toEpklEvent } from "../../epkl/active";
import type { EpklAction } from "../../epkl/runtime";
import { getInputElement, getInputElementValue } from "../input-element";
import { onBeforeDelete } from "./before-delete";
import { onDelete } from "./delete";
import { emulateInsertText } from "./insert-text";
import { wordsHaveTab } from "../../test/engine/state";

/** Faz o mesmo que um Backspace (ou Ctrl+Backspace) de verdade no campo. */
export function emulateDelete(word: boolean, now: number): void {
  const inputType = word ? "deleteWordBackward" : "deleteContentBackward";
  const ev = new InputEvent("beforeinput", { inputType, cancelable: true });
  onBeforeDelete(ev);
  if (ev.defaultPrevented) return;
  const { realInputValue } = getInputElementValue();
  const next = word
    ? realInputValue.replace(/(\S+\s*|\s+)$/u, "")
    : Array.from(realInputValue).slice(0, -1).join("");
  getInputElement().value = next;
  onDelete(inputType, now);
}

const KEY_NAMES: Record<string, [string, string]> = {
  left: ["ArrowLeft", "ArrowLeft"],
  right: ["ArrowRight", "ArrowRight"],
  up: ["ArrowUp", "ArrowUp"],
  down: ["ArrowDown", "ArrowDown"],
  home: ["Home", "Home"],
  end: ["End", "End"],
  pgup: ["PageUp", "PageUp"],
  pgdn: ["PageDown", "PageDown"],
  esc: ["Escape", "Escape"],
  del: ["Delete", "Delete"],
  delete: ["Delete", "Delete"],
  ins: ["Insert", "Insert"],
  enter: ["Enter", "Enter"],
  backspace: ["Backspace", "Backspace"],
  tab: ["Tab", "Tab"],
};

let synthetic = false;

/**
 * Manda uma tecla sintética para o resto do Flow State (virar página, Enter
 * que conclui o parágrafo, Esc...). Retorna true se alguém a tratou.
 */
function sendSynthetic(name: string, mods: string): boolean {
  const k = KEY_NAMES[name.toLowerCase()];
  if (k === undefined) return false;
  const ev = new KeyboardEvent("keydown", {
    key: k[0],
    code: k[1],
    ctrlKey: mods.includes("^"),
    shiftKey: mods.includes("+"),
    altKey: mods.includes("!"),
    bubbles: true,
    cancelable: true,
  });
  synthetic = true;
  try {
    (document.activeElement ?? document.body).dispatchEvent(ev);
  } finally {
    synthetic = false;
  }
  return ev.defaultPrevented;
}

async function apply(actions: EpklAction[], now: number): Promise<void> {
  for (const a of actions) {
    switch (a.t) {
      case "text":
        for (const ch of a.s) await emulateInsertText({ data: ch, now });
        break;
      case "bs":
        for (let i = 0; i < (a.n ?? 1); i++) {
          if (!sendSynthetic("backspace", a.word === true ? "^" : "")) {
            emulateDelete(a.word === true, now);
          }
        }
        break;
      case "enter":
        if (!sendSynthetic("enter", a.shift === true ? "+" : "")) {
          await emulateInsertText({ data: "\n", now });
        }
        break;
      case "tab":
        if (!sendSynthetic("tab", "") && wordsHaveTab()) {
          await emulateInsertText({ data: "\t", now });
        }
        break;
      case "key":
        sendSynthetic(a.name, a.mods ?? "");
        break;
    }
  }
}

/**
 * Chamada no começo do keydown. Retorna true se o EPKL tratou a tecla
 * (o resto do keydown não deve rodar).
 */
export function epklKeydown(event: KeyboardEvent, now: number): boolean {
  if (synthetic) return false;
  const rt = getEpklRuntime();
  if (!rt) return false;
  const res = rt.keyDown(toEpklEvent(event));
  if (!res.handled) return false;
  event.preventDefault();
  void apply(res.actions, now);
  return true;
}

export function epklKeyup(event: KeyboardEvent, now: number): boolean {
  if (synthetic) return false;
  const rt = getEpklRuntime();
  if (!rt) return false;
  const res = rt.keyUp(toEpklEvent(event));
  if (res.actions.length > 0) void apply(res.actions, now);
  if (res.handled) event.preventDefault();
  return res.handled;
}
