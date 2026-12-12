// Flow State: leitura dos arquivos .ini do EPKL (EPiKaL Portable Keyboard
// Layout, de Øystein "DreymaR" Bech-Aase, GPLv3), do mesmo jeito que o
// próprio EPKL lê (pklIniRead, pklIniSect, pklIniKeyVal, strCom).

/** Um arquivo .ini: seções pelo nome em minúsculas, na ordem do arquivo. */
export type IniFile = {
  path: string;
  /** só a primeira ocorrência de cada seção conta, como no Windows/EPKL */
  sections: Map<string, string[]>;
};

export function parseIni(path: string, text: string): IniFile {
  const sections = new Map<string, string[]>();
  let current: string[] | undefined;
  for (const raw of text.replace(/^﻿/, "").split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, "");
    if (line.trim() === "" || /^\s*;/.test(line)) continue;
    const sec = /^\s*\[\s*([^\]]+?)\s*\]/.exec(line);
    if (sec) {
      const name = (sec[1] ?? "").toLowerCase();
      if (sections.has(name)) {
        current = undefined; // seções repetidas são ignoradas
      } else {
        current = [];
        sections.set(name, current);
      }
      continue;
    }
    current?.push(line);
  }
  return { path, sections };
}

/** Remove comentário de fim de linha (espaço/tab seguido de ;). */
export function strCom(str: string): string {
  return str.replace(/[ \t]+;.*$/gm, "");
}

/** Escapes de PowerString/Compose: \n \t \b \\ */
export function strEsc(str: string): string {
  return str.replace(/\\([ntb\\r])/g, (_m, c: string) =>
    c === "n"
      ? "\n"
      : c === "t"
        ? "\t"
        : c === "b"
          ? "\b"
          : c === "r"
            ? ""
            : "\\",
  );
}

/** Divide `chave = valor` como pklIniKeyVal (procura "= " primeiro). */
export function keyVal(
  row: string,
  stripComment = true,
): { key: string; val: string } | undefined {
  let pos = row.indexOf("= ");
  if (pos < 0) pos = row.indexOf("=");
  if (pos <= 0) return undefined;
  const key = row.slice(0, pos).trim();
  let val = row.slice(pos + 1).trim();
  if (stripComment) val = strCom(val).trim();
  if (key === "" || key.startsWith(";")) return undefined;
  return { key, val };
}

export function iniSect(file: IniFile | undefined, section: string): string[] {
  return file?.sections.get(section.toLowerCase()) ?? [];
}

/** Valor bruto (sem tirar comentário) da primeira linha com a chave. */
function rawValue(
  file: IniFile,
  section: string,
  key: string,
): string | undefined {
  const lines = file.sections.get(section.toLowerCase());
  if (!lines) return undefined;
  const k = key.toLowerCase();
  for (const line of lines) {
    // GetPrivateProfileString: a chave é o texto antes do primeiro "="
    const pos = line.indexOf("=");
    if (pos <= 0) continue;
    if (line.slice(0, pos).trim().toLowerCase() !== k) continue;
    let val = line.slice(pos + 1).trim();
    if (val.length >= 2 && val.startsWith('"') && val.endsWith('"')) {
      val = val.slice(1, -1);
    }
    return val;
  }
  return undefined;
}

/**
 * pklIniRead: o primeiro arquivo da pilha com valor não vazio vence.
 * Retorna o valor sem comentário de fim de linha.
 */
export function iniRead(
  stack: readonly (IniFile | undefined)[],
  key: string,
  def = "",
  section = "pkl",
  strip = true,
): string {
  for (const f of stack) {
    if (!f) continue;
    const v = rawValue(f, section, key);
    if (v !== undefined && v !== "") {
      const out = strip ? strCom(v).trim() : v;
      return out === "" ? def : out;
    }
  }
  return def;
}

/** Em qual arquivo da pilha a chave foi achada (para caminhos relativos). */
export function iniReadWhere(
  stack: readonly (IniFile | undefined)[],
  key: string,
  section = "pkl",
): { val: string; file: IniFile } | undefined {
  for (const f of stack) {
    if (!f) continue;
    const v = rawValue(f, section, key);
    if (v !== undefined && v !== "") return { val: strCom(v).trim(), file: f };
  }
  return undefined;
}

export function iniCSVs(
  stack: readonly (IniFile | undefined)[],
  key: string,
  def = "",
  section = "pkl",
  sep = ",",
): string[] {
  const v = iniRead(stack, key, def, section);
  if (v === "") return [];
  return v.split(sep).map((s) => s.trim());
}

/** Separa as entradas de uma linha [layout], preservando a entrada ";". */
export function splitLayoutEntries(entrys: string): string[] {
  const keep = "\u0001SEMI\u0001";
  let s = entrys.replace(/\t;[ ]{2,}\t/g, `\t${keep}\t`);
  s = strCom(s).replace(new RegExp(keep, "g"), ";");
  return s
    .trim()
    .split(/[ \t]+/)
    .filter((e) => e !== "");
}
