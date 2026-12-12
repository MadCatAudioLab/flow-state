// Flow State: the book page around Monkeytype's words. Paragraphs already
// typed are shown above (wrong words in red, skipped ones faded), the next
// ones below, like the page of Flow State 2. ← → browse the pages.
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  JSXElement,
  onCleanup,
  onMount,
  Show,
} from "solid-js";

import * as Books from "../../../flowstate/books";
import { keepBookLineInView } from "./words-layout";
import { startRaggedLines } from "../../../flowstate/ragged";
import {
  getBookRound,
  isAwaitingEnter,
  isBookRoundActive,
  requestEndParagraph,
  setAwaitingEnter,
} from "../../../flowstate/round-state";
import { getConfig } from "../../../config/store";
import { finish, restartTest } from "../../../test/test-logic";
import {
  getActiveWordIndex,
  isTestActive,
  isTestFinished,
} from "../../../test/engine/state";
import * as TestWords from "../../../test/engine/test-words";
import { getCurrentInput } from "../../../test/engine/events/data";
import { showModal } from "../../../states/modals";
import { Button } from "../../common/Button";

type Ctx = {
  book: Books.BookMeta;
  paragraphs: string[];
  p: number;
  page: number;
  pages: number;
};

const P = Books.PARAGRAPHS_PER_PAGE;

function useBookCtx(): () => Ctx | undefined {
  return createMemo(() => {
    if (getConfig.mode !== "custom" || !isBookRoundActive()) return undefined;
    const round = getBookRound();
    if (round === null) return undefined;
    const book = Books.getBook(round.bookId);
    const paragraphs = Books.getLoadedParagraphs(round.bookId);
    if (!book || !paragraphs) return undefined;
    const p = round.start.p;
    return {
      book,
      paragraphs,
      p,
      page: Math.floor(p / P),
      pages: Math.max(1, Math.ceil(paragraphs.length / P)),
    };
  });
}

/** One paragraph of the page, colored like Flow State 2. */
function Paragraph(props: {
  ctx: Ctx;
  index: number;
  current?: boolean;
}): JSXElement {
  const text = (): string => props.ctx.paragraphs[props.index] ?? "";
  const done = (): boolean => props.index < props.ctx.book.pos.p;
  const skipped = (): boolean =>
    props.ctx.book.skipped?.includes(props.index) ?? false;
  const wrong = (): Set<number> =>
    new Set(props.ctx.book.marks?.[String(props.index)] ?? []);
  const stamp = () => Books.paragraphStamp(props.ctx.book, props.index);
  // laid out like the words being typed (same word boxes, gaps and
  // lines), so the whole page reads as one text
  return (
    <div
      data-fs-par
      style={{
        display: "flex",
        "flex-wrap": "wrap",
        "align-items": "center",
        "justify-content": "space-between",
        "margin-bottom": "0.5em",
        color: props.current
          ? "var(--main-color)"
          : skipped()
            ? Books.getSkippedColor()
            : done()
              ? "var(--text-color)"
              : "var(--sub-color)",
      }}
    >
      <For each={text().split(/\s+/).filter((w) => w !== "")}>
        {(w, i) => (
          <span
            style={{
              ...wordBoxStyle,
              ...(done() && !skipped() && wrong().has(i())
                ? {
                    color: "var(--error-color)",
                    "text-decoration": "underline",
                  }
                : {}),
            }}
          >
            {w}
          </span>
        )}
      </For>
      <Show when={done()}>
        <Show
          when={!skipped()}
          fallback={
            <span data-i18n style={stampStyle(Books.getSkippedColor())}>
              lido · pulado
            </span>
          }
        >
          <Show when={stamp()}>
            {(st) => (
              <span
                data-i18n
                style={stampStyle(
                  st().missed ? "var(--error-color)" : "var(--sub-color)",
                )}
              >
                {Math.round(st().wpm)} ppm
              </span>
            )}
          </Show>
        </Show>
      </Show>
      {/* justified: the filler keeps the last line to the left */}
      <span style={{ flex: "1 0 0" }} />
    </div>
  );
}

/** Same box as Monkeytype's .word: margin 0.25em 0.3em, line 1em. */
const wordBoxStyle = {
  display: "block",
  margin: "0.25em 0.3em",
  "padding-bottom": "0.1125em",
  "line-height": "1em",
  "white-space": "nowrap",
} as const;

function stampStyle(color: string): Record<string, string> {
  return {
    display: "inline-block",
    "margin-left": "0.3em",
    padding: "0 0.35em",
    border: `1px solid ${color}`,
    "border-radius": "0.25em",
    color,
    "font-size": "0.6em",
    "line-height": "1.4",
    "text-indent": "0",
    "white-space": "nowrap",
    "vertical-align": "middle",
    opacity: "0.85",
  };
}

const pageTextStyle = {};

/** Width of the typing area, for the page browser. */
function typingWidth(): number {
  return document.getElementById("typingTest")?.offsetWidth ?? 976;
}

/** Scrolls the window so the paragraph being typed is in the middle. */
export function centerTyping(): void {
  const el = document.getElementById("wordsWrapper");
  if (!el) return;
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  // fits: in the middle; taller than the window: its start at a quarter
  const offset = r.height < vh * 0.7 ? (vh - r.height) / 2 : vh * 0.25;
  window.scrollTo({ top: window.scrollY + r.top - offset, behavior: "instant" });
}

/** Width of the book column (the page browser uses the same). */
export const BOOK_COLUMN = "min(100%, 61rem)";

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n: number): string => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
}

/** Header + paragraphs of the page before the one being typed. */
export function BookPageAbove(): JSXElement {
  const ctx = useBookCtx();
  return (
    <Show when={ctx()}>
      {(c) => {
        const before = (): number[] => {
          const out: number[] = [];
          for (let i = c().page * P; i < c().p; i++) out.push(i);
          return out;
        };
        // a new paragraph: bring the text being typed to the middle
        onMount(centerTyping);
        createEffect(() => {
          before();
          requestAnimationFrame(centerTyping);
        });
        return (
          <div class="full-width" style={{ "margin-bottom": "0.5em" }}>
            <div
              class="text-sub"
              style={{
                // stays at the top while the page scrolls
                position: "fixed",
                top: "0",
                left: "50%",
                transform: "translateX(-50%)",
                width: BOOK_COLUMN,
                "box-sizing": "border-box",
                "padding-left": "0.6rem",
                "padding-right": "0.6rem",
                "z-index": "4",
                background: "var(--bg-color)",
                "padding-top": "1.6rem",
                "padding-bottom": "0.8rem",
                display: "flex",
                gap: "0.9em",
                "flex-wrap": "nowrap",
                "white-space": "nowrap",
                overflow: "hidden",
                "font-size": "0.45em",
                "margin-bottom": "0.6em",
              }}
            >
              <span
                class="text-main"
                style={{ overflow: "hidden", "text-overflow": "ellipsis", "min-width": "4em" }}
              >
                📖 <span data-i18n-skip>{c().book.title}</span>
              </span>
              <span>
                página {c().page + 1}/{c().pages} · parágrafo {c().p + 1}/
                {c().paragraphs.length} ·{" "}
                {Books.progressPercent(c().book).toFixed(1)}%
              </span>
              <span>
                ppm <span class="text-main">{Math.round(Books.netWpm(c().book.stats))}</span>
              </span>
              <span>
                precisão{" "}
                <span class="text-main">
                  {Books.accuracy(c().book.stats).toFixed(1)}%
                </span>
              </span>
              <span>tempo {formatTime(c().book.stats.ms)}</span>
            </div>
            <div id="fs-page-above" style={pageTextStyle}>
              <For each={before()}>
                {(i) => <Paragraph ctx={c()} index={i} />}
              </For>
            </div>
          </div>
        );
      }}
    </Show>
  );
}

/** Paragraphs of the page after the one being typed. */
export function BookPageBelow(): JSXElement {
  const ctx = useBookCtx();
  onMount(startRaggedLines);
  return (
    <Show when={ctx()}>
      {(c) => {
        const after = (): number[] => {
          const out: number[] = [];
          const end = Math.min(c().paragraphs.length, (c().page + 1) * P);
          for (let i = c().p + 1; i < end; i++) out.push(i);
          return out;
        };
        return (
          <div
            id="fs-page-below"
            class="full-width"
            style={{
              ...pageTextStyle,
              "padding-bottom": "30vh",
            }}
          >
            <style>
              {
                "#words{justify-content:space-between}" +
                  "#words::after{content:'';flex:1 0 0}" +
                  "#words .word:last-of-type{position:relative}" +
                  "#words .word:last-of-type::after{content:'↵';position:absolute;left:100%;top:0;margin-left:0.3em;color:var(--sub-color);opacity:0.5}" +
                  "html.fs-await-enter #words .word:last-of-type::after{color:var(--main-color);opacity:1;font-weight:bold;animation:fsAwaitEnter 1s ease-in-out infinite}" +
                  "@keyframes fsAwaitEnter{0%,100%{opacity:1}50%{opacity:0.35}}"
              }
            </style>
            <For each={after()}>{(i) => <Paragraph ctx={c()} index={i} />}</For>
          </div>
        );
      }}
    </Show>
  );
}

/** ← → open the book page by page; Esc or any other key goes back. */
export function BookBrowser(): JSXElement {
  const ctx = useBookCtx();
  const [viewPage, setViewPage] = createSignal<number | null>(null);

  const atParagraphStart = (): boolean =>
    getActiveWordIndex() === 0 && getCurrentInput() === "";
  /** On the last word, with all its letters typed: waiting for Enter. */
  const lastWordTyped = (): boolean => {
    if (!hasBookOnScreen() || !isTestActive()) return false;
    const last = TestWords.words.length - 1;
    const roundLast = (getBookRound()?.wordMap.length ?? 0) - 1;
    if (last < 0 || getActiveWordIndex() !== last) return false;
    if (getActiveWordIndex() < roundLast) return false;
    const w = TestWords.words.get(last);
    return w !== undefined && getCurrentInput().length >= w.text.length;
  };
  const refreshAwaiting = (): void => {
    requestAnimationFrame(() => setAwaitingEnter(lastWordTyped()));
  };
  createEffect(() => {
    isTestActive();
    isTestFinished();
    hasBookOnScreen();
    refreshAwaiting();
  });
  createEffect(() => {
    document.documentElement.classList.toggle(
      "fs-await-enter",
      isAwaitingEnter(),
    );
  });

  /** Typing while the page is scrolled away brings the text back. */
  const onTypeKey = (e: KeyboardEvent): void => {
    if (!hasBookOnScreen() || viewPage() !== null || e.ctrlKey || e.altKey) {
      return;
    }
    if (e.key.length !== 1 && e.key !== "Backspace" && e.key !== "Enter") {
      return;
    }
    const el = document.querySelector<HTMLElement>("#words .word.active");
    if (el) keepBookLineInView(el);
  };
  const stop = (e: KeyboardEvent): void => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  const onKey = (e: KeyboardEvent): void => {
    if (
      hasBookOnScreen() &&
      document.querySelector("dialog[open]") === null &&
      viewPage() === null
    ) {
      // Tab: restart the paragraph; at its very start, go back to the
      // previous one (like Flow State 2)
      if (e.key === "Tab" && !e.ctrlKey && !e.altKey) {
        stop(e);
        if (!isTestFinished() && atParagraphStart()) {
          void Books.goBackParagraph().then((ok) => {
            if (ok) void restartTest({ noAnim: true });
          });
        } else {
          void restartTest({ noAnim: true });
        }
        return;
      }
      // Enter (no Shift): closes the paragraph, the rest counts as missed
      if (
        e.key === "Enter" &&
        !e.shiftKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isTestFinished()
      ) {
        stop(e);
        if (lastWordTyped()) {
          // the paragraph is all typed: Enter completes it
          setAwaitingEnter(false);
          finish();
        } else if (!atParagraphStart()) {
          requestEndParagraph();
          finish({ type: "bailedOut" });
        }
        return;
      }
      // Backspace at the very start: back to the previous paragraph
      if (
        e.key === "Backspace" &&
        !isTestFinished() &&
        atParagraphStart()
      ) {
        stop(e);
        // right after closing it early with Enter: reopen where it stopped
        void Books.resumeClosedParagraph()
          .then(async (ok) => ok || Books.goBackParagraph())
          .then((ok) => {
            if (ok) void restartTest({ noAnim: true });
          });
        return;
      }
    }
    const c = ctx();
    if (!c) {
      setViewPage(null);
      return;
    }
    if (document.querySelector("dialog[open]") !== null) return;
    const open = viewPage();
    if (
      (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.metaKey
    ) {
      const cur = open ?? c.page;
      const next =
        e.key === "ArrowRight"
          ? Math.min(c.pages - 1, cur + 1)
          : Math.max(0, cur - 1);
      e.preventDefault();
      e.stopImmediatePropagation();
      setViewPage(next === c.page && open !== null ? null : next);
      return;
    }
    if (open !== null) {
      setViewPage(null);
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }
  };
  onMount(() => {
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", refreshAwaiting, true);
    window.addEventListener("input", refreshAwaiting, true);
    window.addEventListener("keydown", onTypeKey, true);
  });
  onCleanup(() => {
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("keyup", refreshAwaiting, true);
    window.removeEventListener("input", refreshAwaiting, true);
    window.removeEventListener("keydown", onTypeKey, true);
    document.documentElement.classList.remove("fs-await-enter");
  });

  return (
    <Show when={viewPage() !== null && ctx()}>
      {(c) => {
        const indexes = (): number[] => {
          const page = viewPage() ?? 0;
          const out: number[] = [];
          const end = Math.min(c().paragraphs.length, (page + 1) * P);
          for (let i = page * P; i < end; i++) out.push(i);
          return out;
        };
        return (
          <div
            style={{
              position: "fixed",
              inset: "0",
              "z-index": "1000",
              background: "var(--bg-color)",
              overflow: "auto",
              padding: `2rem max(2rem, calc((100vw - ${typingWidth()}px) / 2))`,
              "font-family": "var(--font)",
              "font-size": `${getConfig.fontSize}rem`,
            }}
            onClick={() => setViewPage(null)}
          >
            <div
              class="text-sub"
              style={{ "margin-bottom": "1.5em", "font-size": "0.5em" }}
            >
              📖 {c().book.title} · página {(viewPage() ?? 0) + 1} de{" "}
              {c().pages} · ← → folheia · Esc ou qualquer tecla volta ao ponto
              atual
            </div>
            <div>
              <For each={indexes()}>
                {(i) => (
                  <Paragraph ctx={c()} index={i} current={i === c().p} />
                )}
              </For>
            </div>
          </div>
        );
      }}
    </Show>
  );
}

/** A book round is loaded in the test. Reactive. */
export function hasBookOnScreen(): boolean {
  return getConfig.mode === "custom" && isBookRoundActive();
}

/** Shown instead of the typing test when no book is open. */
export function NoBook(): JSXElement {
  return (
    <Show when={!hasBookOnScreen()}>
      <div
        class="full-width text-sub"
        style={{
          display: "grid",
          "justify-items": "center",
          gap: "1.5rem",
          "margin-top": "18vh",
          "text-align": "center",
        }}
      >
        <div style={{ "font-size": "1.5rem" }}>
          Nenhum livro aberto. Importe um PDF ou TXT, ou continue um livro.
        </div>
        <Button
          variant="button"
          fa={{ icon: "fa-book", fixedWidth: true }}
          text="abrir livros"
          onClick={() => showModal("Books")}
        />
      </div>
    </Show>
  );
}
