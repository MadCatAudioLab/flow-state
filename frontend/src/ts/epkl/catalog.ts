// Flow State: organiza os layouts do EPKL em blocos (tipo de teclado) e
// famílias (o mesmo layout com suas derivações: Angle, Curl, Wide, Sym...).

export type LayoutEntry = { dir: string; name: string };

export type Variant = { dir: string; label: string; name: string };
export type Family = { id: string; label: string; variants: Variant[] };
export type Block = { id: string; label: string; families: Family[] };

const BLOCKS: { id: string; label: string }[] = [
  { id: "ISO", label: "ISO (e ABNT2)" },
  { id: "ANS", label: "ANSI" },
  { id: "ISO-Orth", label: "ISO ortolinear" },
  { id: "ANS-Orth", label: "ANSI ortolinear" },
  { id: "outros", label: "outros" },
];

/** Variantes de idioma do Big Bag. */
const LANGS: Record<string, string> = {
  BaHrRsSi: "bósnio, croata, sérvio, esloveno",
  BeCaFr: "francês",
  BrPt: "português (Brasil/Portugal)",
  Bul: "búlgaro",
  Cz: "tcheco",
  De: "alemão",
  DkNo: "dinamarquês, norueguês",
  Epo: "esperanto",
  EsAlt: "espanhol (alt.)",
  EsLat: "espanhol (latino)",
  FiSe: "finlandês, sueco",
  Gre: "grego",
  Heb: "hebraico",
  Hu: "húngaro",
  It: "italiano",
  ItAlt: "italiano (alt.)",
  Lv: "letão",
  Nl: "holandês",
  Pl: "polonês",
  Rus: "russo",
  Ukr: "ucraniano",
  Vi: "vietnamita",
};

/** O que cada derivação muda, em palavras. */
const MOD_WORDS: Record<string, string> = {
  Curl: "Curl",
  Angle: "Angle",
  AWide: "Angle+Wide",
  AWing: "Angle+Wing",
  Wide: "Wide",
  Sym: "Sym",
  DHk: "DHk",
};

export function variantLabel(mods: string): string {
  if (mods === "") return "padrão";
  const parts = mods
    .replace(/-/g, "")
    .match(/Curl|AWide|AWing|Angle|Wide|Sym|DHk|[A-Z][a-z]*/g);
  return (parts ?? [mods]).map((p) => MOD_WORDS[p] ?? p).join(" + ");
}

/** Separa "Cmk-eD-BrPt_ISO_CurlAWide" em base, teclado e derivação. */
export function parseLayoutDir(dir: string): {
  base: string;
  kbd: string;
  mods: string;
} {
  const last = dir.split("/").pop() ?? dir;
  const m = /^(.*?)[_-](ANS|ISO)(-Orth)?(?:[_-](.*))?$/.exec(last);
  if (!m) return { base: last, kbd: "outros", mods: "" };
  return {
    base: m[1] ?? last,
    kbd: `${m[2] ?? ""}${m[3] ?? ""}`,
    mods: m[4] ?? "",
  };
}

export function groupLayouts(list: LayoutEntry[]): Block[] {
  const blocks = new Map<string, Map<string, Family>>();
  for (const l of list) {
    const { base, kbd, mods } = parseLayoutDir(l.dir);
    const bid = BLOCKS.some((b) => b.id === kbd) ? kbd : "outros";
    const top = l.dir.split("/")[0] ?? "";
    const fid = `${top}/${base}`;
    const fams = blocks.get(bid) ?? new Map<string, Family>();
    const loc = /-([A-Z][A-Za-z]+)$/.exec(base)?.[1];
    const lang = loc !== undefined ? LANGS[loc] : undefined;
    const fam = fams.get(fid) ?? {
      id: fid,
      label: `${top} · ${base}${lang !== undefined ? ` · ${lang}` : ""}`,
      variants: [],
    };
    let label = variantLabel(mods);
    if (fam.variants.some((v) => v.label === label)) {
      const parts = l.dir.split("/");
      label += ` (${parts[parts.length - 2] ?? ""})`;
    }
    fam.variants.push({ dir: l.dir, label, name: l.name });
    fams.set(fid, fam);
    blocks.set(bid, fams);
  }
  return BLOCKS.filter((b) => blocks.has(b.id)).map((b) => ({
    ...b,
    families: [...(blocks.get(b.id)?.values() ?? [])]
      .map((f) => ({
        ...f,
        variants: f.variants.sort((x, y) =>
          x.label === "padrão"
            ? -1
            : y.label === "padrão"
              ? 1
              : x.label.localeCompare(y.label),
        ),
      }))
      .sort((x, y) => x.label.localeCompare(y.label)),
  }));
}

/** O bloco de um layout (para abrir na aba certa). */
export function blockOf(dir: string): string {
  const { kbd } = parseLayoutDir(dir);
  return BLOCKS.some((b) => b.id === kbd) ? kbd : "outros";
}
