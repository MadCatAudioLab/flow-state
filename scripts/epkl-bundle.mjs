// Flow State: empacota os arquivos .ini do EPKL (DreymaR, GPLv3) que o motor
// EPKL do Flow State lê. Uso: node scripts/epkl-bundle.mjs <pasta-do-EPKL> <saida.json> [versao]
// Remove só linhas que são comentário inteiro e linhas vazias; o resto fica igual.
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const [, , root, out, version = ""] = process.argv;
if (!root || !out) {
  console.error("uso: node scripts/epkl-bundle.mjs <pasta-do-EPKL> <saida.json> [versao]");
  process.exit(1);
}

const files = {};
const keep = (rel) =>
  /^EPKL_(Layouts|Settings)_Default\.ini$/i.test(rel) ||
  /^Files\/_eD_[^/]+\.ini$/i.test(rel) ||
  (/^Layouts\//i.test(rel) &&
    !/^Layouts\/_(WIP|Template)\//i.test(rel) &&
    /\/(Layout|BaseLayout_[^/]*)\.ini$/i.test(rel));

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (name === ".git") continue;
      walk(p);
      continue;
    }
    const rel = relative(root, p).split(sep).join("/");
    if (!keep(rel)) continue;
    const text = readFileSync(p, "utf8").replace(/^﻿/, "");
    files[rel] = text
      .split(/\r?\n/)
      .filter((l) => l.trim() !== "" && !/^\s*;/.test(l))
      .join("\n");
  }
}
walk(root);
writeFileSync(out, JSON.stringify({ version, files }));
console.log(`${Object.keys(files).length} arquivos -> ${out}`);
