# Flow State (powered by Monkeytype)

Flow State em cima do Monkeytype: motor de digitação, temas, fontes e todas as
configurações do Monkeytype, mais os livros do Flow State.

## Gerar o app (Windows)
Pré-requisitos: Node.js, Rust e Visual Studio Build Tools (você já tem).
Abra o terminal nesta pasta e rode:

```
npm install
npm run dist
```

O executável fica em `src-tauri\target\release\` e o instalador em
`src-tauri\target\release\bundle\nsis\`. Depois de copiar os dois para fora,
`node_modules` e `src-tauri\target` podem ser apagadas (o próximo build recria). `npm run app` abre em modo de teste.
A pasta `web` já vem pronta (é o site do Monkeytype compilado com as mudanças).

## Livros
- Ícone de **livro** no topo: importar PDF, TXT ou JSON (backup, livro exportado
  ou o progresso do Flow State antigo). O idioma é detectado na importação.
- Página do livro (20 parágrafos): os já digitados ficam acima, com os erros em
  vermelho, um ↵ no fim e o carimbo (PPM · precisão · tempo). Os próximos abaixo.
- Um parágrafo por vez, sem tela de resultado entre eles.
- **Enter** encerra o parágrafo. Antes do fim, o resto fica vermelho e conta como
  erro; **Backspace** logo em seguida reabre o parágrafo onde parou.
- **Shift+Enter** pula: o parágrafo fica marcado como lido (amarelo, cor ajustável
  no painel de livros) e não conta tempo.
- **Tab** recomeça o parágrafo; no início dele, volta ao anterior (a tentativa
  descartada sai das contas). **Backspace** no início também volta.
- **← →** folheiam o livro. Voltar/avançar parágrafo, exportar, zerar e apagar
  ficam no painel do livro. Backup e exportação saem com o nome do livro.
- Na primeira vez, o progresso do Flow State 2 (%APPDATA%\com.victornery.flowstate)
  é importado sozinho.

## Números
- **PPM**: líquido (palavras certas ÷ 5 por minuto). Na rodada de livro, uma pausa
  de mais de 2 s entre teclas não conta como tempo, no resultado e no PPM ao vivo.
- **Precisão**: teclas certas ÷ teclas digitadas, incluindo erros apagados.
- O painel mostra PPM, precisão e tempo acumulados por livro.

## Onde ficam os dados
`%APPDATA%\com.victornery.flowstate.mt\`: `library.json` (progresso, com cópia
`.json.bak`) e `books\` (texto dos livros). Configurações do Monkeytype
(tema, fonte etc.) ficam no armazenamento do app e vão junto no **salvar backup**.

## Código-fonte e licença
Baseado no Monkeytype (https://github.com/monkeytypegame/monkeytype), commit
`e38b053`, licença GPL-3.0. O código-fonte completo do fork (monorepo do
Monkeytype + mudanças, com histórico git das mudanças em `flowstate-monkeytype.patch`)
está em `fonte-completa.zip`. Para recompilar o site: Node 24 + pnpm,
`pnpm install`, copie `frontend/src/ts/constants/firebase-config-example.ts` para
`firebase-config.ts` e `firebase-config-live.ts`, e rode
`RECAPTCHA_SITE_KEY=x BACKEND_URL=http://127.0.0.1:9 pnpm build-fe`; depois
`npm run dist` nesta pasta copia o site novo para `web`.
Uso pessoal: sem obrigações. Se distribuir o app, o código também precisa ser
distribuído sob GPL-3.0.
