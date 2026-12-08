// Copies the built Monkeytype frontend (../frontend/dist) into ./web for the
// desktop app (without the service worker).
// If ../frontend/dist doesn't exist, the ./web that ships with this folder is used.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, "..", "frontend", "dist");
const out = path.join(here, "web");

if (!fs.existsSync(path.join(src, "index.html"))) {
  if (fs.existsSync(path.join(out, "index.html"))) {
    console.log("frontend/dist não encontrado: usando a pasta web que já existe.");
    process.exit(0);
  }
  console.error("Rode antes: pnpm build-fe (na raiz do projeto)");
  process.exit(1);
}

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, {
  recursive: true,
  filter: (p) => {
    const rel = path.relative(src, p).split(path.sep);
    if (rel[0] === "sw.js" || (rel[0] ?? "").startsWith("workbox-")) return false;
    return true;
  },
});
console.log("web pronta em", out);
