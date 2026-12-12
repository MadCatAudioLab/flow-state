// Flow State: editor visual de layouts do EPKL (EPiKaL Portable Keyboard
// Layout, de DreymaR). Escolha um layout do EPKL, arraste teclas, escreva o
// que cada tecla faz em cada camada e no Extend, teste digitando aqui ou no
// próprio Flow State, e baixe o EPKL completo com o layout já ativado.

import {
  For,
  JSXElement,
  Show,
  createMemo,
  createSignal,
  onCleanup,
  onMount,
} from "solid-js";

import type { FaSolidIcon } from "../../types/font-awesome";

import {
  BUNDLE_URL,
  getEpklOn,
  setEpklTyping,
  useCompiled,
} from "../../epkl/active";
import {
  type BoardKey,
  type Legend,
  boardKeys,
  extendLegend,
  stateLegend,
} from "../../epkl/board";
import {
  type Block,
  type Family,
  blockOf,
  groupLayouts,
} from "../../epkl/catalog";
import { type CompiledLayout, EpklFs } from "../../epkl/compile";
import {
  EPKL_RELEASES,
  EPKL_REPO,
  type ReleaseInfo,
  downloadConfigOnly,
  downloadFull,
  getLatestRelease,
  getMirrorInfo,
} from "../../epkl/download";
import {
  type EntryKind,
  buildEntry,
  entriesOf,
  entryKind,
  entryValue,
  setExtend,
  setKeyKind,
  setRawKey,
  setSetting,
  setStateEntry,
  stateColumn,
  swapExtend,
  swapKeys,
} from "../../epkl/edit";
import { iniRead } from "../../epkl/ini";
import { CODE_TO_SC, scToQwName } from "../../epkl/keys";
import {
  type PaletteGroup,
  type PaletteItem,
  type Target,
  type ModBehavior,
  applyPaletteItem,
  isStickyKey,
  modBehavior,
  paletteGroups,
  setModBehavior,
} from "../../epkl/palette";
import {
  type EpklBundle,
  type EpklProject,
  compileProject,
  loadBundle,
  clearProject,
  loadProject,
  projectFiles,
  projectFromBase,
  projectLayoutPath,
  saveProject,
} from "../../epkl/project";
import { type EpklAction, EpklRuntime } from "../../epkl/runtime";
import { FieldEditor } from "../../epkl/textedit";
import { getLang } from "../../flowstate/i18n";
import { cn } from "../../utils/cn";
import { Fa } from "../common/Fa";
import { H2 } from "../common/Headers";

/** Nome automático do layout ("Meu Colemak-DH" / "My Colemak-DH"). */
const myPrefix = (): string => (getLang() === "en" ? "My " : "Meu ");

const DEFAULT_BASE = "Colemak/Cmk-eD/Cmk-eD_ISO_CurlAngle";

const LAYERS: { state: number; label: string }[] = [
  { state: 0, label: "normal" },
  { state: 1, label: "Shift" },
  { state: 6, label: "AltGr" },
  { state: 7, label: "AltGr+Shift" },
];

const KIND_OPTIONS: { v: EntryKind; label: string }[] = [
  { v: "text", label: "letra ou texto" },
  { v: "dk", label: "tecla morta (acento)" },
  { v: "ahk", label: "atalho / comando (AHK)" },
  { v: "unicode", label: "código Unicode" },
  { v: "pwr", label: "PowerString" },
  { v: "compose", label: "Compose" },
  { v: "repeat", label: "repetir a última letra" },
  { v: "sys", label: "o que o Windows dá (##)" },
  { v: "none", label: "nada" },
  { v: "raw", label: "sintaxe EPKL livre" },
];

const EXT_PRESETS = [
  "BackSpace",
  "Del",
  "Enter",
  "Esc",
  "Tab",
  "Left",
  "Right",
  "Up",
  "Down",
  "Home",
  "End",
  "PgUp",
  "PgDn",
  "Shift",
  "Ctrl",
  "Alt",
  "¶CBS",
  "β^z",
  "β^x",
  "β^c",
  "β^v",
];

type Mode = { t: "layer"; state: number } | { t: "ext"; lvl: number };

function LayoutPicker(props: {
  blocks: Block[];
  current: string;
  applied: string;
  filter: string;
  onPick: (dir: string) => void;
}): JSXElement {
  const [tab, setTab] = createSignal<string>();
  const block = (): Block | undefined => {
    const id = tab() ?? blockOf(props.applied);
    return props.blocks.find((b) => b.id === id) ?? props.blocks[0];
  };
  const families = (): Family[] => {
    const q = props.filter.toLowerCase().trim();
    const fams = block()?.families ?? [];
    if (q === "") return fams;
    return fams.filter(
      (f) =>
        f.label.toLowerCase().includes(q) ||
        f.variants.some(
          (v) =>
            v.dir.toLowerCase().includes(q) || v.name.toLowerCase().includes(q),
        ),
    );
  };
  return (
    <div class="grid gap-2">
      <div class="flex flex-wrap gap-1 text-sm">
        <For each={props.blocks}>
          {(b) => (
            <button
              type="button"
              class={cn("rounded px-2 py-1", {
                "bg-main text-bg": block()?.id === b.id,
                "bg-sub-alt hover:text-text": block()?.id !== b.id,
              })}
              onClick={() => setTab(b.id)}
            >
              {b.label} ({b.families.length})
            </button>
          )}
        </For>
      </div>
      <div class="grid max-h-[19rem] gap-1 overflow-y-auto rounded bg-sub-alt p-2">
        <For
          each={families()}
          fallback={<div class="text-sm">nenhum layout com esse nome aqui</div>}
        >
          {(f) => (
            <div class="grid gap-1 border-b border-bg pb-1">
              <div class="text-sm text-text">{f.label}</div>
              <div class="flex flex-wrap gap-1">
                <For each={f.variants}>
                  {(v) => (
                    <button
                      type="button"
                      title={`${v.name} — ${v.dir}`}
                      class={cn("rounded px-2 py-0.5 text-xs", {
                        "bg-main text-bg": props.current === v.dir,
                        "outline outline-1 outline-main":
                          props.applied === v.dir && props.current !== v.dir,
                        "bg-bg hover:text-text": props.current !== v.dir,
                      })}
                      onClick={() => props.onPick(v.dir)}
                    >
                      {v.label}
                    </button>
                  )}
                </For>
              </div>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

const layerName = (m: Mode): string =>
  m.t === "ext"
    ? `Extend ${m.lvl}`
    : (LAYERS.find((l) => l.state === m.state)?.label ?? "normal");

function Palette(props: {
  groups: PaletteGroup[];
  selected: string | undefined;
  layerName: string;
  hint: string;
  onPick: (item: PaletteItem, e: PointerEvent) => void;
  onText: (t: string) => void;
}): JSXElement {
  const [tab, setTab] = createSignal("letras");
  const [text, setText] = createSignal("");
  const current = (): PaletteGroup | undefined =>
    props.groups.find((g) => g.id === tab()) ?? props.groups[0];
  return (
    <section class="grid gap-2 rounded-lg bg-sub-alt p-3">
      <div class="flex flex-wrap items-center gap-1 text-sm">
        <For each={props.groups}>
          {(g) => (
            <button
              type="button"
              class={cn("rounded px-2 py-1", {
                "bg-main text-bg": current()?.id === g.id,
                "hover:text-text": current()?.id !== g.id,
              })}
              onClick={() => setTab(g.id)}
            >
              {g.name}
            </button>
          )}
        </For>
      </div>
      <div class="flex flex-wrap gap-1">
        <For each={current()?.items ?? []}>
          {(item) => (
            <button
              type="button"
              title={item.title ?? item.label}
              class={cn(
                "min-w-[2.6rem] touch-none rounded-md bg-bg px-2 py-2 text-center text-text select-none hover:bg-main hover:text-bg",
                { "text-main": item.kind === "sticky" },
              )}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                props.onPick(item, e);
              }}
            >
              {item.label}
            </button>
          )}
        </For>
      </div>
      <form
        class="flex flex-wrap items-center gap-2 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          if (text() !== "") props.onText(text());
        }}
      >
        <input
          class="min-w-[12rem] grow rounded bg-bg px-2 py-1 text-text"
          placeholder="ou escreva um texto (vários caracteres, emoji, kaomoji…)"
          value={text()}
          onInput={(e) => setText(e.currentTarget.value)}
        />
        <button
          type="submit"
          class="rounded bg-bg px-3 py-1 hover:bg-main hover:text-bg"
        >
          pôr na tecla
        </button>
      </form>
      <div class="text-sm">
        {props.hint !== ""
          ? props.hint
          : props.selected !== undefined
            ? `clique num item para pôr em ${props.selected} (camada ${props.layerName}), ou arraste o item até qualquer tecla`
            : `escolha uma tecla no teclado e clique num item, ou arraste o item até a tecla (camada ${props.layerName})`}
      </div>
    </section>
  );
}

export function EpklPage(): JSXElement {
  const [bundle, setBundle] = createSignal<EpklBundle>();
  const [error, setError] = createSignal("");
  const [project, setProject] = createSignal<EpklProject>();
  const [undo, setUndo] = createSignal<string[]>([]);
  const [mode, setMode] = createSignal<Mode>({ t: "layer", state: 0 });
  const [dragWhole, setDragWhole] = createSignal(true);
  const [selected, setSelected] = createSignal<string>();
  const [pressed, setPressed] = createSignal<Set<string>>(new Set());
  const [filter, setFilter] = createSignal("");
  const [status, setStatus] = createSignal("");
  const [release, setRelease] = createSignal<ReleaseInfo>();
  const [tryText, setTryText] = createSignal("");
  const [dragFrom, setDragFrom] = createSignal<string>();
  // arrastar com mouse ou toque (pointer events, não o drag-and-drop do HTML)
  let dragStart: { x: number; y: number } | undefined;
  let dragMoved = false;
  const [dragItem, setDragItem] = createSignal<PaletteItem>();
  const [ghost, setGhost] = createSignal<{ x: number; y: number }>();
  const [hint, setHint] = createSignal("");
  const onDragMove = (e: PointerEvent): void => {
    if (dragStart === undefined) return;
    if (dragFrom() === undefined && dragItem() === undefined) return;
    if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 6) {
      dragMoved = true;
    }
    if (dragItem() !== undefined && dragMoved) {
      setGhost({ x: e.clientX, y: e.clientY });
    }
  };
  const usePaletteItem = (sc: string | undefined, item: PaletteItem): void => {
    if (sc === undefined) {
      setHint(
        "escolha uma tecla no teclado (clique nela) ou arraste o item até ela",
      );
      return;
    }
    const m = mode();
    const target: Target =
      m.t === "ext" ? { t: "ext", lvl: m.lvl } : { t: "layer", state: m.state };
    const qw = qwOf(sc);
    let msg = "";
    edit((n, lay) => {
      msg = applyPaletteItem(n, lay, qw, target, item);
    });
    setHint(msg);
    setSelected(sc);
  };
  const onDragUp = (e: PointerEvent): void => {
    const item = dragItem();
    if (item !== undefined) {
      setDragItem(undefined);
      setGhost(undefined);
      const moved = dragMoved;
      dragStart = undefined;
      if (!moved) {
        usePaletteItem(selected(), item);
        return;
      }
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const to = el?.closest<HTMLElement>("[data-sc]")?.dataset["sc"];
      if (to !== undefined) usePaletteItem(to, item);
      return;
    }
    const from = dragFrom();
    setDragFrom(undefined);
    dragStart = undefined;
    if (from === undefined || !dragMoved) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const to = el?.closest<HTMLElement>("[data-sc]")?.dataset["sc"];
    if (to === undefined || to === from) return;
    const m = mode();
    const a = qwOf(from);
    const b = qwOf(to);
    if (m.t === "ext") {
      // no Extend, troca as funções das duas teclas nessa camada
      edit((n, lay) =>
        swapExtend(n, lay, { sc: from, qw: a }, { sc: to, qw: b }, m.lvl),
      );
      setSelected(to);
      return;
    }
    const layer = dragWhole() ? undefined : m.state;
    edit((n, lay) => swapKeys(n, lay, a, b, layer));
    setSelected(to);
  };
  window.addEventListener("pointermove", onDragMove);
  window.addEventListener("pointerup", onDragUp);
  onCleanup(() => {
    window.removeEventListener("pointermove", onDragMove);
    window.removeEventListener("pointerup", onDragUp);
  });

  onMount(() => {
    void (async () => {
      try {
        const b = await loadBundle(BUNDLE_URL());
        setBundle(b);
        const p =
          loadProject() ??
          projectFromBase(b, DEFAULT_BASE, `${myPrefix()}Colemak-DH`);
        setProject(p);
        setRelease((await getMirrorInfo()) ?? (await getLatestRelease()));
      } catch (e) {
        setError(
          `Não foi possível carregar os arquivos do EPKL (${String(e)}).`,
        );
      }
    })();
  });

  // layout escolhido na lista, só para ver (o projeto muda com "aplicar")
  const [preview, setPreview] = createSignal<string>();
  const previewProject = createMemo<EpklProject | undefined>(() => {
    const b = bundle();
    const dir = preview();
    return b && dir !== undefined ? projectFromBase(b, dir) : undefined;
  });
  const compiled = createMemo<CompiledLayout | undefined>(() => {
    const b = bundle();
    const p = previewProject() ?? project();
    if (!b || !p) return undefined;
    return compileProject(b, p);
  });

  // runtime do teste rápido desta página
  const runtime = createMemo(() => {
    const lay = compiled();
    return lay ? new EpklRuntime(lay) : undefined;
  });

  const allLayouts = createMemo(() => {
    const b = bundle();
    if (!b) return [];
    const fs = new EpklFs(b.files);
    return fs.layoutDirs().map((dir) => {
      const f = fs.get(`Layouts/${dir}/Layout.ini`);
      const name = f ? iniRead([f], "layoutName", dir, "information") : dir;
      return { dir, name };
    });
  });

  const blocks = createMemo(() => groupLayouts(allLayouts()));

  /** Muda o projeto (com desfazer) e salva. */
  const edit = (fn: (p: EpklProject, lay: CompiledLayout) => void): void => {
    if (preview() !== undefined) {
      setHint(
        "você está só vendo outro layout: aplique-o ou volte ao seu antes de mudar teclas",
      );
      return;
    }
    const p = project();
    const lay = compiled();
    if (!p || !lay) return;
    const next = structuredClone(p);
    fn(next, lay);
    setUndo((u) => [...u.slice(-49), JSON.stringify(p)]);
    commit(next);
  };

  const commit = (next: EpklProject): void => {
    setProject(next);
    saveProject(next);
    const b = bundle();
    if (getEpklOn() && b) useCompiled(compileProject(b, next));
  };

  const doReset = async (): Promise<void> => {
    const b = bundle();
    if (!b) return;
    if (
      !confirm(
        "Resetar o editor? Apaga o layout guardado neste navegador e volta ao Colemak-DH padrão. Exporte o projeto antes se quiser guardar.",
      )
    ) {
      return;
    }
    if (getEpklOn()) await setEpklTyping(false);
    clearProject();
    setUndo([]);
    setSelected(undefined);
    setMode({ t: "layer", state: 0 });
    setTryText("");
    setStatus("");
    setProject(projectFromBase(b, DEFAULT_BASE, `${myPrefix()}Colemak-DH`));
  };

  const doUndo = (): void => {
    const u = undo();
    const last = u[u.length - 1];
    if (last === undefined) return;
    setUndo(u.slice(0, -1));
    commit(JSON.parse(last) as EpklProject);
  };

  const startFrom = (dir: string): void => {
    const b = bundle();
    const p = project();
    if (!b || p?.base === dir) return;
    if (p) setUndo((u) => [...u.slice(-49), JSON.stringify(p)]);
    const fresh = projectFromBase(b, dir);
    // nome automático ("Meu ...") acompanha o layout; nome próprio fica
    fresh.name =
      p !== undefined && !/^(Meu|My) /.test(p.name)
        ? p.name
        : `${myPrefix()}${fresh.name}`.slice(0, 40);
    if (p) fresh.qwertySecond = p.qwertySecond;
    commit(fresh);
    setSelected(undefined);
  };

  const keys = createMemo<BoardKey[]>(() =>
    boardKeys(compiled()?.kbdType ?? "ISO"),
  );

  const qwOf = (sc: string): string => {
    const lay = compiled();
    return lay ? scToQwName(lay.klm, sc) : sc;
  };

  const legendFor = (sc: string, m: Mode): Legend => {
    const lay = compiled();
    const rt = runtime();
    if (!lay || !rt) return { text: "", kind: "none" };
    if (m.t === "ext") return extendLegend(lay, sc, m.lvl);
    return stateLegend(rt, lay.keys.get(sc), m.state);
  };

  // --------------------------------------------------------- teste rápido

  const tryEvent = (
    e: KeyboardEvent,
  ): Parameters<EpklRuntime["keyDown"]>[0] => ({
    code: e.code,
    shiftKey: e.shiftKey,
    ctrlKey: e.ctrlKey,
    altKey: e.altKey,
    metaKey: e.metaKey,
    capsLock: e.getModifierState("CapsLock"),
    repeat: e.repeat,
    time: performance.now(),
  });

  let tryRef: HTMLTextAreaElement | undefined;
  const field = new FieldEditor();
  const [lastSpecial, setLastSpecial] = createSignal("");
  const applyTry = (actions: EpklAction[]): void => {
    if (actions.length === 0) return;
    const el = tryRef;
    const s0 = {
      value: tryText(),
      start: el?.selectionStart ?? tryText().length,
      end: el?.selectionEnd ?? tryText().length,
    };
    const other = actions.filter((a) => !FieldEditor.understands(a));
    const last = other[other.length - 1];
    if (last?.t === "key") {
      setLastSpecial(`${last.mods}${last.name}`);
    }
    const s1 = field.apply(s0, actions.filter(FieldEditor.understands));
    setTryText(s1.value);
    if (el) {
      el.value = s1.value;
      el.setSelectionRange(s1.start, s1.end);
    }
  };

  const liveMode = (): void => {
    const rt = runtime();
    const held = pressed();
    if (!rt) return;
    if (rt.isExtendActive()) {
      setMode({ t: "ext", lvl: rt.extendLevel() });
      return;
    }
    const sh = held.has("SC02A") || held.has("SC136");
    const ag = held.has("SC138");
    setMode({ t: "layer", state: ag ? (sh ? 7 : 6) : sh ? 1 : 0 });
  };

  const onTryDown = (e: KeyboardEvent): void => {
    const rt = runtime();
    if (!rt) return;
    const sc = codeToSc(e.code);
    if (sc !== undefined) setPressed((s) => new Set(s).add(sc));
    const res = rt.keyDown(tryEvent(e));
    if (res.handled) {
      e.preventDefault();
      applyTry(res.actions);
    } else if (e.key === "Backspace") {
      e.preventDefault();
      applyTry([{ t: "bs", word: e.ctrlKey }]);
    } else if (e.key === "Enter") {
      e.preventDefault();
      applyTry([{ t: "enter" }]);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      applyTry([{ t: "text", s: e.key }]);
    }
    liveMode();
  };

  const onTryUp = (e: KeyboardEvent): void => {
    const rt = runtime();
    if (!rt) return;
    const sc = codeToSc(e.code);
    if (sc !== undefined) {
      setPressed((s) => {
        const n = new Set(s);
        n.delete(sc);
        return n;
      });
    }
    const res = rt.keyUp(tryEvent(e));
    if (res.handled) e.preventDefault();
    applyTry(res.actions);
    liveMode();
  };

  const onKeyUndo = (e: KeyboardEvent): void => {
    const t = e.target as HTMLElement | null;
    if (
      t &&
      (t.tagName === "INPUT" ||
        t.tagName === "TEXTAREA" ||
        t.tagName === "SELECT")
    ) {
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === "z") {
      e.preventDefault();
      doUndo();
    }
  };
  document.addEventListener("keydown", onKeyUndo);
  onCleanup(() => document.removeEventListener("keydown", onKeyUndo));

  // ---------------------------------------------------------- download

  const onDownloadFull = async (): Promise<void> => {
    const p = project();
    const lay = compiled();
    if (!p || !lay) return;
    setStatus("preparando…");
    try {
      const ok = await downloadFull(p, lay, setStatus);
      if (!ok) {
        setStatus(
          "Não deu para juntar o EPKL aqui (o GitHub não deixa o navegador baixar o ZIP dele por fora do site publicado). Use o outro botão: ele abre o download no GitHub e baixa à parte o seu layout.",
        );
      }
    } catch (e) {
      setStatus(`Erro ao montar o ZIP: ${String(e)}`);
    }
  };

  const onDownloadGithub = async (): Promise<void> => {
    const p = project();
    const lay = compiled();
    if (!p || !lay) return;
    const rel = release() ?? (await getLatestRelease());
    const url = rel?.asset?.browser_download_url ?? EPKL_RELEASES;
    window.open(url, "_blank", "noopener");
    await downloadConfigOnly(p, lay);
    setStatus(
      "O EPKL está baixando pelo GitHub. Extraia o ZIP dele e depois copie para dentro da pasta os arquivos do ZIP do seu layout, aceitando substituir.",
    );
  };

  const exportJson = (): void => {
    const p = project();
    if (!p) return;
    const blob = new Blob([JSON.stringify(p, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `flowstate-epkl-${p.name.replace(/[^\w-]+/g, "_")}.json`;
    a.click();
  };

  const importJson = async (file: File): Promise<void> => {
    try {
      const p = JSON.parse(await file.text()) as EpklProject;
      if (p.version !== 1 || typeof p.keys !== "object") {
        throw new Error("formato desconhecido");
      }
      const cur = project();
      if (cur) setUndo((u) => [...u, JSON.stringify(cur)]);
      commit(p);
    } catch (e) {
      setStatus(`Não deu para abrir o arquivo: ${String(e)}`);
    }
  };

  // ------------------------------------------------------------- render

  const UNIT = 3.4; // rem por tecla

  return (
    <div class="mx-auto grid w-full max-w-[64rem] gap-8 pt-8 pb-16 text-sub">
      <section class="grid gap-2">
        <div class="text-3xl text-text">layouts EPKL</div>
        <p class="leading-relaxed">
          Monte o seu layout de teclado com as ferramentas do{" "}
          <a
            href={EPKL_REPO}
            target="_blank"
            rel="noreferrer noopener"
            class="text-main"
          >
            EPKL
          </a>{" "}
          do DreymaR: escolha um layout pronto, arraste teclas para trocá-las de
          lugar e clique numa tecla para escrever o que ela faz. Teste aqui
          embaixo ou ligue “usar na digitação” para treinar no Flow State.
          Quando estiver bom, baixe o EPKL completo com o layout já ativado.
        </p>
      </section>

      <Show when={error() !== ""}>
        <div class="text-error">{error()}</div>
      </Show>
      <Show when={!project() && error() === ""}>
        <div>carregando os arquivos do EPKL…</div>
      </Show>

      <Show when={project()}>
        {(p) => (
          <>
            <section class="grid gap-3">
              <H2 text="layout" fa={{ icon: "fa-layer-group" }} />
              <div class="grid gap-3 md:grid-cols-[1fr_1fr]">
                <div class="grid gap-2">
                  <input
                    class="rounded bg-sub-alt px-3 py-2 text-text"
                    placeholder={`procurar entre ${allLayouts().length} layouts do EPKL (ex.: colemak, canary, português)`}
                    value={filter()}
                    onInput={(e) => setFilter(e.currentTarget.value)}
                  />
                  <LayoutPicker
                    blocks={blocks()}
                    current={preview() ?? p().base}
                    applied={p().base}
                    filter={filter()}
                    onPick={(dir) =>
                      setPreview(dir === p().base ? undefined : dir)
                    }
                  />
                  <Show
                    when={preview()}
                    fallback={
                      <div class="text-sm">
                        clique numa variação para vê-la no teclado abaixo; nada
                        muda até você aplicar.
                      </div>
                    }
                  >
                    {(dir) => (
                      <div class="flex flex-wrap items-center gap-2 text-sm">
                        <span>
                          vendo <span class="text-text">{dir()}</span>
                        </span>
                        <button
                          type="button"
                          class="rounded bg-main px-3 py-1 text-bg"
                          onClick={() => {
                            startFrom(dir());
                            setPreview(undefined);
                          }}
                        >
                          aplicar
                        </button>
                        <button
                          type="button"
                          class="rounded bg-sub-alt px-3 py-1 hover:text-text"
                          onClick={() => setPreview(undefined)}
                        >
                          voltar ao meu layout
                        </button>
                      </div>
                    )}
                  </Show>
                </div>
                <div class="grid content-start gap-3">
                  <label class="grid gap-1">
                    <span>nome do seu layout</span>
                    <input
                      class="rounded bg-sub-alt px-3 py-2 text-text"
                      maxLength={40}
                      value={p().name}
                      onChange={(e) => {
                        const v = e.currentTarget.value.trim();
                        if (v !== "") edit((n) => (n.name = v));
                      }}
                    />
                  </label>
                  <div class="text-sm">
                    partiu de <span class="text-text">{p().base}</span> ·
                    teclado <span class="text-text">{p().kbdType}</span> ·{" "}
                    {p().edited.length === 0
                      ? "sem mudanças"
                      : `${p().edited.length} mudança(s)`}
                  </div>
                  <label class="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={p().qwertySecond}
                      onChange={(e) =>
                        edit((n) => (n.qwertySecond = e.currentTarget.checked))
                      }
                    />
                    <span>
                      incluir QWERTY como 2º layout no EPKL (Ctrl+Shift+2
                      alterna)
                    </span>
                  </label>
                  <Show
                    when={getEpklOn()}
                    fallback={
                      <button
                        type="button"
                        class="rounded bg-main px-3 py-2 text-bg"
                        onClick={() => void setEpklTyping(true, p(), bundle())}
                      >
                        usar este layout na digitação do Flow State
                      </button>
                    }
                  >
                    <button
                      type="button"
                      class="rounded bg-error px-3 py-2 text-bg"
                      title="para de interceptar o teclado (o rodapé também tem este botão)"
                      onClick={() => void setEpklTyping(false)}
                    >
                      release: voltar ao teclado normal
                    </button>
                  </Show>
                  <button
                    type="button"
                    class="rounded bg-sub-alt px-3 py-2 text-sub hover:text-text"
                    title="apaga o layout guardado neste navegador e volta ao padrão"
                    onClick={() => void doReset()}
                  >
                    <Fa icon="fa-undo-alt" /> resetar o editor
                  </button>
                  <Show when={getEpklOn()}>
                    <div class="text-sm">
                      Ligado: no teste do Flow State as teclas passam por este
                      layout, com AltGr, teclas mortas, Extend, Compose e Shift
                      fixo, como no EPKL. Use o Windows em inglês (EUA) para
                      ficar igual ao EPKL de verdade.
                    </div>
                  </Show>
                </div>
              </div>
            </section>

            <section class="grid gap-3">
              <H2 text="teclado" fa={{ icon: "fa-keyboard" }} />
              <div class="flex flex-wrap items-center gap-2 text-sm">
                <For each={LAYERS}>
                  {(l) => (
                    <button
                      type="button"
                      class={cn("rounded px-2 py-1", {
                        "bg-main text-bg":
                          mode().t === "layer" &&
                          (mode() as { state: number }).state === l.state,
                        "bg-sub-alt": !(
                          mode().t === "layer" &&
                          (mode() as { state: number }).state === l.state
                        ),
                      })}
                      onClick={() => setMode({ t: "layer", state: l.state })}
                    >
                      {l.label}
                    </button>
                  )}
                </For>
                <For each={[1, 2, 3, 4]}>
                  {(lvl) => (
                    <Show
                      when={(compiled()?.extSections[lvl - 1] ?? "") !== ""}
                    >
                      <button
                        type="button"
                        class={cn("rounded px-2 py-1", {
                          "bg-main text-bg":
                            mode().t === "ext" &&
                            (mode() as { lvl: number }).lvl === lvl,
                          "bg-sub-alt": !(
                            mode().t === "ext" &&
                            (mode() as { lvl: number }).lvl === lvl
                          ),
                        })}
                        title={compiled()?.extSections[lvl - 1]}
                        onClick={() => setMode({ t: "ext", lvl })}
                      >
                        Extend {lvl}
                      </button>
                    </Show>
                  )}
                </For>
                <span class="grow"></span>
                <Show
                  when={mode().t !== "ext"}
                  fallback={
                    <span class="text-sm">
                      arrastar troca as funções do Extend
                    </span>
                  }
                >
                  <label class="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={dragWhole()}
                      onChange={(e) => setDragWhole(e.currentTarget.checked)}
                    />
                    arrastar troca a tecla inteira
                  </label>
                </Show>
                <button
                  type="button"
                  class="rounded bg-sub-alt px-2 py-1"
                  disabled={undo().length === 0}
                  onClick={doUndo}
                >
                  <Fa icon="fa-undo" /> desfazer
                </button>
              </div>

              <div class="overflow-x-auto">
                <div
                  class="relative"
                  style={{ width: `${15 * UNIT}rem`, height: `${5 * UNIT}rem` }}
                >
                  <For each={keys()}>
                    {(k) => {
                      const qw = (): string => qwOf(k.sc);
                      const edited = (): boolean =>
                        p().edited.includes(qw()) ||
                        p().edited.includes(`ext:${qw()}`);
                      return (
                        <button
                          type="button"
                          title={`${qw()} (${k.sc})`}
                          class={cn(
                            "absolute flex touch-none flex-col justify-between overflow-hidden rounded-md border-2 border-transparent bg-sub-alt p-1 text-left leading-none text-text select-none",
                            {
                              "border-main": selected() === k.sc,
                              "bg-main text-bg": pressed().has(k.sc),
                              "opacity-60": dragFrom() === k.sc,
                            },
                          )}
                          style={{
                            left: `${k.x * UNIT + 0.1}rem`,
                            top: `${k.y * UNIT + 0.1}rem`,
                            width: `${k.w * UNIT - 0.2}rem`,
                            height: `${(k.h ?? 1) * UNIT - 0.2}rem`,
                          }}
                          data-sc={k.sc}
                          onClick={() => {
                            if (!dragMoved) setSelected(k.sc);
                            dragMoved = false;
                          }}
                          onPointerDown={(e) => {
                            if (e.button !== 0) return;
                            dragStart = { x: e.clientX, y: e.clientY };
                            dragMoved = false;
                            setDragFrom(k.sc);
                          }}
                        >
                          <KeyFace
                            k={k}
                            mode={mode()}
                            legend={legendFor}
                            edited={edited()}
                            sticky={(() => {
                              const lay = compiled();
                              return (
                                lay !== undefined && isStickyKey(p(), lay, qw())
                              );
                            })()}
                          />
                        </button>
                      );
                    }}
                  </For>
                </div>
              </div>

              <textarea
                class="min-h-[5rem] rounded bg-sub-alt p-3 font-mono text-text"
                placeholder="teste rápido: clique aqui e digite com o layout (segure Shift, AltGr ou Caps para ver as camadas acima)"
                ref={(el) => (tryRef = el)}
                value={tryText()}
                onKeyDown={onTryDown}
                onKeyUp={onTryUp}
                onBlur={() => {
                  runtime()?.reset();
                  setPressed(new Set<string>());
                  setMode({ t: "layer", state: 0 });
                }}
                onInput={(e) => setTryText(e.currentTarget.value)}
              ></textarea>
              <div class="flex gap-3 text-sm">
                <button
                  type="button"
                  class="text-sub hover:text-text"
                  onClick={() => setTryText("")}
                >
                  limpar o teste
                </button>
                <Show when={runtime()?.pendingDeadKey()}>
                  {(dk) => <span>tecla morta: {dk()}</span>}
                </Show>
                <Show when={lastSpecial() !== ""}>
                  <span title="teclas do Windows que o navegador não pode enviar (mídia, mouse, apps); no EPKL instalado elas funcionam">
                    última tecla especial: {lastSpecial()}
                  </span>
                </Show>
              </div>
            </section>

            <Palette
              groups={paletteGroups(compiled(), runtime())}
              selected={
                selected() !== undefined ? qwOf(selected() ?? "") : undefined
              }
              layerName={layerName(mode())}
              hint={hint()}
              onPick={(item, e) => {
                dragStart = { x: e.clientX, y: e.clientY };
                dragMoved = false;
                setDragItem(item);
              }}
              onText={(t) =>
                usePaletteItem(selected(), { label: t, kind: "text", value: t })
              }
            />
            <Show when={ghost()}>
              {(g) => (
                <div
                  class="pointer-events-none fixed z-50 rounded bg-main px-2 py-1 text-bg shadow-lg"
                  style={{ left: `${g().x + 8}px`, top: `${g().y + 8}px` }}
                >
                  {dragItem()?.label}
                </div>
              )}
            </Show>

            <Show when={selected()}>
              {(sc) => (
                <KeyPanel
                  sc={sc()}
                  qw={qwOf(sc())}
                  project={p()}
                  lay={compiled()}
                  rt={runtime()}
                  edit={edit}
                  close={() => setSelected(undefined)}
                />
              )}
            </Show>

            <SettingsPanel project={p()} edit={edit} />

            <section class="grid gap-3">
              <H2 text="baixar" fa={{ icon: "fa-download" }} />
              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  class="rounded bg-main px-4 py-2 text-bg"
                  onClick={() => void onDownloadFull()}
                >
                  baixar EPKL completo com este layout
                </button>
                <button
                  type="button"
                  class="rounded bg-sub-alt px-4 py-2 text-text"
                  onClick={() => void onDownloadGithub()}
                >
                  baixar pelo GitHub do EPKL + arquivo do layout
                </button>
                <button
                  type="button"
                  class="rounded bg-sub-alt px-3 py-2"
                  onClick={exportJson}
                >
                  exportar projeto
                </button>
                <label class="cursor-pointer rounded bg-sub-alt px-3 py-2">
                  importar projeto
                  <input
                    type="file"
                    accept=".json,application/json"
                    class="hidden"
                    onChange={(e) => {
                      const f = e.currentTarget.files?.[0];
                      if (f) void importJson(f);
                    }}
                  />
                </label>
              </div>
              <Show when={status() !== ""}>
                <div class="text-text">{status()}</div>
              </Show>
              <div class="text-sm">
                <Show
                  when={release()?.tag}
                  fallback={
                    <span>EPKL: versão mais recente do Release oficial.</span>
                  }
                >
                  {(tag) => (
                    <span>
                      EPKL {tag()} do{" "}
                      <a
                        href={EPKL_RELEASES}
                        target="_blank"
                        rel="noreferrer noopener"
                        class="text-main"
                      >
                        Release oficial no GitHub
                      </a>
                      , completo, com o seu layout em Layouts\
                      {projectLayoutPath(p()).replace(/\//g, "\\")}.
                    </span>
                  )}
                </Show>
              </div>
              <details>
                <summary class="cursor-pointer">
                  ver os arquivos .ini que vão no download
                </summary>
                <For each={Object.entries(projectFiles(p()))}>
                  {([name, text]) => (
                    <div class="mt-3 grid gap-1">
                      <div class="text-text">{name}</div>
                      <pre class="max-h-[20rem] overflow-auto rounded bg-sub-alt p-3 text-xs">
                        {text}
                      </pre>
                    </div>
                  )}
                </For>
              </details>
            </section>

            <section class="grid gap-2 text-sm leading-relaxed">
              <H2 text="créditos e licença" fa={{ icon: "fa-heart" }} />
              <p>
                <a
                  href={EPKL_REPO}
                  target="_blank"
                  rel="noreferrer noopener"
                  class="text-main"
                >
                  EPKL (EPiKaL Portable Keyboard Layout)
                </a>{" "}
                é de Øystein “DreymaR” Bech-Aase, parte do{" "}
                <a
                  href="https://dreymar.colemak.org"
                  target="_blank"
                  rel="noreferrer noopener"
                  class="text-main"
                >
                  Big Bag of Keyboard Tricks
                </a>
                , e é baseado no PKL (Portable Keyboard Layout) de Máté Farkas.
                Os layouts, teclas mortas, camadas Extend, Compose e
                PowerStrings usados aqui são os arquivos do EPKL, usados e
                reempacotados com a autorização do DreymaR. Licença: GNU GPL v3,
                a mesma do EPKL e do Flow State.
              </p>
              <p>
                O que o Flow State muda no pacote: acrescenta a pasta
                Layouts\_FlowState\ com o seu layout (e imagens de ajuda
                geradas, se você mudou teclas), um EPKL_Layouts_Override.ini que
                o deixa ativo, um EPKL_Settings_Override.ini se você mudou
                configurações e um LEIA-ME_FlowState.txt com estes créditos e a
                lista de mudanças. Nenhum arquivo original do EPKL é alterado.
              </p>
            </section>
          </>
        )}
      </Show>
    </div>
  );
}

function codeToSc(code: string): string | undefined {
  return Object.hasOwn(CODE_TO_SC, code) ? CODE_TO_SC[code] : undefined;
}

function KeyFace(props: {
  k: BoardKey;
  mode: Mode;
  legend: (sc: string, m: Mode) => Legend;
  edited: boolean;
  sticky: boolean;
}): JSXElement {
  const big = (): Legend => props.legend(props.k.sc, props.mode);
  const small = (): Legend | undefined => {
    if (props.mode.t !== "layer") return undefined;
    const st = props.mode.state;
    const other = st === 0 ? 1 : st === 1 ? 0 : st === 6 ? 7 : 6;
    return props.legend(props.k.sc, { t: "layer", state: other });
  };
  const shown = (): string =>
    big().text !== "" ? big().text : (props.k.label ?? "");
  const altgr = (): Legend | undefined =>
    props.mode.t === "layer" && props.mode.state < 2
      ? props.legend(props.k.sc, { t: "layer", state: 6 })
      : undefined;
  return (
    <>
      {/* tudo posicionado dentro da tecla: nada empurra nada para fora */}
      <div class="absolute inset-x-1 top-0.5 flex justify-between gap-1 text-[0.6rem] leading-tight text-sub">
        <span class="truncate">{small()?.text ?? ""}</span>
        <Show
          when={props.sticky}
          fallback={
            <span class="truncate" title="AltGr">
              {altgr()?.text ?? ""}
            </span>
          }
        >
          <span
            class="shrink-0 rounded bg-main px-0.5 text-bg"
            title="sticky: tocar sozinho vale para a próxima tecla"
          >
            fixo
          </span>
        </Show>
      </div>
      <div
        class={cn(
          "absolute inset-x-1 top-1/2 -translate-y-[35%] truncate text-center leading-tight",
          {
            "text-lg": Array.from(shown()).length <= 3,
            "text-sm": Array.from(shown()).length > 3,
            "text-error": big().kind === "dk",
            "text-main":
              big().kind === "cmd" ||
              big().kind === "text" ||
              big().kind === "mod" ||
              big().kind === "compose",
            "text-sub": big().kind === "sys",
          },
        )}
        title={big().title}
      >
        {shown()}
      </div>
      <Show when={props.edited}>
        <div
          class="absolute right-1 bottom-0.5 text-[0.6rem] leading-none text-main"
          title="mudada por você"
        >
          •
        </div>
      </Show>
    </>
  );
}

function KeyPanel(props: {
  sc: string;
  qw: string;
  project: EpklProject;
  lay: CompiledLayout | undefined;
  rt: EpklRuntime | undefined;
  edit: (fn: (p: EpklProject, lay: CompiledLayout) => void) => void;
  close: () => void;
}): JSXElement {
  const ents = (): string[] => entriesOf(props.project, props.qw) ?? [];
  const def = () => props.lay?.keys.get(props.sc);
  const kindOfKey = (): string => {
    const d = def();
    if (!d) return "unmapped";
    if (d.ent2 === -9) return "disabled";
    if (d.tom !== undefined) return "tom";
    if (d.ent2 === -1) return "mod";
    if (d.ent2 === -3 && d.ent1 === props.sc) return "system";
    if (d.ent2 < -1) return "vk";
    return "states";
  };
  const fromDefault = (): boolean => {
    const d = def();
    return d !== undefined && !/^Layouts\//i.test(d.file);
  };
  const dkList = createMemo(() => {
    const lay = props.lay;
    if (!lay) return [];
    const seen = new Set<string>();
    const out: { code: string; name: string }[] = [];
    for (const [code, name] of lay.dkNames) {
      if (/^@\d+$/.test(code) || seen.has(name)) continue;
      seen.add(name);
      out.push({ code: code.slice(1), name });
    }
    return out;
  });

  return (
    <section class="grid gap-4 rounded-lg bg-sub-alt p-4">
      <div class="flex items-center gap-3">
        <div class="text-xl text-text">
          tecla {props.qw} <span class="text-sm text-sub">({props.sc})</span>
        </div>
        <span class="grow"></span>
        <button
          type="button"
          class="text-sub hover:text-text"
          onClick={() => props.close()}
        >
          <Fa icon="fa-times" /> fechar
        </button>
      </div>
      <Show when={fromDefault()}>
        <div class="text-sm">
          Esta tecla vem do padrão do EPKL ({def()?.file}). Mudar aqui grava no
          seu layout.
        </div>
      </Show>

      <label class="grid gap-1 md:grid-cols-[10rem_1fr] md:items-center">
        <span>o que a tecla é</span>
        <select
          class="rounded bg-bg px-2 py-1 text-text"
          value={kindOfKey()}
          onChange={(e) => {
            const v = e.currentTarget.value;
            const qw = props.qw;
            props.edit((n, lay) => {
              if (v === "states") {
                setKeyKind(n, lay, qw, { kind: "states" });
              } else if (v === "system") {
                setKeyKind(n, lay, qw, { kind: "system" });
              } else if (v === "unmapped") {
                setKeyKind(n, lay, qw, { kind: "unmapped" });
              } else if (v === "disabled") {
                setKeyKind(n, lay, qw, { kind: "disabled" });
              } else if (v === "mod") {
                setKeyKind(n, lay, qw, { kind: "mod", mod: "Extend" });
              } else if (v === "tom") {
                setKeyKind(n, lay, qw, { kind: "tom", vk: "BACK", mod: "Ext" });
              } else if (v === "vk") {
                setKeyKind(n, lay, qw, { kind: "vk", vk: "BACK" });
              }
            });
          }}
        >
          <option value="states">letras e símbolos (camadas)</option>
          <option value="tom">tocar = uma tecla, segurar = modificador</option>
          <option value="mod">modificador (Extend, Shift, AltGr…)</option>
          <option value="vk">outra tecla do Windows (VK)</option>
          <option value="system">ela mesma (sistema)</option>
          <option value="unmapped">sem mapeamento</option>
          <option value="disabled">desativada</option>
        </select>
      </label>

      <Show when={kindOfKey() === "mod"}>
        <label class="grid gap-1 md:grid-cols-[10rem_1fr] md:items-center">
          <span>modificador</span>
          <select
            class="rounded bg-bg px-2 py-1 text-text"
            value={def()?.ent1 ?? "Extend"}
            onChange={(e) => {
              const mod = e.currentTarget.value;
              const qw = props.qw;
              props.edit((n, lay) =>
                setKeyKind(n, lay, qw, { kind: "mod", mod }),
              );
            }}
          >
            <For
              each={[
                "Extend",
                "LShift",
                "RShift",
                "AltGr",
                "LCtrl",
                "RCtrl",
                "LAlt",
                "LWin",
                "SwiSh",
                "FliCK",
                "CapsLock",
              ]}
            >
              {(m) => <option value={m}>{m}</option>}
            </For>
          </select>
        </label>
      </Show>

      <Show when={kindOfKey() === "mod" || kindOfKey() === "tom"}>
        <ModBehaviorPicker
          sc={props.sc}
          qw={props.qw}
          project={props.project}
          lay={props.lay}
          edit={props.edit}
        />
      </Show>

      <Show when={kindOfKey() === "tom" || kindOfKey() === "vk"}>
        <div class="grid gap-2 md:grid-cols-2">
          <label class="grid gap-1">
            <span>
              {kindOfKey() === "tom"
                ? "ao tocar (VK do Windows)"
                : "manda a tecla (VK)"}
            </span>
            <input
              class="rounded bg-bg px-2 py-1 text-text"
              value={(ents()[0] ?? "").split("/")[0] ?? ""}
              placeholder="BACK, RETURN, ESCAPE, TAB, Q…"
              onChange={(e) => {
                const vk = e.currentTarget.value.trim() || "BACK";
                const mod = (ents()[0] ?? "").split("/")[1] ?? "Ext";
                const qw = props.qw;
                const tom = kindOfKey() === "tom";
                props.edit((n, lay) =>
                  tom
                    ? setKeyKind(n, lay, qw, { kind: "tom", vk, mod })
                    : setKeyKind(n, lay, qw, { kind: "vk", vk }),
                );
              }}
            />
          </label>
          <Show when={kindOfKey() === "tom"}>
            <label class="grid gap-1">
              <span>ao segurar</span>
              <select
                class="rounded bg-bg px-2 py-1 text-text"
                value={(ents()[0] ?? "").split("/")[1] ?? "Ext"}
                onChange={(e) => {
                  const mod = e.currentTarget.value;
                  const vk = (ents()[0] ?? "BACK").split("/")[0] ?? "BACK";
                  const qw = props.qw;
                  props.edit((n, lay) =>
                    setKeyKind(n, lay, qw, { kind: "tom", vk, mod }),
                  );
                }}
              >
                <For
                  each={["Ext", "LShift", "RShift", "LCtrl", "RCtrl", "AltGr"]}
                >
                  {(m) => (
                    <option value={m}>{m.replace(/^Ext$/, "Extend")}</option>
                  )}
                </For>
              </select>
            </label>
          </Show>
        </div>
      </Show>

      <Show when={kindOfKey() === "states" || kindOfKey() === "tom"}>
        <div class="grid gap-2">
          <div class="text-text">o que sai em cada camada</div>
          <For
            each={LAYERS.filter((l) =>
              (props.lay?.shiftStates ?? [0, 1]).includes(l.state),
            )}
          >
            {(l) => {
              const col = (): number =>
                props.lay ? stateColumn(props.lay, l.state) : -1;
              const raw = (): string =>
                col() >= 0 ? (ents()[col()] ?? "--") : "--";
              const [kind, setKind] = createSignal<EntryKind>(entryKind(raw()));
              const save = (k: EntryKind, v: string): void => {
                const qw = props.qw;
                const entry = buildEntry(k, v);
                props.edit((n, lay) =>
                  setStateEntry(n, lay, qw, l.state, entry),
                );
              };
              return (
                <div class="grid gap-2 md:grid-cols-[7rem_13rem_1fr] md:items-center">
                  <span>{l.label}</span>
                  <select
                    class="rounded bg-bg px-2 py-1 text-text"
                    value={entryKind(raw())}
                    onChange={(e) => {
                      const k = e.currentTarget.value as EntryKind;
                      setKind(k);
                      if (
                        k === "none" ||
                        k === "sys" ||
                        k === "repeat" ||
                        k === "compose"
                      ) {
                        save(k, "");
                      }
                    }}
                  >
                    <For each={KIND_OPTIONS}>
                      {(o) => <option value={o.v}>{o.label}</option>}
                    </For>
                  </select>
                  <Show
                    when={kind() === "dk" || entryKind(raw()) === "dk"}
                    fallback={
                      <input
                        class="rounded bg-bg px-2 py-1 font-mono text-text"
                        value={entryValue(raw())}
                        disabled={kind() === "none" || kind() === "sys"}
                        placeholder={
                          kind() === "ahk"
                            ? "ex.: {Space}...{Space} ou ^{BS}"
                            : kind() === "unicode"
                              ? "ex.: 00e7"
                              : kind() === "raw"
                                ? "ex.: «…»α{Space}…"
                                : "ex.: ç  ou  ção"
                        }
                        onChange={(e) => save(kind(), e.currentTarget.value)}
                      />
                    }
                  >
                    <select
                      class="rounded bg-bg px-2 py-1 text-text"
                      value={entryValue(raw())}
                      onChange={(e) => save("dk", e.currentTarget.value)}
                    >
                      <option value="">(escolha)</option>
                      <For each={dkList()}>
                        {(d) => (
                          <option value={d.code}>
                            {d.name} (@{d.code})
                          </option>
                        )}
                      </For>
                    </select>
                  </Show>
                </div>
              );
            }}
          </For>
        </div>
      </Show>

      <Show when={props.lay?.extendKey}>
        <div class="grid gap-2">
          <div class="text-text">com Extend segurado</div>
          <For
            each={[1, 2, 3, 4].filter(
              (n) => (props.lay?.extSections[n - 1] ?? "") !== "",
            )}
          >
            {(lvl) => {
              const cur = (): string =>
                props.lay?.extend.get(props.sc)?.[lvl]?.entry ?? "";
              return (
                <div class="grid gap-2 md:grid-cols-[7rem_1fr_12rem] md:items-center">
                  <span title={props.lay?.extSections[lvl - 1]}>
                    Extend {lvl}
                  </span>
                  <input
                    class="rounded bg-bg px-2 py-1 font-mono text-text"
                    value={cur()}
                    placeholder="nada"
                    onChange={(e) => {
                      const v = e.currentTarget.value.trim();
                      const qw = props.qw;
                      props.edit((n, lay) => setExtend(n, lay, qw, lvl, v));
                    }}
                  />
                  <select
                    class="rounded bg-bg px-2 py-1 text-text"
                    value=""
                    onChange={(e) => {
                      const v = e.currentTarget.value;
                      const qw = props.qw;
                      if (v !== "") {
                        props.edit((n, lay) => setExtend(n, lay, qw, lvl, v));
                      }
                      e.currentTarget.value = "";
                    }}
                  >
                    <option value="">sugestões…</option>
                    <For each={EXT_PRESETS}>
                      {(x) => <option value={x}>{x}</option>}
                    </For>
                  </select>
                </div>
              );
            }}
          </For>
        </div>
      </Show>

      <details>
        <summary class="cursor-pointer text-sm">
          linha do EPKL (avançado)
        </summary>
        <input
          class="mt-2 w-full rounded bg-bg px-2 py-1 font-mono text-sm text-text"
          value={props.project.keys[props.qw] ?? ""}
          placeholder="(sem linha: vem do padrão do EPKL)"
          onChange={(e) => {
            const v = e.currentTarget.value.trim();
            const qw = props.qw;
            props.edit((n) => setRawKey(n, qw, v));
          }}
        />
        <div class="mt-1 text-xs">
          VK · Caps (0–5) · normal · Shift · Ctrl · AltGr · AltGr+Shift.
          Prefixos: → texto, @ tecla morta, α AHK, † Unicode, & PowerString, ©
          Compose, ®® repetir.
        </div>
      </details>
    </section>
  );
}

function SettingsPanel(props: {
  project: EpklProject;
  edit: (fn: (p: EpklProject, lay: CompiledLayout) => void) => void;
}): JSXElement {
  const caps = (): string => {
    const v = props.project.keys["QWCLK"] ?? "";
    if (/^BACK\/Ext(?:end)?\s+0\s/i.test(v)) return "modk";
    if (/^BACK\/Ext/i.test(v)) return "backext";
    if (/^Extend\s+Mod/i.test(v)) return "extend";
    if (/^qwBSP|^BACK\s+VKey/i.test(v)) return "back";
    if (/^(CapsLock|CAPITAL|VKey)/i.test(v)) return "caps";
    return "default";
  };
  const set = (key: string, value: string | undefined): void =>
    props.edit((n) => setSetting(n, key, value));
  return (
    <section class="grid gap-3">
      <H2 text="Caps, Extend e Shift" fa={{ icon: "fa-sliders-h" }} />
      <label class="grid gap-1 md:grid-cols-[14rem_1fr] md:items-center">
        <span>tecla Caps Lock</span>
        <select
          class="rounded bg-sub-alt px-2 py-1 text-text"
          value={caps()}
          onChange={(e) => {
            const v = e.currentTarget.value;
            props.edit((n) => {
              const map: Record<string, string | undefined> = {
                default: undefined,
                extend: "Extend Mod",
                backext: "BACK/Ext VKey",
                modk: "BACK/Ext 0 @ex0 @ex1 *#. @ex6 @ex7",
                back: "qwBSP SKey",
                caps: "CAPITAL VKey",
              };
              setRawKey(n, "QWCLK", map[v] ?? "");
            });
          }}
        >
          <option value="default">padrão do EPKL (Extend)</option>
          <option value="extend">
            Extend (segurar: setas, apagar, atalhos)
          </option>
          <option value="backext">tocar = Backspace, segurar = Extend</option>
          <option value="modk">
            tocar = tecla morta especial (MoDK), segurar = Extend
          </option>
          <option value="back">Backspace</option>
          <option value="caps">Caps Lock normal</option>
        </select>
      </label>
      <label class="flex items-center gap-2">
        <input
          type="checkbox"
          checked={
            (props.project.settings["stickyMods"] ?? "LShift,RShift") !== "--"
          }
          onChange={(e) =>
            set("stickyMods", e.currentTarget.checked ? undefined : "--")
          }
        />
        <span>
          Shift fixo: tocar Shift sozinho deixa a próxima letra maiúscula
        </span>
      </label>
      <label class="grid gap-1 md:grid-cols-[14rem_8rem] md:items-center">
        <span>tempo do Shift fixo (ms)</span>
        <input
          type="number"
          min="100"
          max="3000"
          class="rounded bg-sub-alt px-2 py-1 text-text"
          value={props.project.settings["stickyTime"] ?? "800"}
          onChange={(e) =>
            set(
              "stickyTime",
              e.currentTarget.value === "800"
                ? undefined
                : e.currentTarget.value,
            )
          }
        />
      </label>
      <label class="grid gap-1 md:grid-cols-[14rem_8rem] md:items-center">
        <span>tempo de toque x segurar (ms)</span>
        <input
          type="number"
          min="50"
          max="1000"
          class="rounded bg-sub-alt px-2 py-1 text-text"
          value={props.project.settings["tapModTime"] ?? "200"}
          onChange={(e) =>
            set(
              "tapModTime",
              e.currentTarget.value === "200"
                ? undefined
                : e.currentTarget.value,
            )
          }
        />
      </label>
      <label class="grid gap-1 md:grid-cols-[14rem_1fr] md:items-center">
        <span>teclas que mudam a camada Extend</span>
        <input
          class="rounded bg-sub-alt px-2 py-1 text-text"
          value={props.project.settings["extendMods"] ?? "RAlt,RShift"}
          placeholder="RAlt,RShift"
          onChange={(e) => {
            const v = e.currentTarget.value.trim();
            set("extendMods", v === "RAlt,RShift" ? undefined : v);
          }}
        />
      </label>
    </section>
  );
}

const BEHAVIORS: {
  b: ModBehavior;
  label: string;
  icon: FaSolidIcon;
  help: string;
}[] = [
  {
    b: "hold",
    label: "segurar",
    icon: "fa-hand-rock",
    help: "funciona enquanto a tecla está apertada (o normal)",
  },
  {
    b: "oneshot",
    label: "um toque",
    icon: "fa-hand-pointer",
    help: "tocar e soltar vale só para a próxima tecla e depois volta; segurar continua funcionando",
  },
  {
    b: "tom",
    label: "tocar / segurar",
    icon: "fa-exchange-alt",
    help: "tocar manda uma tecla (ex.: Backspace); segurar vira o modificador",
  },
  {
    b: "lock",
    label: "alternar (trava)",
    icon: "fa-lock",
    help: "um toque liga, outro desliga",
  },
];

/** Como o modificador funciona: segurar, um toque, tocar/segurar, trava. */
function ModBehaviorPicker(props: {
  sc: string;
  qw: string;
  project: EpklProject;
  lay: CompiledLayout | undefined;
  edit: (fn: (p: EpklProject, lay: CompiledLayout) => void) => void;
}): JSXElement {
  const [msg, setMsg] = createSignal("");
  const cur = (): ModBehavior | undefined =>
    props.lay ? modBehavior(props.project, props.lay, props.qw) : undefined;
  /** o modificador da tecla (sem a trava, que é Caps Lock) */
  const mod = (): string => {
    const d = props.lay?.keys.get(props.sc);
    let m = d?.tom ?? d?.ent1 ?? "Extend";
    if (/^Ext$/i.test(m)) m = "Extend";
    if (/^CapsLock$/i.test(m)) m = props.sc === "SC136" ? "RShift" : "LShift";
    return m;
  };
  const lockOk = (): boolean => /^[LR]?Shift$/i.test(mod());
  const oneShotOk = (): boolean => !/^(AltGr|RAlt|CapsLock)$/i.test(mod());
  const setting = (k: string, def: string): string =>
    props.project.settings[k] ?? def;
  const setNum = (k: string, v: string): void => {
    const n = Math.round(Number(v));
    if (n > 0) props.edit((p) => setSetting(p, k, String(n)));
  };
  const why = (b: ModBehavior): string | undefined => {
    if (b === "lock" && !lockOk()) {
      return "o EPKL ainda não trava modificadores; só o Shift pode virar Caps Lock";
    }
    if (b === "oneshot" && !oneShotOk()) {
      return "o EPKL não faz um toque (One-Shot) com AltGr nem Caps Lock";
    }
    return undefined;
  };
  return (
    <div class="grid gap-2">
      <div class="text-text">como funciona</div>
      <div class="grid grid-cols-2 gap-2 md:grid-cols-4">
        <For each={BEHAVIORS}>
          {(o) => (
            <button
              type="button"
              disabled={why(o.b) !== undefined}
              title={why(o.b) ?? o.help}
              class={cn(
                "grid gap-1 rounded px-3 py-2 text-left disabled:cursor-not-allowed disabled:opacity-40",
                cur() === o.b ? "bg-main text-bg" : "bg-bg text-text",
              )}
              onClick={() => {
                const m = mod();
                const qw = props.qw;
                let w = "";
                props.edit((p, lay) => {
                  w = setModBehavior(p, lay, qw, m, o.b);
                });
                setMsg(w);
              }}
            >
              <span>
                <Fa icon={o.icon} /> {o.label}
              </span>
              <span
                class={cn("text-xs", cur() === o.b ? "text-bg" : "text-sub")}
              >
                {why(o.b) ??
                  (o.b === "lock"
                    ? "um toque liga o Caps Lock, outro desliga"
                    : o.help)}
              </span>
            </button>
          )}
        </For>
      </div>
      <Show when={cur() === "oneshot"}>
        <label class="grid gap-1 md:grid-cols-[16rem_8rem] md:items-center">
          <span>espera a próxima tecla por (ms)</span>
          <input
            type="number"
            min="100"
            max="5000"
            class="rounded bg-bg px-2 py-1 text-text"
            value={setting(
              "stickyTime",
              String(props.lay?.settings.stickyTime ?? 800),
            )}
            onChange={(e) => setNum("stickyTime", e.currentTarget.value)}
          />
        </label>
        <div class="text-xs">
          {`No EPKL o um toque vale para todas as teclas de ${mod()}.`}
        </div>
      </Show>
      <Show when={cur() === "tom"}>
        <label class="grid gap-1 md:grid-cols-[16rem_8rem] md:items-center">
          <span>até quanto é toque (ms)</span>
          <input
            type="number"
            min="50"
            max="2000"
            class="rounded bg-bg px-2 py-1 text-text"
            value={setting(
              "tapModTime",
              String(props.lay?.settings.tapModTime ?? 200),
            )}
            onChange={(e) => setNum("tapModTime", e.currentTarget.value)}
          />
        </label>
      </Show>
      <Show when={msg() !== ""}>
        <div class="text-sm text-error">{msg()}</div>
      </Show>
    </div>
  );
}
