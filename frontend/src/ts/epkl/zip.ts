// Flow State: ZIP mínimo para o download do EPKL. Cria arquivos sem
// compressão (STORE) e acrescenta arquivos a um ZIP existente sem
// descompactá-lo: os arquivos originais do EPKL saem byte a byte iguais.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of data) c = (CRC_TABLE[(c ^ b) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export type ZipInput = { name: string; data: Uint8Array | string };

function dosTime(d: Date): { time: number; date: number } {
  return {
    time:
      (d.getHours() << 11) |
      (d.getMinutes() << 5) |
      Math.floor(d.getSeconds() / 2),
    date:
      ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

type Built = { local: Uint8Array; central: Uint8Array };

function buildEntry(file: ZipInput, offset: number, when: Date): Built {
  const enc = new TextEncoder();
  const name = enc.encode(file.name);
  const data =
    typeof file.data === "string" ? enc.encode(file.data) : file.data;
  const crc = crc32(data);
  const { time, date } = dosTime(when);
  const local = new Uint8Array(30 + name.length + data.length);
  const lv = new DataView(local.buffer);
  lv.setUint32(0, 0x04034b50, true);
  lv.setUint16(4, 20, true);
  lv.setUint16(6, 0x0800, true); // nomes em UTF-8
  lv.setUint16(8, 0, true); // STORE
  lv.setUint16(10, time, true);
  lv.setUint16(12, date, true);
  lv.setUint32(14, crc, true);
  lv.setUint32(18, data.length, true);
  lv.setUint32(22, data.length, true);
  lv.setUint16(26, name.length, true);
  lv.setUint16(28, 0, true);
  local.set(name, 30);
  local.set(data, 30 + name.length);
  const central = new Uint8Array(46 + name.length);
  const cv = new DataView(central.buffer);
  cv.setUint32(0, 0x02014b50, true);
  cv.setUint16(4, 20, true);
  cv.setUint16(6, 20, true);
  cv.setUint16(8, 0x0800, true);
  cv.setUint16(10, 0, true);
  cv.setUint16(12, time, true);
  cv.setUint16(14, date, true);
  cv.setUint32(16, crc, true);
  cv.setUint32(20, data.length, true);
  cv.setUint32(24, data.length, true);
  cv.setUint16(28, name.length, true);
  cv.setUint32(42, offset, true);
  central.set(name, 46);
  return { local, central };
}

function eocd(count: number, cdSize: number, cdOffset: number): Uint8Array {
  const e = new Uint8Array(22);
  const v = new DataView(e.buffer);
  v.setUint32(0, 0x06054b50, true);
  v.setUint16(8, count, true);
  v.setUint16(10, count, true);
  v.setUint32(12, cdSize, true);
  v.setUint32(16, cdOffset, true);
  return e;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export function makeZip(files: ZipInput[]): Uint8Array {
  const when = new Date();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const b = buildEntry(f, offset, when);
    locals.push(b.local);
    centrals.push(b.central);
    offset += b.local.length;
  }
  const cd = concat(centrals);
  return concat([...locals, cd, eocd(files.length, cd.length, offset)]);
}

export type ZipEntry = { name: string; central: Uint8Array };

/** Lê o diretório central de um ZIP (sem ZIP64). */
export function readCentral(zip: Uint8Array): {
  entries: ZipEntry[];
  cdOffset: number;
} {
  const v = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let e = -1;
  for (
    let i = zip.length - 22;
    i >= Math.max(0, zip.length - 22 - 0xffff);
    i--
  ) {
    if (v.getUint32(i, true) === 0x06054b50) {
      e = i;
      break;
    }
  }
  if (e < 0) throw new Error("ZIP inválido");
  const count = v.getUint16(e + 10, true);
  const cdOffset = v.getUint32(e + 16, true);
  if (cdOffset === 0xffffffff || count === 0xffff) {
    throw new Error("ZIP64 não suportado");
  }
  const dec = new TextDecoder();
  const entries: ZipEntry[] = [];
  let p = cdOffset;
  for (let i = 0; i < count; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error("ZIP inválido");
    const nl = v.getUint16(p + 28, true);
    const xl = v.getUint16(p + 30, true);
    const cl = v.getUint16(p + 32, true);
    const len = 46 + nl + xl + cl;
    const name = dec.decode(zip.subarray(p + 46, p + 46 + nl));
    entries.push({ name, central: zip.slice(p, p + len) });
    p += len;
  }
  return { entries, cdOffset };
}

/** Pasta comum a todos os arquivos do ZIP ("EPKL_v1-4-2/"), ou "". */
export function zipRoot(entries: ZipEntry[]): string {
  const firsts = new Set(entries.map((x) => x.name.split("/")[0] ?? ""));
  if (firsts.size !== 1) return "";
  const only = [...firsts][0] ?? "";
  return entries.every((x) => x.name.startsWith(`${only}/`)) ? `${only}/` : "";
}

/**
 * Acrescenta arquivos a um ZIP. Arquivos com o mesmo nome saem do índice
 * (o EPKL original continua inteiro no começo do ZIP).
 */
export function appendToZip(zip: Uint8Array, add: ZipInput[]): Uint8Array {
  const { entries, cdOffset } = readCentral(zip);
  const names = new Set(add.map((a) => a.name.toLowerCase()));
  const kept = entries.filter((x) => !names.has(x.name.toLowerCase()));
  const when = new Date();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = cdOffset;
  for (const f of add) {
    const b = buildEntry(f, offset, when);
    locals.push(b.local);
    centrals.push(b.central);
    offset += b.local.length;
  }
  const cd = concat([...kept.map((x) => x.central), ...centrals]);
  return concat([
    zip.subarray(0, cdOffset),
    ...locals,
    cd,
    eocd(kept.length + add.length, cd.length, offset),
  ]);
}

export function downloadBytes(
  name: string,
  bytes: Uint8Array,
  type = "application/zip",
): void {
  const blob = new Blob([bytes as BlobPart], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
