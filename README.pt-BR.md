# Flow State

🌐 [English](README.md) | **Português**

**Leia livros digitando.** Você importa um livro em PDF ou TXT e ele vira uma
página onde se digita um parágrafo por vez: enquanto treina a digitação, você
lê o livro.

**▶ Usar online:** https://madcataudiolab.github.io/flow-state/
**⬇ Baixar para Windows:** [Releases](https://github.com/MadCatAudioLab/flow-state/releases/latest) (instalador `Flow State_x.y.z_x64-setup.exe`)

> **Flow State é um fork do [Monkeytype](https://monkeytype.com)**
> ([código no GitHub](https://github.com/monkeytypegame/monkeytype)).
> Todo o motor de digitação, os temas, as fontes, os sons e as configurações
> vêm do trabalho incrível do Monkeytype e da sua comunidade. Este projeto não é
> afiliado ao Monkeytype nem endossado por ele. Se você gosta de digitar,
> **use e apoie o Monkeytype original**.

---

## Obrigado, Monkeytype 💛

Este app só existe porque o Monkeytype é software livre. Muito obrigado:

- a **[Miodec](https://github.com/Miodec)**, criador do Monkeytype, por ter feito
  o teste de digitação mais bonito e fluido da internet e por tê-lo publicado
  sob a GPL-3.0;
- a **todos os [contribuidores do Monkeytype](https://github.com/monkeytypegame/monkeytype/graphs/contributors)**,
  que escreveram o motor, o cursor suave, os temas, as fontes, os idiomas, os
  layouts e os sons que o Flow State usa;
- a quem cria **temas** para o Monkeytype: as dezenas de temas que você encontra
  nas configurações são deles;
- à **comunidade do Monkeytype** no [Discord](https://www.discord.gg/monkeytype),
  no [Reddit](https://www.reddit.com/r/monkeytype/) e nas
  [discussões do GitHub](https://github.com/monkeytypegame/monkeytype/discussions);
- a [Montydrei](https://www.reddit.com/user/montydrei), pelo nome "Monkeytype",
  e a todos que deram ideias no
  [post original do protótipo](https://www.reddit.com/r/MechanicalKeyboards/comments/gc6wx3/experimenting_with_a_completely_new_type_of/).

**Apoie o Monkeytype:** [doação no Ko-fi](https://ko-fi.com/monkeytype) ·
[Patreon](https://www.patreon.com/monkeytype) ·
[loja de camisetas](https://www.monkeytype.store/) ·
[monkeytype.com](https://monkeytype.com) ·
[github.com/monkeytypegame/monkeytype](https://github.com/monkeytypegame/monkeytype)

O README original do Monkeytype está preservado em
[docs/README-monkeytype.md](docs/README-monkeytype.md), com os créditos e as
tecnologias do projeto original.

### Também obrigado a

- **[AgileFingers](https://www.agilefingers.com/)**, pela inspiração no jeito de
  digitar (o comportamento foi reproduzido no motor do Monkeytype, sem usar
  código do AgileFingers, que não tem relação com este projeto);
- **[pdf.js](https://mozilla.github.io/pdf.js/)** (Mozilla), que lê os PDFs;
- **[Tauri](https://tauri.app/)**, que transforma o site num app leve para
  Windows;
- **[SolidJS](https://www.solidjs.com/)**, **[Vite](https://vitejs.dev/)**,
  **[TanStack](https://tanstack.com/)**, **[Tailwind](https://tailwindcss.com/)**,
  **[Font Awesome](https://fontawesome.com/)**, **[Howler.js](https://howlerjs.com/)**
  e todas as bibliotecas livres que o Monkeytype usa;
- **[EPKL (EPiKaL Portable Keyboard Layout)](https://github.com/DreymaR/BigBagKbdTrixPKL)**,
  de Øystein "DreymaR" Bech-Aase, parte do
  **[Big Bag of Keyboard Tricks](https://dreymar.colemak.org/)**, baseado no
  **[PKL (Portable Keyboard Layout)](https://pkl.sourceforge.net/)** de Máté
  Farkas. Os layouts, teclas mortas, camadas Extend, Compose e PowerStrings do
  editor de layouts EPKL são os arquivos do EPKL, usados e reempacotados com a
  autorização do DreymaR (GPL-3.0). Veja [Layouts EPKL](#layouts-epkl);
- às fontes livres incluídas (Roboto Mono, Lexend Deca, Fira Code, JetBrains
  Mono, OpenDyslexic e outras), cada uma com sua própria licença.

---

## Ainda é um fork? Sim.

O código do Flow State parte do código do Monkeytype e continua sob a mesma
licença (GPL-3.0). O repositório não foi criado com o botão "Fork" do GitHub
porque ele começou como uma cópia modificada, sem o histórico do Monkeytype,
mas, no sentido do software livre, é um fork: um projeto derivado, com outro
objetivo, que dá crédito e mantém a licença do original.

## O que muda em relação ao Monkeytype

O Monkeytype é um **teste de digitação**: palavras aleatórias, citações,
modos de tempo, ranking e conta. O Flow State usa o mesmo motor para outra
coisa: **digitar livros inteiros**, no seu ritmo.

| | Monkeytype | Flow State |
|---|---|---|
| Texto | palavras aleatórias, citações, modos de tempo | **o seu livro** (PDF, TXT ou backup JSON) |
| Unidade | um teste curto | **um parágrafo por vez**, numa página de 20 parágrafos (os digitados acima, os próximos abaixo) |
| Erros | letras sobrando ficam na palavra | **estilo AgileFingers**: cada tecla consome um caractere; tecla errada no lugar do espaço marca o erro em vermelho no vão e o cursor segue |
| Fim do parágrafo | o teste acaba sozinho | **o ↵ exige Enter**: depois da última palavra, o parágrafo espera você apertar Enter |
| Resultado | tela de resultado | um carimbo discreto com o **ppm** ao lado do parágrafo; sem tela entre os parágrafos |
| Pausas | não tem | **relógio de sessão** com aviso de pausa (padrão: 45 min digitando, 5 min de pausa; ajustável) |
| Página | uma linha de texto | página de livro justificada, com rolagem livre pela roda do mouse e folheio com ← → |
| Conta, ranking, anúncios, servidor | sim | **não**: tudo fica no seu aparelho |
| Idioma do livro | escolhido à mão | detectado ao importar o livro |

### Layouts EPKL

No menu da esquerda, **layouts EPKL** abre um editor visual dos layouts do
[EPKL](https://github.com/DreymaR/BigBagKbdTrixPKL): escolha um dos layouts
prontos (Colemak-DH, Canary, Graphite, Boo e muitos outros), arraste teclas
para trocá-las de lugar e clique numa tecla para escrever o que ela faz em cada
camada (normal, Shift, AltGr, Extend 1 a 4). Ligando "usar este layout na
digitação", o Flow State passa a digitar com ele, com tudo o que o EPKL faz:
AltGr, teclas mortas, Extend, Compose, Repeat, PowerStrings, Shift fixo e
tocar/segurar. Assim dá para treinar o layout no navegador antes de instalar.

Quando estiver bom, **baixar EPKL completo** entrega o Release oficial mais
recente do EPKL, sem mudanças nos arquivos originais, mais:

- `Layouts\_FlowState\<nome>\Layout.ini` (o seu layout, com imagens de ajuda);
- `EPKL_Layouts_Override.ini`, que deixa o seu layout ativo (QWERTY como 2º,
  se marcado);
- `EPKL_Settings_Override.ini`, se você mudou alguma configuração;
- `LEIA-ME_FlowState.txt` (`README_FlowState.txt` com a interface em
  inglês), com estes créditos e a lista de mudanças.

O site guarda uma cópia do Release oficial (o GitHub não deixa o navegador
baixá-lo direto) e a atualiza toda semana pelo
[`pages.yml`](.github/workflows/pages.yml). O motor que imita o EPKL fica em
[`frontend/src/ts/epkl/`](frontend/src/ts/epkl/) e lê os próprios `.ini` do
EPKL, empacotados por [`scripts/epkl-bundle.mjs`](scripts/epkl-bundle.mjs).

Os modos do Monkeytype (words, time, quote, zen, custom), as citações, os
desafios e o login foram removidos. Os temas, as fontes, os sons, o cursor e a
maior parte das configurações continuam lá.

### Idioma da interface

A interface do Flow State está em **português** e em **inglês**. O ícone 🌐
no menu da esquerda troca o idioma, e a escolha fica guardada. Na primeira
visita, o Flow State usa português se o navegador estiver em português e
inglês nos outros casos. O texto dos livros nunca é traduzido. As partes que
vêm do Monkeytype (configurações, temas, linha de comando) continuam em inglês,
como no original.

### Atalhos

| Tecla | O que faz |
|---|---|
| Enter | conclui o parágrafo no fim; antes do fim, encerra ali (o resto conta como erro) |
| Shift+Enter | pula o parágrafo (marcado como lido) |
| Tab | recomeça o parágrafo; no início dele, volta ao anterior |
| Backspace no início | volta ao parágrafo anterior |
| ← → | folheiam as páginas do livro |
| Roda do mouse | percorre a página |

Cálculos: **ppm líquido** = caracteres das palavras certas ÷ 5 ÷ minutos;
pausas de mais de 2 s entre teclas não contam como tempo; **precisão** = teclas
certas ÷ teclas digitadas.

## Para quem é

- quem quer **ler e treinar digitação ao mesmo tempo**, com livros de verdade
  em vez de palavras soltas;
- estudantes e concurseiros que aprendem melhor **copiando o texto**;
- quem treina digitação em **português** (acentos e cedilha) ou em outro idioma
  com o livro que quiser;
- quem gosta do visual limpo do Monkeytype, mas quer sessões longas e calmas,
  com lembrete de pausa, sem ranking e sem conta.

## Online ou no computador

- **Online** (GitHub Pages): abra o link e importe um livro. Os livros e o
  progresso ficam guardados **só no seu navegador** (IndexedDB), no aparelho
  em que você estiver. Use "salvar backup" no painel de livros para levar o
  progresso para outro aparelho.
- **App para Windows** (Tauri): baixe o instalador nos
  [Releases](https://github.com/MadCatAudioLab/flow-state/releases/latest) e
  instale. Funciona **sem internet**. Os dados ficam em
  `%APPDATA%\com.victornery.flowstate.mt\`. O instalador não é assinado, então
  o Windows pode mostrar o aviso do SmartScreen: clique em "Mais informações" e
  "Executar assim mesmo".

O backup em JSON funciona nas duas versões.

## Desenvolvimento

Requisitos: Node 24 e pnpm 11 (o repositório é o monorepo do Monkeytype; só o
`frontend` e o `desktop` são usados).

```sh
pnpm install
# site (a pasta frontend/dist)
RECAPTCHA_SITE_KEY=none BACKEND_URL=http://127.0.0.1:1 \
  pnpm exec turbo run build --filter @monkeytype/frontend --env-mode=loose
# app para Windows (precisa de Rust e das Build Tools do Visual Studio)
cd desktop && npm install && npm run dist
```

- `FLOWSTATE_BASE=/flow-state/` gera o site para uma subpasta (como no GitHub
  Pages); sem ela, o site fica na raiz (é o que o app usa).
- Código próprio do Flow State: `frontend/src/ts/flowstate/` (livros, PDF,
  rodadas, armazenamento, idioma da interface),
  `frontend/src/ts/components/pages/test/BookPage.tsx`,
  `frontend/src/ts/components/layout/header/` e `desktop/` (Tauri).
- Traduções: o código é escrito em português; os textos em inglês ficam em
  [`frontend/src/ts/flowstate/i18n-en.ts`](frontend/src/ts/flowstate/i18n-en.ts).
  Um texto novo em português na tela precisa da linha em inglês lá.
- A cada push na `main`, o site é publicado pelo workflow
  [`pages.yml`](.github/workflows/pages.yml). Uma tag `vX.Y.Z` gera o instalador
  e o release pelo [`desktop.yml`](.github/workflows/desktop.yml).

## Licença

[GPL-3.0](LICENSE), a mesma do Monkeytype.
Copyright do código original © Miodec e contribuidores do Monkeytype.
Modificações do Flow State © Victor Nery (MadCatAudioLab).

Pela GPL, qualquer pessoa pode usar, estudar, modificar e redistribuir este
código, desde que mantenha a mesma licença e os créditos.
