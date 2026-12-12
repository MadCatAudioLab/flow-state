# Flow State

🌐 **English** | [Português](README.pt-BR.md)

**Read books by typing them.** Import a book as a PDF or TXT and it becomes a
page where you type one paragraph at a time: while you practice typing, you
read the book.

**▶ Use it online:** https://madcataudiolab.github.io/flow-state/
**⬇ Download for Windows:** [Releases](https://github.com/MadCatAudioLab/flow-state/releases/latest) (installer `Flow State_x.y.z_x64-setup.exe`)

> **Flow State is a fork of [Monkeytype](https://monkeytype.com)**
> ([code on GitHub](https://github.com/monkeytypegame/monkeytype)).
> The whole typing engine, the themes, the fonts, the sounds and the settings
> come from the amazing work of Monkeytype and its community. This project is
> not affiliated with or endorsed by Monkeytype. If you like typing,
> **use and support the original Monkeytype**.

---

## Thank you, Monkeytype 💛

This app only exists because Monkeytype is free software. Many thanks:

- to **[Miodec](https://github.com/Miodec)**, creator of Monkeytype, for making
  the most beautiful and fluid typing test on the internet and for releasing it
  under the GPL-3.0;
- to **all [Monkeytype contributors](https://github.com/monkeytypegame/monkeytype/graphs/contributors)**,
  who wrote the engine, the smooth caret, the themes, the fonts, the languages,
  the layouts and the sounds that Flow State uses;
- to everyone who makes **themes** for Monkeytype: the dozens of themes in the
  settings are theirs;
- to the **Monkeytype community** on [Discord](https://www.discord.gg/monkeytype),
  [Reddit](https://www.reddit.com/r/monkeytype/) and
  [GitHub Discussions](https://github.com/monkeytypegame/monkeytype/discussions);
- to [Montydrei](https://www.reddit.com/user/montydrei), for the name
  "Monkeytype", and to everyone who shared ideas in the
  [original prototype post](https://www.reddit.com/r/MechanicalKeyboards/comments/gc6wx3/experimenting_with_a_completely_new_type_of/).

**Support Monkeytype:** [donate on Ko-fi](https://ko-fi.com/monkeytype) ·
[Patreon](https://www.patreon.com/monkeytype) ·
[merch store](https://www.monkeytype.store/) ·
[monkeytype.com](https://monkeytype.com) ·
[github.com/monkeytypegame/monkeytype](https://github.com/monkeytypegame/monkeytype)

Monkeytype's original README is kept in
[docs/README-monkeytype.md](docs/README-monkeytype.md), with the credits and
technologies of the original project.

### Thanks also to

- **[AgileFingers](https://www.agilefingers.com/)**, for inspiring the way of
  typing (the behavior was recreated on top of Monkeytype's engine, without any
  AgileFingers code; AgileFingers is not related to this project);
- **[pdf.js](https://mozilla.github.io/pdf.js/)** (Mozilla), which reads the PDFs;
- **[Tauri](https://tauri.app/)**, which turns the site into a light Windows app;
- **[SolidJS](https://www.solidjs.com/)**, **[Vite](https://vitejs.dev/)**,
  **[TanStack](https://tanstack.com/)**, **[Tailwind](https://tailwindcss.com/)**,
  **[Font Awesome](https://fontawesome.com/)**, **[Howler.js](https://howlerjs.com/)**
  and every free library Monkeytype uses;
- **[EPKL (EPiKaL Portable Keyboard Layout)](https://github.com/DreymaR/BigBagKbdTrixPKL)**,
  by Øystein "DreymaR" Bech-Aase, part of the
  **[Big Bag of Keyboard Tricks](https://dreymar.colemak.org/)**, based on
  **[PKL (Portable Keyboard Layout)](https://pkl.sourceforge.net/)** by Máté
  Farkas. The layouts, dead keys, Extend layers, Compose and PowerStrings in the
  EPKL layout editor are EPKL's own files, used and repackaged with DreymaR's
  permission (GPL-3.0). See [EPKL layouts](#epkl-layouts);
- the bundled free fonts (Roboto Mono, Lexend Deca, Fira Code, JetBrains Mono,
  OpenDyslexic and others), each under its own license.

---

## Is it still a fork? Yes.

Flow State's code starts from Monkeytype's code and stays under the same
license (GPL-3.0). The repository was not created with GitHub's "Fork" button
because it began as a modified copy without Monkeytype's history, but in the
free software sense it is a fork: a derived project, with a different goal,
that credits the original and keeps its license.

## What changes from Monkeytype

Monkeytype is a **typing test**: random words, quotes, time modes, leaderboards
and accounts. Flow State uses the same engine for something else: **typing
whole books**, at your own pace.

| | Monkeytype | Flow State |
|---|---|---|
| Text | random words, quotes, time modes | **your book** (PDF, TXT or JSON backup) |
| Unit | a short test | **one paragraph at a time**, on a 20-paragraph page (typed ones above, next ones below) |
| Errors | extra letters stay in the word | **AgileFingers style**: each key uses up one character; a wrong key in place of a space marks the error in red in the gap and the cursor moves on |
| End of paragraph | the test ends by itself | **↵ needs Enter**: after the last word, the paragraph waits for you to press Enter |
| Result | result screen | a discreet stamp with the **wpm** next to the paragraph; no screen between paragraphs |
| Breaks | none | **session clock** with a break reminder (default: 45 min typing, 5 min break; adjustable) |
| Page | one line of text | a justified book page, free scrolling with the mouse wheel and page flipping with ← → |
| Accounts, leaderboards, ads, server | yes | **no**: everything stays on your device |
| Book language | picked by hand | detected when the book is imported |
| Interface language | English | **Portuguese or English** (🌐 icon) |

### Interface language

Flow State's interface is in **Portuguese** and **English**. The 🌐 icon in
the left menu switches the language, and the choice is remembered. On the
first visit, Flow State uses Portuguese if the browser is in Portuguese and
English otherwise. Book text is never translated. The parts that come from
Monkeytype (settings, themes, command line) stay in English, as in the
original.

### EPKL layouts

In the left menu, **EPKL layouts** opens a visual editor for
[EPKL](https://github.com/DreymaR/BigBagKbdTrixPKL) layouts: pick one of the
ready-made layouts (Colemak-DH, Canary, Graphite, Boo and many more), drag keys
to swap them and click a key to write what it does on each layer (normal,
Shift, AltGr, Extend 1 to 4). Turning on "use this layout for typing" makes
Flow State type with it, with everything EPKL does: AltGr, dead keys, Extend,
Compose, Repeat, PowerStrings, sticky Shift and tap/hold. That way you can
practice the layout in the browser before installing it.

When it feels right, **download full EPKL** gives you the latest official EPKL
Release, with no changes to the original files, plus:

- `Layouts\_FlowState\<name>\Layout.ini` (your layout, with help images);
- `EPKL_Layouts_Override.ini`, which makes your layout active (QWERTY as the
  2nd, if checked);
- `EPKL_Settings_Override.ini`, if you changed any setting;
- `README_FlowState.txt` (`LEIA-ME_FlowState.txt` with the interface in
  Portuguese), with these credits and the list of changes.

The site keeps a copy of the official Release (GitHub does not let the browser
download it directly) and updates it every week through
[`pages.yml`](.github/workflows/pages.yml). The engine that mimics EPKL lives in
[`frontend/src/ts/epkl/`](frontend/src/ts/epkl/) and reads EPKL's own `.ini`
files, packed by [`scripts/epkl-bundle.mjs`](scripts/epkl-bundle.mjs).

Monkeytype's modes (words, time, quote, zen, custom), quotes, challenges and
login were removed. The themes, fonts, sounds, caret and most settings are
still there.

### Shortcuts

| Key | What it does |
|---|---|
| Enter | finishes the paragraph at the end; before the end, stops it there (the rest counts as errors) |
| Shift+Enter | skips the paragraph (marked as read) |
| Tab | restarts the paragraph; at its start, goes back to the previous one |
| Backspace at the start | goes back to the previous paragraph |
| ← → | flip through the book's pages |
| Mouse wheel | scrolls through the page |

Math: **net wpm** = characters of correct words ÷ 5 ÷ minutes; pauses of more
than 2 s between keys don't count as time; **accuracy** = correct keys ÷ keys
typed.

## Who it is for

- people who want to **read and practice typing at the same time**, with real
  books instead of loose words;
- students who learn better by **copying the text**;
- anyone practicing typing in **Portuguese** (accents and cedilla) or any other
  language with the book they want;
- people who like Monkeytype's clean look but want long, calm sessions, with a
  break reminder, no leaderboard and no account.

## Online or on your computer

- **Online** (GitHub Pages): open the link and import a book. Books and
  progress are stored **only in your browser** (IndexedDB), on the device you
  are using. Use "save backup" in the books panel to take your progress to
  another device.
- **Windows app** (Tauri): download the installer from
  [Releases](https://github.com/MadCatAudioLab/flow-state/releases/latest) and
  install it. It works **offline**. Data is kept in
  `%APPDATA%\com.victornery.flowstate.mt\`. The installer is not signed, so
  Windows may show the SmartScreen warning: click "More info" and "Run anyway".

The JSON backup works in both versions.

## Development

Requirements: Node 24 and pnpm 11 (the repository is Monkeytype's monorepo;
only `frontend` and `desktop` are used).

```sh
pnpm install
# site (the frontend/dist folder)
RECAPTCHA_SITE_KEY=none BACKEND_URL=http://127.0.0.1:1 \
  pnpm exec turbo run build --filter @monkeytype/frontend --env-mode=loose
# Windows app (needs Rust and the Visual Studio Build Tools)
cd desktop && npm install && npm run dist
```

- `FLOWSTATE_BASE=/flow-state/` builds the site for a subfolder (as on GitHub
  Pages); without it, the site lives at the root (which is what the app uses).
- Flow State's own code: `frontend/src/ts/flowstate/` (books, PDF, rounds,
  storage, interface language), `frontend/src/ts/components/pages/test/BookPage.tsx`,
  `frontend/src/ts/components/layout/header/` and `desktop/` (Tauri).
- Translations: the code is written in Portuguese; the English texts are in
  [`frontend/src/ts/flowstate/i18n-en.ts`](frontend/src/ts/flowstate/i18n-en.ts).
  A new Portuguese text on screen needs its English line there.
- On every push to `main`, the site is published by the
  [`pages.yml`](.github/workflows/pages.yml) workflow. A `vX.Y.Z` tag builds the
  installer and the release through [`desktop.yml`](.github/workflows/desktop.yml).

## License

[GPL-3.0](LICENSE), the same as Monkeytype.
Original code copyright © Miodec and Monkeytype contributors.
Flow State modifications © Victor Nery (MadCatAudioLab).

Under the GPL, anyone may use, study, modify and redistribute this code, as
long as they keep the same license and the credits.
