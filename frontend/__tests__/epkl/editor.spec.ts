import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type EpklBundle,
  compileProject,
  projectFromBase,
} from "../../src/ts/epkl/project";
import { swapExtend } from "../../src/ts/epkl/edit";
import { applyPaletteItem, isStickyKey } from "../../src/ts/epkl/palette";
import { EpklRuntime } from "../../src/ts/epkl/runtime";
import { FieldEditor } from "../../src/ts/epkl/textedit";

const bundle = JSON.parse(
  readFileSync(join(__dirname, "../../static/epkl/epkl-files.json"), "utf8"),
) as EpklBundle;

let t = 0;
const ev = (
  code: string,
  o: { ctrl?: boolean; caps?: boolean } = {},
): Parameters<EpklRuntime["keyDown"]>[0] => ({
  code,
  shiftKey: false,
  ctrlKey: o.ctrl ?? false,
  altKey: false,
  metaKey: false,
  capsLock: false,
  time: (t += 50),
});

describe("drag", () => {
  it("swaps two keys' functions on an Extend layer", () => {
    const p = projectFromBase(
      bundle,
      "Colemak/Cmk-eD/Cmk-eD_ISO_CurlAngle",
      "X",
    );
    const lay = compileProject(bundle, p);
    const ext = (l: typeof lay, sc: string): string | undefined =>
      l.extend.get(sc)?.[1]?.entry;
    const scs = [...lay.extend.keys()].filter(
      (sc) => (ext(lay, sc) ?? "") !== "",
    );
    const a = scs[0] ?? "";
    const b = scs.find((sc) => ext(lay, sc) !== ext(lay, a)) ?? "";
    expect(b).not.toBe("");
    const ea = ext(lay, a);
    const eb = ext(lay, b);
    swapExtend(p, lay, a, b, 1);
    const after = compileProject(bundle, p);
    expect(ext(after, a)).toBe(eb);
    expect(ext(after, b)).toBe(ea);
  });

  it("swaps ^x and ^c when the Extend layer is remapped (hard layer)", () => {
    const p = projectFromBase(
      bundle,
      "Colemak/Cmk-eD/Cmk-eD_ISO_CurlAngle",
      "X",
    );
    const lay = compileProject(bundle, p);
    const ext = (l: typeof lay, sc: string): string | undefined =>
      l.extend.get(sc)?.[1]?.entry;
    const x = [...lay.extend.keys()].find((sc) => ext(lay, sc) === "β^x");
    const c = [...lay.extend.keys()].find((sc) => ext(lay, sc) === "β^c");
    expect([x !== undefined, c !== undefined]).toEqual([true, true]);
    swapExtend(p, lay, x ?? "", c ?? "", 1);
    const after = compileProject(bundle, p);
    expect(ext(after, x ?? "")).toBe("β^c");
    expect(ext(after, c ?? "")).toBe("β^x");
    for (const sc of lay.extend.keys()) {
      if (sc === x || sc === c) continue;
      expect([sc, ext(after, sc)]).toEqual([sc, ext(lay, sc)]);
    }
  });
});

describe("palette", () => {
  it("sticky on an unmapped Ctrl makes it a one-shot modifier", () => {
    const p = projectFromBase(bundle, "QWERTY/QWE-eD_ANS", "X");
    const err = applyPaletteItem(
      p,
      compileProject(bundle, p),
      "QWLCT",
      { t: "layer", state: 0 },
      { label: "sticky", kind: "sticky", value: "" },
    );
    expect(err).toBe("");
    const lay = compileProject(bundle, p);
    expect(isStickyKey(p, lay, "QWLCT")).toBe(true);
    const rt = new EpklRuntime(lay);
    rt.keyDown(ev("ControlLeft", { ctrl: true }));
    rt.keyUp(ev("ControlLeft"));
    expect(rt.keyDown(ev("KeyA")).actions).toEqual([
      { t: "key", name: "a", mods: "^" },
    ]);
  });

  it("a letter in the normal layer also sets its capital on Shift", () => {
    const p = projectFromBase(bundle, "QWERTY/QWE-eD_ANS", "X");
    applyPaletteItem(
      p,
      compileProject(bundle, p),
      "QW_Q",
      { t: "layer", state: 0 },
      { label: "ç", kind: "char", value: "ç" },
    );
    const rt = new EpklRuntime(compileProject(bundle, p));
    expect(rt.keyDown(ev("KeyQ")).actions).toEqual([{ t: "text", s: "ç" }]);
  });
});

describe("text field", () => {
  it("moves, selects and edits like Windows", () => {
    const f = new FieldEditor();
    let s = { value: "", start: 0, end: 0 };
    s = f.apply(s, [{ t: "text", s: "abc def" }]);
    s = f.apply(s, [{ t: "key", name: "Left", mods: "^" }]);
    s = f.apply(s, [{ t: "text", s: "X" }]);
    expect(s.value).toBe("abc Xdef");
    s = f.apply(s, [{ t: "key", name: "Home", mods: "+" }]);
    expect([s.start, s.end]).toEqual([0, 5]);
    s = f.apply(s, [{ t: "bs" }]);
    expect(s.value).toBe("def");
    s = f.apply(s, [{ t: "key", name: "z", mods: "^" }]);
    expect(s.value).toBe("abc Xdef");
  });
});

describe("layout catalog", () => {
  it("groups layouts by keyboard type and family", async () => {
    const { EpklFs } = await import("../../src/ts/epkl/compile");
    const { groupLayouts, parseLayoutDir } =
      await import("../../src/ts/epkl/catalog");
    expect(
      parseLayoutDir("Colemak/Cmk-eD-BrPt/Cmk-eD-BrPt_ISO_CurlAWide"),
    ).toEqual({ base: "Cmk-eD-BrPt", kbd: "ISO", mods: "CurlAWide" });
    const dirs = new EpklFs(bundle.files).layoutDirs();
    const blocks = groupLayouts(dirs.map((dir) => ({ dir, name: dir })));
    const all = blocks.flatMap((b) =>
      b.families.flatMap((f) => f.variants.map((v) => v.dir)),
    );
    expect(all.sort()).toEqual([...dirs].sort());
    const iso = blocks.find((b) => b.id === "ISO");
    const br = iso?.families.find((f) => f.id === "Colemak/Cmk-eD-BrPt");
    expect(br?.label).toContain("português");
  });
});
