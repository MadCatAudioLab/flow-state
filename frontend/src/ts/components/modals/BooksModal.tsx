import { createSignal, For, JSXElement, onMount, Show } from "solid-js";

import * as Books from "../../flowstate/books";
import { exportJson, isDesktop } from "../../flowstate/platform";
import { isAppReady } from "../../states/core";
import { hideModal } from "../../states/modals";
import {
  showErrorNotification,
  showSuccessNotification,
} from "../../states/notifications";
import { showSimpleModal } from "../../states/simple-modal";
import { restartTest } from "../../test/test-logic";
import { createEffectOn } from "../../hooks/effects";
import { AnimatedModal } from "../common/AnimatedModal";
import { Button } from "../common/Button";
import { Separator } from "../common/Separator";

function formatTime(ms: number): string {
  const min = Math.floor(ms / 60000);
  const h = Math.floor(min / 60);
  return h > 0 ? `${h}h ${min % 60}min` : `${min}min`;
}

const safeName = (s: string): string => s.replace(/[\\/:*?"<>|]/g, "_");

export function BooksModal(): JSXElement {
  let fileInput: HTMLInputElement | undefined;
  const [busy, setBusy] = createSignal<string | null>(null);

  const books = (): Books.BookMeta[] => {
    Books.libraryVersion();
    return [...Books.getBooks()];
  };

  // put the last book back on screen once the app is ready
  createEffectOn(isAppReady, (ready) => {
    if (!ready) return;
    void Books.resumeOnBoot().then((resumed) => {
      if (resumed) void restartTest();
    });
  });

  onMount(() => {
    void Books.loadLibrary();
  });

  const refresh = async (): Promise<void> => {
    await Books.loadLibrary();
  };

  const start = async (id: string): Promise<void> => {
    try {
      if (await Books.startBook(id)) {
        hideModal("Books");
        void restartTest();
      }
    } catch (e) {
      showErrorNotification(`Não foi possível abrir o livro: ${e}`);
    }
  };

  const onFiles = async (files: FileList | null): Promise<void> => {
    if (!files) return;
    for (const file of Array.from(files)) {
      try {
        setBusy(`importando ${file.name}...`);
        const msg = await Books.importFile(file, (m) =>
          setBusy(`${file.name}: ${m}`),
        );
        showSuccessNotification(msg, { durationMs: 5000 });
      } catch (e) {
        showErrorNotification(`Falha ao importar ${file.name}: ${e}`);
      }
    }
    setBusy(null);
    if (fileInput) fileInput.value = "";
  };

  const exportBook = async (b: Books.BookMeta): Promise<void> => {
    try {
      const data = await Books.exportBookData(b.id);
      if (await exportJson(`${safeName(b.title)}.json`, data)) {
        showSuccessNotification("Livro exportado");
      }
    } catch (e) {
      showErrorNotification(`Falha ao exportar: ${e}`);
    }
  };

  const exportAll = async (): Promise<void> => {
    try {
      // same name as the book file (the open book, or the first one)
      const all = Books.getBooks();
      const book = all.find((x) => x.id === Books.getActiveBookId()) ?? all[0];
      const name = book ? safeName(book.title) : "flowstate";
      if (await exportJson(`${name}.json`, await Books.exportAllData())) {
        showSuccessNotification("Backup salvo");
      }
    } catch (e) {
      showErrorNotification(`Falha ao salvar backup: ${e}`);
    }
  };

  const confirm = (title: string, text: string, buttonText: string, fn: () => Promise<void>): void => {
    showSimpleModal({
      title,
      text,
      buttonText,
      execFn: async () => {
        await fn();
        return { status: "success", message: "Feito" };
      },
    });
  };

  return (
    <AnimatedModal
      id="Books"
      title="Livros"
      modalClass="max-w-[760px]"
      beforeShow={refresh}
    >
      <input
        ref={fileInput}
        type="file"
        multiple
        accept=".pdf,.txt,.json,application/pdf,text/plain,application/json"
        class="hidden"
        onChange={(e) => void onFiles(e.currentTarget.files)}
      />
      <div class="flex flex-wrap items-center gap-2">
        <Button
          variant="button"
          fa={{ icon: "fa-file-import", fixedWidth: true }}
          text="importar livro (PDF, TXT ou JSON)"
          onClick={() => fileInput?.click()}
          disabled={busy() !== null}
        />
        <Button
          variant="button"
          fa={{ icon: "fa-save", fixedWidth: true }}
          text="salvar backup"
          onClick={() => void exportAll()}
          disabled={books().length === 0}
        />
      </div>
      <label class="flex items-center gap-2 text-sub">
        cor dos parágrafos pulados (shift+enter)
        <input
          type="color"
          value={Books.getSkippedColor()}
          onInput={(e) => Books.setSkippedColor(e.currentTarget.value)}
        />
        <Button
          variant="text"
          text="padrão"
          onClick={() => Books.setSkippedColor(Books.DEFAULT_SKIPPED_COLOR)}
        />
      </label>
      <Show when={busy() !== null}>
        <div class="text-main">{busy()}</div>
      </Show>

      <div class="grid gap-3">
        <Show
          when={books().length > 0}
          fallback={
            <div class="text-sub">
              Nenhum livro ainda. Importe um PDF ou TXT, ou um JSON salvo pelo
              Flow State.
            </div>
          }
        >
          <For each={books()}>
            {(b) => {
              const pct = (): number => {
                Books.libraryVersion();
                return Books.progressPercent(b);
              };
              const active = (): boolean => {
                Books.libraryVersion();
                return Books.getActiveBookId() === b.id;
              };
              return (
                <div
                  class="grid gap-2 rounded p-3"
                  classList={{
                    "bg-sub-alt": true,
                    "outline-2 outline-main": active(),
                  }}
                >
                  <div class="flex items-center gap-2">
                    <div class="flex-1 truncate text-lg text-text">{b.title}</div>
                    <div class="text-sub">{pct().toFixed(1)}%</div>
                  </div>
                  <div class="h-1 w-full rounded bg-bg">
                    <div
                      class="h-1 rounded bg-main"
                      style={{ width: `${Math.min(100, pct())}%` }}
                    />
                  </div>
                  <div class="text-sm text-sub">
                    {Math.round(Books.netWpm(b.stats))} ppm ·{" "}
                    {Books.accuracy(b.stats).toFixed(1)}% precisão ·{" "}
                    {formatTime(b.stats.ms)} digitando · parágrafo{" "}
                    {Math.min(b.pos.p + 1, b.paraCount)} de {b.paraCount}
                    {b.language !== undefined ? ` · ${b.language}` : ""}
                  </div>
                  <div class="flex flex-wrap gap-2">
                    <Button
                      variant="button"
                      fa={{ icon: "fa-play", fixedWidth: true }}
                      text={b.pos.p > 0 || b.pos.w > 0 ? "continuar" : "começar"}
                      class="flex-1"
                      onClick={() => void start(b.id)}
                    />
                    <Button
                      variant="button"
                      fa={{ icon: "fa-backward", fixedWidth: true }}
                      balloon={{ text: "voltar um parágrafo" }}
                      onClick={() => void Books.moveParagraph(b.id, -1)}
                    />
                    <Button
                      variant="button"
                      fa={{ icon: "fa-forward", fixedWidth: true }}
                      balloon={{ text: "pular um parágrafo" }}
                      onClick={() => void Books.moveParagraph(b.id, 1)}
                    />
                    <Button
                      variant="button"
                      fa={{ icon: "fa-file-download", fixedWidth: true }}
                      balloon={{ text: "exportar livro e progresso" }}
                      onClick={() => void exportBook(b)}
                    />
                    <Button
                      variant="button"
                      fa={{ icon: "fa-undo", fixedWidth: true }}
                      balloon={{ text: "zerar progresso" }}
                      onClick={() =>
                        confirm(
                          "Zerar progresso",
                          `Zerar o progresso e as estatísticas de "${b.title}"?`,
                          "zerar",
                          () => Books.resetBook(b.id),
                        )
                      }
                    />
                    <Button
                      variant="button"
                      fa={{ icon: "fa-trash", fixedWidth: true }}
                      balloon={{ text: "apagar livro" }}
                      onClick={() =>
                        confirm(
                          "Apagar livro",
                          `Apagar "${b.title}" e o progresso dele? Exporte antes se quiser guardar.`,
                          "apagar",
                          () => Books.deleteBook(b.id),
                        )
                      }
                    />
                  </div>
                </div>
              );
            }}
          </For>
        </Show>
      </div>

      <Separator />
      <div class="text-em-xs text-sub">
        Um parágrafo por vez, com a página do livro em volta: os já digitados
        ficam acima (palavras erradas em vermelho) e os próximos abaixo. Ao
        digitar a última palavra, o ↵ no fim do parágrafo acende: Enter conclui e
        o próximo entra. Enter antes do fim encerra o parágrafo (o que faltou
        fica marcado), Shift+Enter pula (fica na cor de pulados e
        não conta tempo), Tab recomeça, ← → folheiam as páginas. PPM líquido: só
        palavras certas (÷5), contando só o tempo digitando: uma pausa de mais
        de 2 s entre teclas não conta. Precisão: teclas certas ÷ teclas
        digitadas, incluindo erros apagados.
        {isDesktop()
          ? " Os livros ficam salvos na pasta de dados do app."
          : " No navegador os livros ficam no armazenamento local."}
      </div>
    </AnimatedModal>
  );
}
