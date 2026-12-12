import { afterEach, describe, expect, it } from "vitest";

import { getLang, setLang, startI18n, tr } from "../../src/ts/flowstate/i18n";
import { EN } from "../../src/ts/flowstate/i18n-en";

describe("i18n (PT → EN)", () => {
  afterEach(() => setLang("pt"));

  it("em português devolve o texto original", () => {
    setLang("pt");
    expect(tr("abrir livros")).toBe("abrir livros");
  });

  it("traduz textos fixos, mantendo os espaços em volta", () => {
    setLang("en");
    expect(getLang()).toBe("en");
    expect(tr("abrir livros")).toBe("open books");
    expect(tr(" ppm")).toBe(" wpm");
    expect(
      tr(
        "Nenhum livro ainda. Importe um PDF ou TXT,\n  ou um JSON salvo pelo Flow State.",
      ),
    ).toBe("No books yet. Import a PDF or TXT, or a JSON saved by Flow State.");
  });

  it("traduz modelos com partes variáveis", () => {
    setLang("en");
    expect(tr("12 mudança(s)")).toBe("12 change(s)");
    expect(tr('"Dom Casmurro" importado (340 parágrafos)')).toBe(
      '"Dom Casmurro" imported (340 paragraphs)',
    );
    expect(tr("Versão do EPKL: EPKL_1-4-2 (2026-11-30)")).toBe(
      "EPKL version: EPKL_1-4-2 (2026-11-30)",
    );
    expect(tr("Colemak · Cmk-eD-De · alemão")).toBe(
      "Colemak · Cmk-eD-De · German",
    );
  });

  it("não mexe em texto sem tradução", () => {
    setLang("en");
    expect(tr("O livro de teste")).toBe("O livro de teste");
  });

  it("todo modelo do dicionário casa com ele mesmo", () => {
    setLang("en");
    for (const [pt, en] of Object.entries(EN)) {
      const sample = pt.replace(/\{(\d)\}/g, (_, i: string) => `X${i}`);
      const want = en.replace(/\{(\d)\}/g, (_, i: string) => `X${i}`);
      expect(tr(sample)).toBe(want);
    }
  });

  it("traduz a tela e desfaz ao voltar para o português", () => {
    document.body.innerHTML =
      '<div><span id="a">abrir livros</span><input id="b" placeholder="nome do seu layout"><div data-i18n-skip><span id="w">página</span></div><div data-fs-par><span id="c">página</span><span id="d" data-i18n> ppm</span></div></div>';
    startI18n();
    setLang("en");
    expect(document.getElementById("a")?.textContent).toBe("open books");
    expect(document.getElementById("b")?.getAttribute("placeholder")).toBe(
      "your layout's name",
    );
    expect(document.getElementById("w")?.textContent).toBe("página");
    expect(document.getElementById("c")?.textContent).toBe("página");
    expect(document.getElementById("d")?.textContent).toBe(" wpm");
    setLang("pt");
    expect(document.getElementById("a")?.textContent).toBe("abrir livros");
    expect(document.getElementById("b")?.getAttribute("placeholder")).toBe(
      "nome do seu layout",
    );
    expect(document.getElementById("d")?.textContent).toBe(" ppm");
  });
});
