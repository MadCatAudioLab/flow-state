// Flow State: aplica no teste o que o motor EPKL decidiu para cada tecla.

import {
  applyEpklActions,
  getEpklRuntime,
  toEpklEvent,
} from "../../epkl/active";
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

async function apply(actions: EpklAction[], now: number): Promise<void> {
  await applyEpklActions(actions, {
    text: async (ch) => emulateInsertText({ data: ch, now }),
    backspace: (word) => emulateDelete(word, now),
    enter: async () => emulateInsertText({ data: "\n", now }),
    tab: async () => {
      if (wordsHaveTab()) await emulateInsertText({ data: "\t", now });
    },
  });
}

/**
 * Chamada no começo do keydown. Retorna true se o EPKL tratou a tecla
 * (o resto do keydown não deve rodar).
 */
export function epklKeydown(event: KeyboardEvent, now: number): boolean {
  const rt = getEpklRuntime();
  if (!rt) return false;
  const res = rt.keyDown(toEpklEvent(event));
  if (!res.handled) return false;
  event.preventDefault();
  void apply(res.actions, now);
  return true;
}

export function epklKeyup(event: KeyboardEvent, now: number): boolean {
  const rt = getEpklRuntime();
  if (!rt) return false;
  const res = rt.keyUp(toEpklEvent(event));
  if (res.actions.length > 0) void apply(res.actions, now);
  if (res.handled) event.preventDefault();
  return res.handled;
}
