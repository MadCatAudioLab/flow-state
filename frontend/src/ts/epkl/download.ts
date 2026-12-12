// Flow State: o download do EPKL com o layout do usuário. O EPKL vem do
// Release oficial do GitHub do DreymaR (copiado para o site a cada
// publicação, porque o GitHub não deixa um site baixar o ZIP dele direto).

import { getLang, tr } from "../flowstate/i18n";
import { assetUrl } from "../utils/asset-url";
import { boardKeys, stateLegend } from "./board";
import type { CompiledLayout } from "./compile";
import {
  type EpklProject,
  folderName,
  projectFiles,
  projectLayoutPath,
} from "./project";
import { EpklRuntime } from "./runtime";
import {
  type ZipInput,
  appendToZip,
  downloadBytes,
  makeZip,
  readCentral,
  zipRoot,
} from "./zip";

export const EPKL_REPO = "https://github.com/DreymaR/BigBagKbdTrixPKL";
export const EPKL_RELEASES = `${EPKL_REPO}/releases/latest`;

export type ReleaseInfo = {
  tag?: string;
  name?: string;
  published?: string;
  html_url?: string;
  asset?: { name?: string; browser_download_url?: string; size?: number };
};

export async function getMirrorInfo(): Promise<ReleaseInfo | undefined> {
  try {
    const r = await fetch(assetUrl("/epkl/epkl-oficial.json"), {
      cache: "no-cache",
    });
    if (!r.ok) return undefined;
    return (await r.json()) as ReleaseInfo;
  } catch {
    return undefined;
  }
}

/** O Release mais recente pela API do GitHub (que aceita chamadas do site). */
export async function getLatestRelease(): Promise<ReleaseInfo | undefined> {
  try {
    const r = await fetch(
      "https://api.github.com/repos/DreymaR/BigBagKbdTrixPKL/releases/latest",
    );
    if (!r.ok) return undefined;
    const j = (await r.json()) as {
      tag_name?: string;
      name?: string;
      published_at?: string;
      html_url?: string;
      assets?: {
        name?: string;
        browser_download_url?: string;
        size?: number;
      }[];
    };
    const asset = j.assets?.find(
      (a) => a.name?.toLowerCase().endsWith(".zip") === true,
    );
    return {
      tag: j.tag_name,
      name: j.name,
      published: j.published_at,
      html_url: j.html_url,
      asset,
    };
  } catch {
    return undefined;
  }
}

/** Imagens de ajuda do EPKL (state0/1/6/7.png) com as teclas do usuário. */
export async function helpImages(lay: CompiledLayout): Promise<ZipInput[]> {
  const rt = new EpklRuntime(lay);
  const geo = boardKeys(lay.kbdType);
  const out: ZipInput[] = [];
  const W = 812;
  const H = 282;
  const U = 54;
  const R = 56;
  for (const state of [0, 1, 6, 7]) {
    if (!lay.shiftStates.includes(state)) continue;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const k of geo) {
      if (k.y > 3) continue;
      const def = lay.keys.get(k.sc);
      const lg = stateLegend(rt, def, state);
      if (lg.text === "" || lg.kind === "mod") continue;
      const cx = (k.x + k.w / 2) * U + 1;
      const cy = k.y * R + R / 2;
      const size = Array.from(lg.text).length > 2 ? 14 : 26;
      ctx.font = `${size}px "Segoe UI", "DejaVu Sans", sans-serif`;
      if (lg.kind === "dk") {
        ctx.fillStyle = "rgba(200, 60, 60, 0.85)";
        ctx.beginPath();
        ctx.arc(cx, cy, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
      } else {
        ctx.fillStyle =
          lg.kind === "char" || lg.kind === "sys" ? "#000000" : "#1f4f9a";
      }
      ctx.fillText(Array.from(lg.text).slice(0, 6).join(""), cx, cy);
    }
    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, "image/png"),
    );
    if (!blob) continue;
    out.push({
      name: `state${state}.png`,
      data: new Uint8Array(await blob.arrayBuffer()),
    });
  }
  return out;
}

function readme(
  p: EpklProject,
  lay: CompiledLayout,
  release: ReleaseInfo | undefined,
  full: boolean,
): string {
  const date = new Date().toISOString().slice(0, 10);
  const path = projectLayoutPath(p).replace(/\//g, "\\");
  const changed = p.edited.filter((k) => !k.startsWith("ext:"));
  const ext = p.edited
    .filter((k) => k.startsWith("ext:"))
    .map((k) => k.slice(4));
  const lines = [
    `FLOW STATE · EPKL com o layout "${p.name}"`,
    "=".repeat(60),
    "",
    full
      ? "Este pacote é o EPKL completo, como o DreymaR publica no GitHub, com o seu layout já ativado."
      : "Este pacote tem só os arquivos do seu layout. Copie tudo para dentro da pasta do EPKL (a que tem o EPKL.exe), aceitando substituir.",
    "",
    "COMO USAR",
    "1. Extraia o ZIP numa pasta (por exemplo, Documentos\\EPKL).",
    "2. Rode o EPKL.exe. O ícone aparece perto do relógio do Windows.",
    "3. Atalhos do EPKL: Ctrl+Shift+1 mostra/esconde a imagem de ajuda, Ctrl+Shift+2 troca de layout",
    p.qwertySecond ? "   (o 2º da lista é QWERTY), " : "   ",
    "   Ctrl+Shift+3 pausa, Ctrl+Shift+5 recarrega, Ctrl+Shift+6 abre as configurações.",
    "4. Para começar com o Windows: atalho do EPKL.exe na pasta Inicializar (Win+R, shell:startup).",
    "",
    "O QUE O FLOW STATE MUDOU (registro de mudanças)",
    `- Acrescentado: Layouts\\${path}\\Layout.ini (seu layout, a partir de Layouts\\${p.base.replace(/\//g, "\\")}).`,
    "- Acrescentado: EPKL_Layouts_Override.ini (deixa o seu layout ativo).",
    Object.keys(p.settings).length > 0
      ? "- Acrescentado: EPKL_Settings_Override.ini (suas configurações)."
      : "",
    changed.length > 0
      ? `- Acrescentadas imagens de ajuda (state*.png) geradas para o seu layout.`
      : "",
    "- Acrescentados: LEIA-ME_FlowState.txt (este arquivo) e flowstate-layout.json (para reabrir no editor).",
    "- Nenhum arquivo original do EPKL foi alterado.",
    changed.length > 0
      ? `- Teclas alteradas em relação ao layout de partida: ${changed.join(", ")}.`
      : "- Nenhuma tecla alterada em relação ao layout de partida.",
    ext.length > 0
      ? `- Camada Extend alterada nas teclas: ${ext.join(", ")}.`
      : "",
    "",
    "CRÉDITOS",
    '- EPKL (EPiKaL Portable Keyboard Layout): Øystein "DreymaR" Bech-Aase.',
    `  ${EPKL_REPO}`,
    "- Big Bag of Keyboard Tricks (DreymaR): https://dreymar.colemak.org",
    "- PKL (Portable Keyboard Layout), base do EPKL: Máté Farkas (2008–2010).",
    "  https://pkl.sourceforge.net",
    "- Layouts de partida, teclas mortas, Extend, Compose e PowerStrings: arquivos do EPKL/Big Bag,",
    "  usados e reempacotados com a autorização do DreymaR, com crédito e links.",
    "- Editor e motor de teste no navegador: Flow State, https://madcataudiolab.github.io/flow-state",
    "  (código: https://github.com/MadCatAudioLab/flow-state).",
    "",
    "LICENÇA",
    "O EPKL e o PKL são distribuídos sob a GNU General Public License v3 (veja LICENSE.md na pasta do",
    "EPKL e https://www.gnu.org/licenses/gpl-3.0.html). Os arquivos gerados pelo Flow State também",
    "são GPL v3. Este programa vem SEM NENHUMA GARANTIA.",
    "",
    release?.tag !== undefined
      ? `Versão do EPKL: ${release.tag}${release.published !== undefined ? ` (${release.published.slice(0, 10)})` : ""}`
      : "",
    `Gerado em ${date} · layout "${lay.layoutName}" · teclado ${p.kbdType}.`,
    "",
  ];
  return lines
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .map(tr)
    .join("\r\n");
}

async function ourFiles(
  p: EpklProject,
  lay: CompiledLayout,
  release: ReleaseInfo | undefined,
  full: boolean,
): Promise<ZipInput[]> {
  const files: ZipInput[] = Object.entries(projectFiles(p)).map(
    ([name, data]) => ({ name, data: `﻿${data}` }),
  );
  const dir = `Layouts/${projectLayoutPath(p)}/`;
  if (p.edited.some((k) => !k.startsWith("ext:"))) {
    for (const img of await helpImages(lay)) {
      files.push({ name: dir + img.name, data: img.data });
    }
  }
  files.push({
    name: getLang() === "en" ? "README_FlowState.txt" : "LEIA-ME_FlowState.txt",
    data: `﻿${readme(p, lay, release, full)}`,
  });
  files.push({
    name: `${dir}flowstate-layout.json`,
    data: JSON.stringify(p, null, 2),
  });
  return files;
}

/** Ajusta o img_MainDir: com teclas alteradas, as imagens são as nossas. */
export function withImageDir(p: EpklProject): EpklProject {
  if (!p.edited.some((k) => !k.startsWith("ext:"))) return p;
  const pkl = { ...p.pkl };
  delete pkl["img_MainDir"];
  return { ...p, pkl };
}

export async function downloadFull(
  p: EpklProject,
  lay: CompiledLayout,
  onStatus: (s: string) => void,
): Promise<boolean> {
  onStatus("baixando o EPKL oficial…");
  const info = await getMirrorInfo();
  let zip: Uint8Array | undefined;
  try {
    const r = await fetch(assetUrl("/epkl/epkl-oficial.zip"));
    if (r.ok) zip = new Uint8Array(await r.arrayBuffer());
  } catch {
    zip = undefined;
  }
  if (!zip) {
    // fora do site publicado: tenta direto do GitHub
    const rel = await getLatestRelease();
    const url = rel?.asset?.browser_download_url;
    if (url !== undefined) {
      try {
        const r = await fetch(url);
        if (r.ok) zip = new Uint8Array(await r.arrayBuffer());
      } catch {
        zip = undefined;
      }
    }
  }
  if (!zip) return false;
  onStatus("juntando o seu layout…");
  const root = zipRoot(readCentral(zip).entries);
  const files = await ourFiles(withImageDir(p), lay, info, true);
  const out = appendToZip(
    zip,
    files.map((f) => ({ ...f, name: root + f.name })),
  );
  const tag =
    info?.tag !== undefined ? `_${info.tag.replace(/^EPKL_?/i, "")}` : "";
  downloadBytes(`EPKL${tag}_${folderName(p.name)}.zip`, out);
  onStatus("pronto: o download começou.");
  return true;
}

/** Só os arquivos do layout, para colar na pasta do EPKL. */
export async function downloadConfigOnly(
  p: EpklProject,
  lay: CompiledLayout,
): Promise<void> {
  const files = await ourFiles(withImageDir(p), lay, undefined, false);
  downloadBytes(`FlowState-EPKL_${folderName(p.name)}.zip`, makeZip(files));
}
