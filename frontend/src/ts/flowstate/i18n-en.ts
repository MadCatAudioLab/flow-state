// Flow State: textos da interface em inglês (PT → EN).
// Chave = o texto em português como aparece na tela (espaços juntados).
// {0}, {1}… marcam partes que mudam (números, nomes); o inglês usa as mesmas.
// Textos que já vêm do Monkeytype estão em inglês e não entram aqui.

export const EN: Record<string, string> = {
  // ── menu da esquerda, dicas e pausas ──
  livros: "books",
  "layouts EPKL": "EPKL layouts",
  dicas: "tips",
  pausas: "breaks",
  "como usar": "how to use",
  digitar: "typing",
  "cada tecla vale um caractere; a palavra avança sozinha":
    "each key counts as one character; the word moves on by itself",
  "tecla errada no espaço": "wrong key on a space",
  "conta erro, aparece em vermelho e pula para a próxima palavra":
    "counts as an error, shows in red and jumps to the next word",
  "↵ enter": "↵ enter",
  "conclui o parágrafo no fim; antes do fim, encerra ali":
    "finishes the paragraph at the end; before the end, stops it there",
  "pula o parágrafo": "skips the paragraph",
  "recomeça o parágrafo (no início, volta ao anterior)":
    "restarts the paragraph (at its start, goes back to the previous one)",
  "- recomeça o parágrafo (no início, volta ao anterior)":
    "- restart the paragraph (at its start, go back to the previous one)",
  "- linha de comando": "- command line",
  "backspace no início": "backspace at the start",
  "volta ao parágrafo anterior": "goes back to the previous paragraph",
  "folheiam o livro página a página": "flip through the book page by page",
  "roda do mouse": "mouse wheel",
  "percorre a página livremente": "scrolls freely through the page",
  "relógio (à direita)": "clock (on the right)",
  "tempo digitando na sessão; clique para ajustar o aviso de pausa":
    "time spent typing this session; click to set the break reminder",
  "Você está digitando há {0} min. Que tal uma pausa de {1} min? Levante, alongue as mãos e descanse os olhos.":
    "You have been typing for {0} min. How about a {1} min break? Stand up, stretch your hands and rest your eyes.",
  "hora da pausa": "break time",
  "tempo digitando nesta sessão": "time spent typing this session",
  "avisar depois de": "remind me after",
  personalizado: "custom",
  "pausa de": "break of",
  "Parar por esse tempo zera o relógio. O padrão é 45 min de digitação e 5 min de pausa.":
    "Stopping for that long resets the clock. The default is 45 min of typing and a 5 min break.",
  "zerar agora": "reset now",

  // ── livros ──
  Livros: "Books",
  "Não foi possível abrir o livro: {0}": "Could not open the book: {0}",
  "Falha ao importar {0}: {1}": "Failed to import {0}: {1}",
  "Livro exportado": "Book exported",
  "Falha ao exportar: {0}": "Failed to export: {0}",
  "Backup salvo": "Backup saved",
  "Falha ao salvar backup: {0}": "Failed to save backup: {0}",
  "importar livro (PDF, TXT ou JSON)": "import book (PDF, TXT or JSON)",
  "salvar backup": "save backup",
  "cor dos parágrafos pulados (shift+enter)":
    "color of skipped paragraphs (shift+enter)",
  padrão: "default",
  "padrão ({0})": "default ({0})",
  "Nenhum livro ainda. Importe um PDF ou TXT, ou um JSON salvo pelo Flow State.":
    "No books yet. Import a PDF or TXT, or a JSON saved by Flow State.",
  "ppm ·": "wpm ·",
  "% precisão ·": "% accuracy ·",
  "digitando · parágrafo": "typing · paragraph",
  de: "of",
  continuar: "continue",
  começar: "start",
  "voltar um parágrafo": "back one paragraph",
  "pular um parágrafo": "skip one paragraph",
  "exportar livro e progresso": "export book and progress",
  "zerar progresso": "reset progress",
  "Zerar progresso": "Reset progress",
  'Zerar o progresso e as estatísticas de "{0}"?':
    'Reset the progress and stats of "{0}"?',
  zerar: "reset",
  "apagar livro": "delete book",
  "Apagar livro": "Delete book",
  'Apagar "{0}" e o progresso dele? Exporte antes se quiser guardar.':
    'Delete "{0}" and its progress? Export it first if you want to keep it.',
  apagar: "delete",
  "Um parágrafo por vez, com a página do livro em volta: os já digitados ficam acima (palavras erradas em vermelho) e os próximos abaixo. Ao digitar a última palavra, o ↵ no fim do parágrafo acende: Enter conclui e o próximo entra. Enter antes do fim encerra o parágrafo (o que faltou fica marcado), Shift+Enter pula (fica na cor de pulados e não conta tempo), Tab recomeça, ← → folheiam as páginas. PPM líquido: só palavras certas (÷5), contando só o tempo digitando: uma pausa de mais de 2 s entre teclas não conta. Precisão: teclas certas ÷ teclas digitadas, incluindo erros apagados.":
    "One paragraph at a time, with the book page around it: the ones already typed stay above (wrong words in red) and the next ones below. When you type the last word, the ↵ at the end of the paragraph lights up: Enter finishes it and the next one comes in. Enter before the end stops the paragraph (what was left is marked), Shift+Enter skips it (shown in the skipped color, no time counted), Tab restarts, ← → flip the pages. Net WPM: only correct words (÷5), counting only the time spent typing: a pause of more than 2 s between keys does not count. Accuracy: correct keys ÷ keys typed, including erased errors.",
  "Os livros ficam salvos na pasta de dados do app.":
    "Books are saved in the app's data folder.",
  "No navegador os livros ficam no armazenamento local.":
    "In the browser, books are kept in local storage.",
  "{0}h {1}min": "{0}h {1}min",
  "importando {0}...": "importing {0}...",
  "Flow State: erro ao ler a biblioteca: {0}":
    "Flow State: error reading the library: {0}",
  "Flow State: erro ao salvar: {0}": "Flow State: error saving: {0}",
  "arquivo do livro não encontrado": "book file not found",
  "nenhum texto encontrado": "no text found",
  "Progresso do Flow State antigo importado: {0}":
    "Progress from the old Flow State imported: {0}",
  "lendo página {0} de {1}": "reading page {0} of {1}",
  '"{0}" importado ({1} parágrafos)': '"{0}" imported ({1} paragraphs)',
  "{0} livro(s) restaurado(s)": "{0} book(s) restored",
  '"{0}" importado do Flow State antigo':
    '"{0}" imported from the old Flow State',
  "arquivo JSON não reconhecido": "JSON file not recognized",
  "livro não encontrado": "book not found",
  "Este livro já foi concluído. Zere o progresso para recomeçar.":
    "This book is already finished. Reset the progress to start over.",
  "Progresso do livro salvo": "Book progress saved",
  "Livro concluído: {0}! 🎉": "Book finished: {0}! 🎉",

  // ── página do livro e resultado ──
  "lido · pulado": "read · skipped",
  ppm: "wpm",
  página: "page",
  "· parágrafo": "· paragraph",
  precisão: "accuracy",
  tempo: "time",
  "· página": "· page",
  "· ← → folheia · Esc ou qualquer tecla volta ao ponto atual":
    "· ← → flip · Esc or any key goes back to where you are",
  "Nenhum livro aberto. Importe um PDF ou TXT, ou continue um livro.":
    "No book open. Import a PDF or TXT, or continue a book.",
  "abrir livros": "open books",
  "lido ·": "read ·",
  "ppm e": "wpm and",
  "% de precisão no livro ·": "% accuracy in the book ·",
  continua: "continues",

  // ── sobre ──
  "digitação de livros, parágrafo por parágrafo":
    "typing books, paragraph by paragraph",
  "como funciona": "how it works",
  "Abra um livro pelo ícone de livro na barra da esquerda e digite o parágrafo que aparece em destaque. Cada tecla vale um caractere: uma tecla errada conta como erro e o cursor segue em frente. No fim do parágrafo, aperte Enter. O progresso, a velocidade (ppm) e a precisão ficam salvos no seu aparelho (no app, numa pasta do computador; online, no próprio navegador).":
    "Open a book with the book icon on the left bar and type the highlighted paragraph. Each key counts as one character: a wrong key counts as an error and the cursor moves on. At the end of the paragraph, press Enter. Progress, speed (wpm) and accuracy are saved on your device (in the app, in a folder on your computer; online, in the browser itself).",
  "A lâmpada mostra os atalhos. O relógio à direita mede o tempo digitando na sessão e avisa a hora de uma pausa.":
    "The light bulb shows the shortcuts. The clock on the right measures the time spent typing this session and tells you when to take a break.",
  créditos: "credits",
  "Flow State é construído sobre o": "Flow State is built on",
  "), de Miodec e colaboradores, distribuído sob a licença":
    "), by Miodec and contributors, distributed under the",
  ". Esta versão também é GPL-3.0 e vem sem garantia.":
    " license. This version is also GPL-3.0 and comes with no warranty.",
  "Código-fonte, instalador para Windows e agradecimentos:":
    "Source code, Windows installer and acknowledgements:",

  // ── rodapé ──
  "o EPKL está interceptando o teclado; clique para soltar e voltar ao teclado normal":
    "EPKL is intercepting the keyboard; click to release it and go back to the normal keyboard",
  "· release": "· release",

  // ── editor EPKL: página ──
  "letra ou texto": "letter or text",
  "tecla morta (acento)": "dead key (accent)",
  "atalho / comando (AHK)": "shortcut / command (AHK)",
  "código Unicode": "Unicode code",
  "repetir a última letra": "repeat the last letter",
  "o que o Windows dá (##)": "what Windows gives (##)",
  "sintaxe EPKL livre": "free EPKL syntax",
  "nenhum layout com esse nome aqui": "no layout with that name here",
  "ou escreva um texto (vários caracteres, emoji, kaomoji…)":
    "or type a text (several characters, emoji, kaomoji…)",
  "pôr na tecla": "put on key",
  "clique num item para pôr em {0} (camada {1}), ou arraste o item até qualquer tecla":
    "click an item to put it on {0} (layer {1}), or drag the item onto any key",
  "escolha uma tecla no teclado e clique num item, ou arraste o item até a tecla (camada {0})":
    "pick a key on the keyboard and click an item, or drag the item onto the key (layer {0})",
  "escolha uma tecla no teclado (clique nela) ou arraste o item até ela":
    "pick a key on the keyboard (click it) or drag the item onto it",
  "Não foi possível carregar os arquivos do EPKL ({0}).":
    "Could not load the EPKL files ({0}).",
  "você está só vendo outro layout: aplique-o ou volte ao seu antes de mudar teclas":
    "you are only previewing another layout: apply it or go back to yours before changing keys",
  "Não deu para juntar o EPKL aqui (o GitHub não deixa o navegador baixar o ZIP dele por fora do site publicado). Use o outro botão: ele abre o download no GitHub e baixa à parte o seu layout.":
    "Could not put EPKL together here (GitHub does not let the browser download its ZIP outside the published site). Use the other button: it opens the download on GitHub and downloads your layout separately.",
  "Erro ao montar o ZIP: {0}": "Error building the ZIP: {0}",
  "O EPKL está baixando pelo GitHub. Extraia o ZIP dele e depois copie para dentro da pasta os arquivos do ZIP do seu layout, aceitando substituir.":
    "EPKL is downloading from GitHub. Extract its ZIP, then copy the files from your layout's ZIP into that folder, accepting to replace.",
  "Não deu para abrir o arquivo: {0}": "Could not open the file: {0}",
  "Monte o seu layout de teclado com as ferramentas do":
    "Build your keyboard layout with the tools of",
  "do DreymaR: escolha um layout pronto, arraste teclas para trocá-las de lugar e clique numa tecla para escrever o que ela faz. Teste aqui embaixo ou ligue “usar na digitação” para treinar no Flow State. Quando estiver bom, baixe o EPKL completo com o layout já ativado.":
    "by DreymaR: pick a ready-made layout, drag keys to swap them and click a key to write what it does. Test it below or turn on “use for typing” to practice in Flow State. When it feels right, download the full EPKL with the layout already active.",
  "carregando os arquivos do EPKL…": "loading the EPKL files…",
  "procurar entre {0} layouts do EPKL (ex.: colemak, canary, português)":
    "search {0} EPKL layouts (e.g. colemak, canary, portuguese)",
  "clique numa variação para vê-la no teclado abaixo; nada muda até você aplicar.":
    "click a variant to see it on the keyboard below; nothing changes until you apply it.",
  aplicar: "apply",
  "voltar ao meu layout": "back to my layout",
  "resetar o editor": "reset the editor",
  "apaga o layout guardado neste navegador e volta ao padrão":
    "deletes the layout saved in this browser and goes back to the default",
  "Resetar o editor? Apaga o layout guardado neste navegador e volta ao Colemak-DH padrão. Exporte o projeto antes se quiser guardar.":
    "Reset the editor? This deletes the layout saved in this browser and goes back to the default Colemak-DH. Export the project first if you want to keep it.",
  "nome do seu layout": "your layout's name",
  "partiu de": "based on",
  "· teclado": "· keyboard",
  "sem mudanças": "no changes",
  "{0} mudança(s)": "{0} change(s)",
  "incluir QWERTY como 2º layout no EPKL (Ctrl+Shift+2 alterna)":
    "include QWERTY as the 2nd layout in EPKL (Ctrl+Shift+2 switches)",
  "usar este layout na digitação do Flow State":
    "use this layout for typing in Flow State",
  "para de interceptar o teclado (o rodapé também tem este botão)":
    "stops intercepting the keyboard (the footer has this button too)",
  "release: voltar ao teclado normal": "release: back to the normal keyboard",
  "Ligado: no teste do Flow State as teclas passam por este layout, com AltGr, teclas mortas, Extend, Compose e Shift fixo, como no EPKL. Use o Windows em inglês (EUA) para ficar igual ao EPKL de verdade.":
    "On: in the Flow State test, keys go through this layout, with AltGr, dead keys, Extend, Compose and sticky Shift, just like EPKL. Use Windows set to English (US) to match the real EPKL.",
  teclado: "keyboard",
  layout: "layout",
  "arrastar troca a tecla inteira": "dragging swaps the whole key",
  "arrastar troca as funções do Extend": "dragging swaps the Extend functions",
  "teste rápido: clique aqui e digite com o layout (segure Shift, AltGr ou Caps para ver as camadas acima)":
    "quick test: click here and type with the layout (hold Shift, AltGr or Caps to see the layers above)",
  "limpar o teste": "clear the test",
  "tecla morta:": "dead key:",
  "teclas do Windows que o navegador não pode enviar (mídia, mouse, apps); no EPKL instalado elas funcionam":
    "Windows keys the browser cannot send (media, mouse, apps); they work in the installed EPKL",
  "última tecla especial:": "last special key:",
  baixar: "download",
  "baixar EPKL completo com este layout": "download full EPKL with this layout",
  "baixar pelo GitHub do EPKL + arquivo do layout":
    "download from EPKL's GitHub + layout file",
  "importar projeto": "import project",
  "exportar projeto": "export project",
  "EPKL: versão mais recente do Release oficial.":
    "EPKL: latest version of the official Release.",
  do: "from the",
  "Release oficial no GitHub": "official Release on GitHub",
  ", completo, com o seu layout em Layouts\\":
    ", complete, with your layout in Layouts\\",
  "ver os arquivos .ini que vão no download":
    "see the .ini files that go in the download",
  "créditos e licença": "credits and license",
  "é de Øystein “DreymaR” Bech-Aase, parte do":
    "is by Øystein “DreymaR” Bech-Aase, part of the",
  ", e é baseado no PKL (Portable Keyboard Layout) de Máté Farkas. Os layouts, teclas mortas, camadas Extend, Compose e PowerStrings usados aqui são os arquivos do EPKL, usados e reempacotados com a autorização do DreymaR. Licença: GNU GPL v3, a mesma do EPKL e do Flow State.":
    ", and is based on PKL (Portable Keyboard Layout) by Máté Farkas. The layouts, dead keys, Extend layers, Compose and PowerStrings used here are EPKL's own files, used and repackaged with DreymaR's permission. License: GNU GPL v3, the same as EPKL and Flow State.",
  "O que o Flow State muda no pacote: acrescenta a pasta Layouts\\_FlowState\\ com o seu layout (e imagens de ajuda geradas, se você mudou teclas), um EPKL_Layouts_Override.ini que o deixa ativo, um EPKL_Settings_Override.ini se você mudou configurações e um LEIA-ME_FlowState.txt com estes créditos e a lista de mudanças. Nenhum arquivo original do EPKL é alterado.":
    "What Flow State changes in the package: it adds the Layouts\\_FlowState\\ folder with your layout (and generated help images, if you changed keys), an EPKL_Layouts_Override.ini that makes it active, an EPKL_Settings_Override.ini if you changed settings and a README_FlowState.txt with these credits and the list of changes. No original EPKL file is changed.",
  "sticky: tocar sozinho vale para a próxima tecla":
    "sticky: tapping it alone applies to the next key",
  "mudada por você": "changed by you",
  tecla: "key",
  fechar: "close",
  "Esta tecla vem do padrão do EPKL (":
    "This key comes from the EPKL default (",
  "). Mudar aqui grava no seu layout.":
    "). Changing it here saves it in your layout.",
  "o que a tecla é": "what the key is",
  "letras e símbolos (camadas)": "letters and symbols (layers)",
  "tocar = uma tecla, segurar = modificador": "tap = a key, hold = modifier",
  "outra tecla do Windows (VK)": "another Windows key (VK)",
  "sem mapeamento": "no mapping",
  "ao tocar (VK do Windows)": "on tap (Windows VK)",
  "manda a tecla (VK)": "sends the key (VK)",
  "ao segurar": "on hold",
  "o que sai em cada camada": "what each layer types",
  "ex.: {Space}...{Space} ou ^{BS}": "e.g. {Space}...{Space} or ^{BS}",
  "ex.: ç ou ção": "e.g. ç or ção",
  "ex.: 00e7": "e.g. 00e7",
  "ex.: «…»α{Space}…": "e.g. «…»α{Space}…",
  "(escolha)": "(choose)",
  "com Extend segurado": "with Extend held",
  "sugestões…": "suggestions…",
  "linha do EPKL (avançado)": "EPKL line (advanced)",
  "(sem linha: vem do padrão do EPKL)":
    "(no line: comes from the EPKL default)",
  "VK · Caps (0–5) · normal · Shift · Ctrl · AltGr · AltGr+Shift. Prefixos: → texto, @ tecla morta, α AHK, † Unicode, & PowerString, © Compose, ®® repetir.":
    "VK · Caps (0–5) · normal · Shift · Ctrl · AltGr · AltGr+Shift. Prefixes: → text, @ dead key, α AHK, † Unicode, & PowerString, © Compose, ®® repeat.",
  "Caps, Extend e Shift": "Caps, Extend and Shift",
  "tecla Caps Lock": "Caps Lock key",
  "padrão do EPKL (Extend)": "EPKL default (Extend)",
  "Extend (segurar: setas, apagar, atalhos)":
    "Extend (hold: arrows, delete, shortcuts)",
  "tocar = tecla morta especial (MoDK), segurar = Extend":
    "tap = special dead key (MoDK), hold = Extend",
  "Shift fixo: tocar Shift sozinho deixa a próxima letra maiúscula":
    "sticky Shift: tapping Shift alone makes the next letter uppercase",
  "tempo do Shift fixo (ms)": "sticky Shift time (ms)",
  "tempo de toque x segurar (ms)": "tap vs hold time (ms)",
  "teclas que mudam a camada Extend": "keys that change the Extend layer",
  vendo: "previewing",
  fixo: "sticky",
  "modificador (Extend, Shift, AltGr…)": "modifier (Extend, Shift, AltGr…)",
  "ela mesma (sistema)": "itself (system)",
  modificador: "modifier",
  "Caps Lock normal": "normal Caps Lock",
  "preparando…": "preparing…",
  "formato desconhecido": "unknown format",
  "baixando o EPKL oficial…": "downloading the official EPKL…",
  "juntando o seu layout…": "adding your layout…",
  "pronto: o download começou.": "done: the download has started.",
  "Remap '{0}' não encontrado": "Remap '{0}' not found",
  "Layout não encontrado: {0}": "Layout not found: {0}",
  "BaseLayout não encontrado: {0}": "BaseLayout not found: {0}",
  "ZIP inválido": "invalid ZIP",
  "ZIP64 não suportado": "ZIP64 not supported",

  // ── editor EPKL: paleta e teclas ──
  "tecla morta {0}": "dead key {0}",
  "repete a última letra": "repeats the last letter",
  letras: "letters",
  "números e símbolos": "numbers and symbols",
  "acentuadas e extras": "accented and extras",
  "navegação e edição": "navigation and editing",
  "seta para a esquerda": "left arrow",
  "seta para a direita": "right arrow",
  "seta para cima": "up arrow",
  "seta para baixo": "down arrow",
  "início da linha": "start of line",
  "fim da linha": "end of line",
  "página acima": "page up",
  "página abaixo": "page down",
  espaço: "space",
  "palavra anterior": "previous word",
  "próxima palavra": "next word",
  "apaga a palavra": "deletes the word",
  desfazer: "undo",
  refazer: "redo",
  recortar: "cut",
  copiar: "copy",
  colar: "paste",
  tudo: "all",
  "selecionar tudo (Ctrl+A)": "select all (Ctrl+A)",
  modificadores: "modifiers",
  "solte em Shift, Ctrl, Alt ou AltGr: tocar sozinho vale para a próxima tecla (clique de novo para tirar)":
    "drop on Shift, Ctrl, Alt or AltGr: tapping it alone applies to the next key (click again to remove)",
  "Shift dir.": "right Shift",
  "Ctrl dir.": "right Ctrl",
  "tocar = Backspace, segurar = Extend": "tap = Backspace, hold = Extend",
  "tocar = Esc, segurar = Ctrl": "tap = Esc, hold = Ctrl",
  "tocar = Enter, segurar = Shift": "tap = Enter, hold = Shift",
  "mouse, mídia e F": "mouse, media and F",
  clique: "click",
  "clique esquerdo": "left click",
  "clique dir.": "right click",
  "clique direito": "right click",
  "clique meio": "middle click",
  "clique do meio": "middle click",
  "roda ↑": "wheel ↑",
  "roda ↓": "wheel ↓",
  "roda ←": "wheel ←",
  "roda →": "wheel →",
  "rolar para cima": "scroll up",
  "rolar para baixo": "scroll down",
  "rolar para a esquerda": "scroll left",
  "rolar para a direita": "scroll right",
  "próxima faixa": "next track",
  "faixa anterior": "previous track",
  mudo: "mute",
  voltar: "back",
  "navegador: voltar": "browser: back",
  avançar: "forward",
  "navegador: avançar": "browser: forward",
  "tecla de menu": "menu key",
  especiais: "special",
  "Compose do EPKL: digite a sequência depois (ex.: o c = ©)":
    "EPKL Compose: type the sequence afterwards (e.g. o c = ©)",
  nada: "nothing",
  "esta camada não faz nada": "this layer does nothing",
  "ela mesma": "itself",
  "a tecla volta a ser a do Windows": "the key goes back to the Windows one",
  desativada: "disabled",
  "a tecla não faz nada": "the key does nothing",
  "teclas mortas": "dead keys",
  "o sticky só vale para Shift, Ctrl, Alt, Win e Extend":
    "sticky only works for Shift, Ctrl, Alt, Win and Extend",
  segurar: "hold",
  "um toque": "one shot",
  "tocar / segurar": "tap / hold",
  "alternar (trava)": "toggle (lock)",
  "funciona enquanto a tecla está apertada (o normal)":
    "works while the key is held down (the usual)",
  "tocar e soltar vale só para a próxima tecla e depois volta; segurar continua funcionando":
    "tap and release applies only to the next key, then turns off; holding still works",
  "tocar manda uma tecla (ex.: Backspace); segurar vira o modificador":
    "tap sends a key (e.g. Backspace); hold becomes the modifier",
  "um toque liga, outro desliga": "one tap turns it on, another turns it off",
  "um toque liga o Caps Lock, outro desliga":
    "one tap turns Caps Lock on, another turns it off",
  "espera a próxima tecla por (ms)": "waits for the next key for (ms)",
  "No EPKL o um toque vale para todas as teclas de {0}.":
    "In EPKL, one shot applies to every {0} key.",
  "até quanto é toque (ms)": "counts as a tap up to (ms)",
  "o EPKL não faz um toque (One-Shot) com AltGr nem Caps Lock":
    "EPKL can't do one shot with AltGr or Caps Lock",
  "o EPKL ainda não trava modificadores; só o Shift pode virar Caps Lock":
    "EPKL can't lock modifiers yet; only Shift can become Caps Lock",

  // ── editor EPKL: lista de layouts ──
  "ISO (e ABNT2)": "ISO (and ABNT2)",
  "ISO ortolinear": "ISO ortholinear",
  "ANSI ortolinear": "ANSI ortholinear",
  outros: "others",
  "bósnio, croata, sérvio, esloveno": "Bosnian, Croatian, Serbian, Slovenian",
  francês: "French",
  "português (Brasil/Portugal)": "Portuguese (Brazil/Portugal)",
  búlgaro: "Bulgarian",
  tcheco: "Czech",
  alemão: "German",
  "dinamarquês, norueguês": "Danish, Norwegian",
  esperanto: "Esperanto",
  "espanhol (alt.)": "Spanish (alt.)",
  "espanhol (latino)": "Spanish (Latin American)",
  "finlandês, sueco": "Finnish, Swedish",
  grego: "Greek",
  hebraico: "Hebrew",
  húngaro: "Hungarian",
  italiano: "Italian",
  "italiano (alt.)": "Italian (alt.)",
  letão: "Latvian",
  holandês: "Dutch",
  polonês: "Polish",
  russo: "Russian",
  ucraniano: "Ukrainian",
  vietnamita: "Vietnamese",

  // ── arquivos do download (LEIA-ME e .ini) ──
  'FLOW STATE · EPKL com o layout "{0}"':
    'FLOW STATE · EPKL with the layout "{0}"',
  "Este pacote é o EPKL completo, como o DreymaR publica no GitHub, com o seu layout já ativado.":
    "This package is the full EPKL, as DreymaR publishes it on GitHub, with your layout already active.",
  "Este pacote tem só os arquivos do seu layout. Copie tudo para dentro da pasta do EPKL (a que tem o EPKL.exe), aceitando substituir.":
    "This package has only your layout's files. Copy everything into the EPKL folder (the one with EPKL.exe), accepting to replace.",
  "COMO USAR": "HOW TO USE",
  "1. Extraia o ZIP numa pasta (por exemplo, Documentos\\EPKL).":
    "1. Extract the ZIP into a folder (for example, Documents\\EPKL).",
  "2. Rode o EPKL.exe. O ícone aparece perto do relógio do Windows.":
    "2. Run EPKL.exe. Its icon shows up next to the Windows clock.",
  "3. Atalhos do EPKL: Ctrl+Shift+1 mostra/esconde a imagem de ajuda, Ctrl+Shift+2 troca de layout":
    "3. EPKL shortcuts: Ctrl+Shift+1 shows/hides the help image, Ctrl+Shift+2 switches layout",
  "(o 2º da lista é QWERTY),": "(the 2nd in the list is QWERTY),",
  "Ctrl+Shift+3 pausa, Ctrl+Shift+5 recarrega, Ctrl+Shift+6 abre as configurações.":
    "Ctrl+Shift+3 pauses, Ctrl+Shift+5 reloads, Ctrl+Shift+6 opens the settings.",
  "4. Para começar com o Windows: atalho do EPKL.exe na pasta Inicializar (Win+R, shell:startup).":
    "4. To start with Windows: put a shortcut to EPKL.exe in the Startup folder (Win+R, shell:startup).",
  "O QUE O FLOW STATE MUDOU (registro de mudanças)":
    "WHAT FLOW STATE CHANGED (change log)",
  "- Acrescentado: Layouts\\{0}\\Layout.ini (seu layout, a partir de Layouts\\{1}).":
    "- Added: Layouts\\{0}\\Layout.ini (your layout, based on Layouts\\{1}).",
  "- Acrescentado: EPKL_Layouts_Override.ini (deixa o seu layout ativo).":
    "- Added: EPKL_Layouts_Override.ini (makes your layout active).",
  "- Acrescentado: EPKL_Settings_Override.ini (suas configurações).":
    "- Added: EPKL_Settings_Override.ini (your settings).",
  "- Acrescentadas imagens de ajuda (state*.png) geradas para o seu layout.":
    "- Added help images (state*.png) generated for your layout.",
  "- Acrescentados: LEIA-ME_FlowState.txt (este arquivo) e flowstate-layout.json (para reabrir no editor).":
    "- Added: README_FlowState.txt (this file) and flowstate-layout.json (to reopen in the editor).",
  "- Nenhum arquivo original do EPKL foi alterado.":
    "- No original EPKL file was changed.",
  "- Teclas alteradas em relação ao layout de partida: {0}.":
    "- Keys changed from the starting layout: {0}.",
  "- Nenhuma tecla alterada em relação ao layout de partida.":
    "- No keys changed from the starting layout.",
  "- Camada Extend alterada nas teclas: {0}.":
    "- Extend layer changed on keys: {0}.",
  CRÉDITOS: "CREDITS",
  "- PKL (Portable Keyboard Layout), base do EPKL: Máté Farkas (2008–2010).":
    "- PKL (Portable Keyboard Layout), the base of EPKL: Máté Farkas (2008–2010).",
  "- Layouts de partida, teclas mortas, Extend, Compose e PowerStrings: arquivos do EPKL/Big Bag,":
    "- Starting layouts, dead keys, Extend, Compose and PowerStrings: EPKL/Big Bag files,",
  "usados e reempacotados com a autorização do DreymaR, com crédito e links.":
    "used and repackaged with DreymaR's permission, with credit and links.",
  "- Editor e motor de teste no navegador: Flow State, https://madcataudiolab.github.io/flow-state":
    "- Editor and in-browser test engine: Flow State, https://madcataudiolab.github.io/flow-state",
  "(código: https://github.com/MadCatAudioLab/flow-state).":
    "(code: https://github.com/MadCatAudioLab/flow-state).",
  LICENÇA: "LICENSE",
  "O EPKL e o PKL são distribuídos sob a GNU General Public License v3 (veja LICENSE.md na pasta do":
    "EPKL and PKL are distributed under the GNU General Public License v3 (see LICENSE.md in the EPKL",
  "EPKL e https://www.gnu.org/licenses/gpl-3.0.html). Os arquivos gerados pelo Flow State também":
    "folder and https://www.gnu.org/licenses/gpl-3.0.html). The files generated by Flow State are also",
  "são GPL v3. Este programa vem SEM NENHUMA GARANTIA.":
    "GPL v3. This program comes WITHOUT ANY WARRANTY.",
  "Versão do EPKL: {0}": "EPKL version: {0}",
  'Gerado em {0} · layout "{1}" · teclado {2}.':
    'Generated on {0} · layout "{1}" · keyboard {2}.',
  ";; {0} – layout feito no editor EPKL do Flow State ({1})":
    ";; {0} – layout made in the Flow State EPKL editor ({1})",
  ";; Ponto de partida: Layouts\\{0} do EPKL.":
    ";; Starting point: EPKL's Layouts\\{0}.",
  ';; EPKL (EPiKaL Portable Keyboard Layout) © Øystein "DreymaR" Bech-Aase, baseado no PKL de Máté Farkas. GPL v3.':
    ';; EPKL (EPiKaL Portable Keyboard Layout) © Øystein "DreymaR" Bech-Aase, based on PKL by Máté Farkas. GPL v3.',
  "copyright = DreymaR (GPL v3); editado no Flow State":
    "copyright = DreymaR (GPL v3); edited in Flow State",
  ";; EPKL_Layouts_Override.ini – gerado pelo editor EPKL do Flow State.":
    ";; EPKL_Layouts_Override.ini – generated by the Flow State EPKL editor.",
  ";; Deixa o seu layout ativo. Apague este arquivo para voltar ao padrão do EPKL.":
    ";; Makes your layout active. Delete this file to go back to the EPKL default.",
  ";; Ctrl+Shift+2 troca entre os layouts da lista. Ctrl+Shift+6 abre as configurações do EPKL.":
    ";; Ctrl+Shift+2 switches between the layouts in the list. Ctrl+Shift+6 opens the EPKL settings.",
  ";; EPKL_Settings_Override.ini – gerado pelo editor EPKL do Flow State.":
    ";; EPKL_Settings_Override.ini – generated by the Flow State EPKL editor.",
  ";; O resto das configurações vem do EPKL_Settings_Default.ini.":
    ";; The rest of the settings come from EPKL_Settings_Default.ini.",
};
