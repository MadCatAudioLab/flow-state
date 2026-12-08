// Flow State: about page. No calls to Monkeytype's servers (the original
// page fetched global stats and showed errors offline).
import { JSXElement } from "solid-js";

import { H2 } from "../common/Headers";

export function AboutPage(): JSXElement {
  return (
    <div class="mx-auto grid w-full max-w-[48rem] gap-6 pt-8 leading-relaxed">
      <section class="text-center text-sub">
        <div class="text-3xl text-text">Flow State</div>
        <div class="mt-2">digitação de livros, parágrafo por parágrafo</div>
      </section>
      <section class="grid gap-2 text-sub">
        <H2 text="como funciona" fa={{ icon: "fa-book" }} />
        <p>
          Abra um livro pelo ícone de livro na barra da esquerda e digite o
          parágrafo que aparece em destaque. Cada tecla vale um caractere: uma
          tecla errada conta como erro e o cursor segue em frente. No fim do
          parágrafo, aperte Enter. O progresso, a velocidade (ppm) e a precisão
          ficam salvos no seu aparelho (no app, numa pasta do computador; online, no
          próprio navegador).
        </p>
        <p>
          A lâmpada mostra os atalhos. O relógio à direita mede o tempo
          digitando na sessão e avisa a hora de uma pausa.
        </p>
      </section>
      <section class="grid gap-2 text-sub">
        <H2 text="créditos" fa={{ icon: "fa-heart" }} />
        <p>
          Flow State é construído sobre o{" "}
          <a href="https://github.com/monkeytypegame/monkeytype" target="_blank" rel="noreferrer noopener">
            Monkeytype
          </a>
          {" "}(
          <a href="https://monkeytype.com" target="_blank" rel="noreferrer noopener">
            monkeytype.com
          </a>
          ), de Miodec e colaboradores, distribuído sob a licença{" "}
          <a href="https://www.gnu.org/licenses/gpl-3.0.html" target="_blank" rel="noreferrer noopener">
            GPL-3.0
          </a>
          . Esta versão também é GPL-3.0 e vem sem garantia.
        </p>
        <p>
          Código-fonte, instalador para Windows e agradecimentos:{" "}
          <a href="https://github.com/MadCatAudioLab/flow-state" target="_blank" rel="noreferrer noopener">
            github.com/MadCatAudioLab/flow-state
          </a>
          .
        </p>
      </section>
    </div>
  );
}
