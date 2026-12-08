// Flow State: justified paragraphs without huge gaps. A line whose spaces
// would stretch more than MAX_EXTRA_EM is left aligned instead (its last
// word gets margin-right:auto through the data-fs-ragged attribute).

/** Extra space allowed per gap, in em of the text. */
const MAX_EXTRA_EM = 1.1;

const SELECTOR = "#words, [data-fs-par]";

let done = new WeakMap<HTMLElement, string>();

function fix(container: HTMLElement): void {
  const kids = Array.from(container.children) as HTMLElement[];
  // same words and width as last time: nothing to redo (typing a letter
  // does not change the width of a word)
  const sig = `${container.clientWidth}|${kids.length}|${kids[0]?.textContent ?? ""}|${kids[kids.length - 1]?.textContent ?? ""}`;
  if (done.get(container) === sig) return;
  done.set(container, sig);
  for (const k of kids) k.removeAttribute("data-fs-ragged");
  const cs = getComputedStyle(container);
  const em = parseFloat(cs.fontSize) || 16;
  const width =
    container.clientWidth -
    parseFloat(cs.paddingLeft) -
    parseFloat(cs.paddingRight);
  // group the visible, in-flow boxes by line
  const lines: HTMLElement[][] = [];
  let top = NaN;
  for (const k of kids) {
    if (k.offsetWidth === 0) continue;
    if (getComputedStyle(k).position === "absolute") continue;
    if (k.offsetTop !== top) {
      lines.push([]);
      top = k.offsetTop;
    }
    lines[lines.length - 1]?.push(k);
  }
  // the last line is already left aligned
  for (const line of lines.slice(0, -1)) {
    if (line.length < 2) continue;
    let used = 0;
    for (const k of line) {
      const ks = getComputedStyle(k);
      used +=
        k.offsetWidth + parseFloat(ks.marginLeft) + parseFloat(ks.marginRight);
    }
    const extraPerGap = (width - used) / (line.length - 1);
    if (extraPerGap > MAX_EXTRA_EM * em) {
      line[line.length - 1]?.setAttribute("data-fs-ragged", "");
    }
  }
}

let queued = false;
export function fixRaggedLines(): void {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    for (const el of document.querySelectorAll<HTMLElement>(SELECTOR)) {
      fix(el);
    }
  });
}

let started = false;
/** Watches the page and keeps the long gaps out. */
export function startRaggedLines(): void {
  if (started) return;
  started = true;
  const style = document.createElement("style");
  style.textContent = "[data-fs-ragged]{margin-right:auto !important}";
  document.head.appendChild(style);
  new MutationObserver((records) => {
    // our own attribute changes are not childList: no loop
    if (records.some((r) => r.type === "childList")) fixRaggedLines();
  }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("resize", fixRaggedLines);
  // the font changes the widths once it loads
  void document.fonts.ready.then(() => {
    done = new WeakMap();
    fixRaggedLines();
  });
  fixRaggedLines();
}
