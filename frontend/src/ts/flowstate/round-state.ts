// Flow State: the book round that is loaded in the custom text right now.
// Kept tiny (no imports from the engine) so the event log can read it.
import { createSignal } from "solid-js";
import { getCustomTextIndicator } from "../states/core";

/** Pauses longer than this between keys don't count as typing time. */
export const BOOK_IDLE_MS = 2000;

export type BookPos = { p: number; w: number };

export type BookRound = {
  bookId: string;
  label: string;
  start: BookPos;
  /** position of every word of the round, in order */
  wordMap: BookPos[];
  /** position right after the round */
  end: BookPos;
};

const [round, setRound] = createSignal<BookRound | null>(null);

export function setBookRound(r: BookRound | null): void {
  setRound(r);
  setSpaceErrors({});
}

/** Reactive. */
export function getBookRound(): BookRound | null {
  return round();
}

/** True while the custom text on screen is a book round. Reactive. */
export function isBookRoundActive(): boolean {
  const r = round();
  return r !== null && getCustomTextIndicator()?.name === r.label;
}

/** Enter asked to close the paragraph: what was not typed counts as missed. */
let endRequested = false;
export function requestEndParagraph(): void {
  endRequested = true;
}
export function consumeEndParagraphRequest(): boolean {
  const v = endRequested;
  endRequested = false;
  return v;
}

/**
 * The last word of the paragraph is typed: the paragraph waits for Enter
 * (the ↵ at its end lights up). Reactive.
 */
const [awaitingEnter, setAwaitingEnterSignal] = createSignal(false);
export function isAwaitingEnter(): boolean {
  return awaitingEnter();
}
export function setAwaitingEnter(v: boolean): void {
  setAwaitingEnterSignal(v);
}

/**
 * Wrong keys typed where the space between words should be, by word index
 * (AgileFingers style): shown in red in the gap after the word. Reactive.
 */
const [spaceErrors, setSpaceErrors] = createSignal<Record<number, string>>({});
export function getSpaceError(wordIndex: number): string | undefined {
  return spaceErrors()[wordIndex];
}
export function setSpaceError(wordIndex: number, char: string | null): void {
  const cur = spaceErrors();
  if (char === null) {
    if (!(wordIndex in cur)) return;
    const next = { ...cur };
    delete next[wordIndex];
    setSpaceErrors(next);
  } else {
    setSpaceErrors({ ...cur, [wordIndex]: char });
  }
}
