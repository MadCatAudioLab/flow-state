// Flow State: liga o motor EPKL à digitação. Quando "usar na digitação" está
// ligado no editor, as teclas do teste passam pelo EPKL antes de qualquer
// outra coisa.

import { createSignal } from "solid-js";
import { assetUrl } from "../utils/asset-url";
import { type CompiledLayout } from "./compile";
import { type EpklAction, EpklRuntime } from "./runtime";
import {
  type EpklBundle,
  type EpklProject,
  compileProject,
  isEpklActive,
  loadBundle,
  loadProject,
  saveProject,
  setEpklActive,
} from "./project";

export const BUNDLE_URL = (): string => assetUrl("/epkl/epkl-files.json");

let runtime: EpklRuntime | undefined;
const [getEpklOn, setEpklOn] = createSignal(false);
const [getEpklVersion, setEpklVersion] = createSignal(0);
export { getEpklOn, getEpklVersion };

/** O runtime ativo na digitação, se o EPKL estiver ligado e carregado. */
export function getEpklRuntime(): EpklRuntime | undefined {
  return getEpklOn() ? runtime : undefined;
}

export function useCompiled(lay: CompiledLayout): void {
  runtime = new EpklRuntime(lay);
  setEpklVersion((v) => v + 1);
}

export async function refreshEpkl(
  project?: EpklProject,
  bundle?: EpklBundle,
): Promise<void> {
  const on = isEpklActive();
  const p = project ?? loadProject();
  if (!on || !p) {
    setEpklOn(false);
    return;
  }
  const b = bundle ?? (await loadBundle(BUNDLE_URL()));
  useCompiled(compileProject(b, p));
  setEpklOn(true);
}

export async function setEpklTyping(
  on: boolean,
  project?: EpklProject,
  bundle?: EpklBundle,
): Promise<void> {
  setEpklActive(on);
  // guarda o projeto para que a digitação o encontre depois de recarregar
  if (on && project) saveProject(project);
  await refreshEpkl(project, bundle);
}

/** Converte um KeyboardEvent para o motor. */
export function toEpklEvent(
  e: KeyboardEvent,
): Parameters<EpklRuntime["keyDown"]>[0] {
  return {
    code: e.code,
    shiftKey: e.shiftKey,
    ctrlKey: e.ctrlKey,
    altKey: e.altKey,
    metaKey: e.metaKey,
    capsLock: e.getModifierState("CapsLock"),
    repeat: e.repeat,
    time: performance.now(),
  };
}

export type EpklSink = {
  text: (ch: string) => Promise<void> | void;
  backspace: (word: boolean) => Promise<void> | void;
  enter: (shift: boolean) => Promise<void> | void;
  tab: () => Promise<void> | void;
};

export async function applyEpklActions(
  actions: EpklAction[],
  sink: EpklSink,
): Promise<void> {
  for (const a of actions) {
    switch (a.t) {
      case "text":
        for (const ch of a.s) await sink.text(ch);
        break;
      case "bs":
        for (let i = 0; i < (a.n ?? 1); i++) {
          await sink.backspace(a.word === true);
        }
        break;
      case "enter":
        await sink.enter(a.shift === true);
        break;
      case "tab":
        await sink.tab();
        break;
      case "key":
        break;
    }
  }
}

// outra aba (ou o editor) mudou o projeto: recarrega
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === "fs-epkl-project" || e.key === "fs-epkl-active") {
      void refreshEpkl();
    }
  });
  window.addEventListener("blur", () => runtime?.reset());
  if (isEpklActive()) void refreshEpkl();
}
