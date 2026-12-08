// Flow State: usage tips (light bulb in the left rail) and the session
// timer on the right, with a break reminder.
import {
  createSignal,
  For,
  JSXElement,
  onCleanup,
  onMount,
  Show,
} from "solid-js";

import { getButtonClasses } from "../../common/Button";
import { showNoticeNotification } from "../../../states/notifications";
import { isFocusMode } from "../../../states/test";
import { cn } from "../../../utils/cn";

/** Same look as Button variant="text". */
export const TEXT_BUTTON = getButtonClasses({ variant: "text", active: false });

const TIPS: [string, string][] = [
  ["digitar", "cada tecla vale um caractere; a palavra avança sozinha"],
  ["tecla errada no espaço", "conta erro, aparece em vermelho e pula para a próxima palavra"],
  ["↵ enter", "conclui o parágrafo no fim; antes do fim, encerra ali"],
  ["shift + enter", "pula o parágrafo"],
  ["tab", "recomeça o parágrafo (no início, volta ao anterior)"],
  ["backspace no início", "volta ao parágrafo anterior"],
  ["← →", "folheiam o livro página a página"],
  ["roda do mouse", "percorre a página livremente"],
  ["relógio (à direita)", "tempo digitando na sessão; clique para ajustar o aviso de pausa"],
];

const panelStyle = {
  position: "fixed",
  "z-index": "50",
  background: "var(--bg-color)",
  border: "1px solid var(--sub-alt-color)",
  "border-radius": "0.6rem",
  padding: "1rem 1.2rem",
  "box-shadow": "0 0.5rem 2rem rgba(0,0,0,0.35)",
  "font-size": "0.85rem",
} as const;

/** Floating panel closed by a click outside it. */
function useOutsideClose(
  open: () => boolean,
  close: () => void,
  inside: () => (HTMLElement | undefined)[],
): void {
  const onDown = (e: MouseEvent): void => {
    if (!open()) return;
    const t = e.target as Node;
    if (inside().some((el) => el?.contains(t))) return;
    close();
  };
  document.addEventListener("mousedown", onDown);
  onCleanup(() => document.removeEventListener("mousedown", onDown));
}

export function TipsButton(props: { class: string }): JSXElement {
  const [open, setOpen] = createSignal(false);
  let btn: HTMLButtonElement | undefined;
  let panel: HTMLDivElement | undefined;
  useOutsideClose(open, () => setOpen(false), () => [btn, panel]);
  return (
    <>
      <button
        ref={(el) => (btn = el)}
        type="button"
        class={cn(TEXT_BUTTON, props.class, {
          "[--themable-button-text:var(--main-color)]": open(),
        })}
        aria-label="dicas"
        onClick={() => setOpen(!open())}
      >
        <i class="fas fa-fw fa-lightbulb" />
      </button>
      <Show when={open()}>
        <div
          ref={(el) => (panel = el)}
          style={{
            ...panelStyle,
            left: "4.5rem",
            top: "50%",
            transform: "translateY(-50%)",
            width: "min(36rem, 80vw)",
          }}
        >
          <div class="text-main" style={{ "margin-bottom": "0.6rem" }}>
            <i class="fas fa-lightbulb" /> como usar
          </div>
          <For each={TIPS}>
            {([k, v]) => (
              <div style={{ display: "flex", gap: "0.8rem", margin: "0.35rem 0" }}>
                <span class="text-text" style={{ "min-width": "9.5rem" }}>
                  {k}
                </span>
                <span class="text-sub">{v}</span>
              </div>
            )}
          </For>
        </div>
      </Show>
    </>
  );
}

const LS_KEY = "flowstate.breakTimer";
type TimerSettings = { workMin: number; breakMin: number };
function loadSettings(): TimerSettings {
  try {
    const v = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Partial<TimerSettings>;
    return {
      workMin: typeof v.workMin === "number" && v.workMin > 0 ? v.workMin : 45,
      breakMin: typeof v.breakMin === "number" && v.breakMin > 0 ? v.breakMin : 5,
    };
  } catch {
    return { workMin: 45, breakMin: 5 };
  }
}

/** A key within this time keeps the clock running. */
const ACTIVE_MS = 30_000;

function fmt(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const p = (n: number): string => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}

/**
 * Time spent typing in this session. Pauses of a few seconds still count;
 * a pause as long as the break resets it. At the limit, suggests a break.
 */
const [open, setOpen] = createSignal(false);
/** Opens the break settings (also from the left rail). */
export function toggleTimerSettings(): void {
  setOpen(!open());
}

export function SessionTimer(): JSXElement {
  const [settings, setSettings] = createSignal(loadSettings());
  const [secs, setSecs] = createSignal(0);
  const [alerted, setAlerted] = createSignal(false);
  let lastKey = 0;
  let box: HTMLDivElement | undefined;
  let panel: HTMLDivElement | undefined;
  useOutsideClose(
    open,
    () => setOpen(false),
    () => [box, panel, document.getElementById("fs-timer-settings-btn") ?? undefined],
  );

  const save = (s: TimerSettings): void => {
    setSettings(s);
    localStorage.setItem(LS_KEY, JSON.stringify(s));
    if (secs() < s.workMin * 60) setAlerted(false);
  };

  onMount(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const now = Date.now();
      // back from a real break: a fresh start
      if (lastKey > 0 && now - lastKey >= settings().breakMin * 60_000) {
        setSecs(0);
        setAlerted(false);
      }
      lastKey = now;
    };
    document.addEventListener("keydown", onKey, true);
    const tick = setInterval(() => {
      if (lastKey === 0 || Date.now() - lastKey > ACTIVE_MS) return;
      setSecs(secs() + 1);
      if (!alerted() && secs() >= settings().workMin * 60) {
        setAlerted(true);
        showNoticeNotification(
          `Você está digitando há ${settings().workMin} min. Que tal uma pausa de ${settings().breakMin} min? Levante, alongue as mãos e descanse os olhos.`,
          { important: true, customTitle: "hora da pausa", durationMs: 0 },
        );
      }
    }, 1000);
    onCleanup(() => {
      document.removeEventListener("keydown", onKey, true);
      clearInterval(tick);
    });
  });

  const numInput = (
    label: string,
    value: () => number,
    set: (n: number) => void,
  ): JSXElement => (
    <label style={{ display: "flex", "align-items": "center", gap: "0.6rem", margin: "0.4rem 0" }}>
      <span class="text-sub" style={{ "min-width": "8rem" }}>
        {label}
      </span>
      <input
        type="number"
        min="1"
        max="600"
        value={value()}
        style={{ width: "4.5rem" }}
        onChange={(e) => {
          const n = Math.round(Number(e.currentTarget.value));
          if (n > 0) set(n);
        }}
      />
      <span class="text-sub">min</span>
    </label>
  );

  return (
    <div
      ref={(el) => (box = el)}
      class={cn({ "opacity-(--nav-focus-opacity)": isFocusMode() && !alerted() })}
      style={{
        position: "fixed",
        right: "1.5rem",
        top: "50%",
        transform: "translateY(-50%)",
        "z-index": "5",
        display: "flex",
        "flex-direction": "column",
        "align-items": "center",
        gap: "0.3rem",
      }}
    >
      <button
        type="button"
        class={cn(TEXT_BUTTON, {
          "[--themable-button-text:var(--error-color)]": alerted(),
        })}
        style={{ display: "flex", "flex-direction": "column", "align-items": "center", gap: "0.3rem" }}
        aria-label="tempo digitando nesta sessão"
        data-balloon-pos="left"
        onClick={() => setOpen(!open())}
      >
        <i class="fas fa-fw fa-clock" />
        <span style={{ "font-size": "0.8rem", "font-variant-numeric": "tabular-nums" }}>
          {fmt(secs())}
        </span>
      </button>
      <Show when={open()}>
        <div
          ref={(el) => (panel = el)}
          style={{ ...panelStyle, right: "4.5rem", top: "50%", transform: "translateY(-50%)" }}
        >
          <div class="text-main" style={{ "margin-bottom": "0.4rem" }}>
            <i class="fas fa-clock" /> pausas
          </div>
          <div class="text-sub" style={{ margin: "0.4rem 0 0.3rem" }}>
            avisar depois de
          </div>
          <div style={{ display: "flex", gap: "0.35rem", "flex-wrap": "wrap", "max-width": "18rem" }}>
            <For each={[15, 30, 45, 60, 75, 90]}>
              {(m) => (
                <button
                  type="button"
                  class={getButtonClasses({
                    variant: "button",
                    active: settings().workMin === m,
                  })}
                  style={{ padding: "0.3rem 0.6rem", "font-size": "0.8rem" }}
                  onClick={() => save({ ...settings(), workMin: m })}
                >
                  {m}
                </button>
              )}
            </For>
          </div>
          {numInput(
            "personalizado",
            () => settings().workMin,
            (n) => save({ ...settings(), workMin: n }),
          )}
          {numInput(
            "pausa de",
            () => settings().breakMin,
            (n) => save({ ...settings(), breakMin: n }),
          )}
          <div class="text-sub" style={{ "font-size": "0.75rem", "margin-top": "0.5rem", "max-width": "18rem" }}>
            Parar por esse tempo zera o relógio. O padrão é 45 min de digitação e 5 min de pausa.
          </div>
          <button
            type="button"
            class={TEXT_BUTTON}
            style={{ "margin-top": "0.6rem", "font-size": "0.8rem" }}
            onClick={() => {
              setSecs(0);
              setAlerted(false);
            }}
          >
            <i class="fas fa-undo" /> zerar agora
          </button>
        </div>
      </Show>
    </div>
  );
}
