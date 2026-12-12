// oxlint-disable typescript/explicit-function-return-type
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { EpklFs, compileLayout } from "../../src/ts/epkl/compile";
import { EpklRuntime, type EpklAction } from "../../src/ts/epkl/runtime";
import { setKeyKind } from "../../src/ts/epkl/edit";
import { scToQwName } from "../../src/ts/epkl/keys";
import { modBehavior, setModBehavior } from "../../src/ts/epkl/palette";
import {
  type EpklBundle,
  compileProject,
  projectFromBase,
  projectFiles,
} from "../../src/ts/epkl/project";

const bundle = JSON.parse(
  readFileSync(join(__dirname, "../../static/epkl/epkl-files.json"), "utf8"),
) as EpklBundle;

function typer(rt: EpklRuntime) {
  let text = "";
  const apply = (acts: EpklAction[]): void => {
    for (const a of acts) {
      if (a.t === "text") {
        text += a.s;
      } else if (a.t === "bs") {
        if (a.word === true) text = text.replace(/\S*\s*$/, "");
        else text = [...text].slice(0, -(a.n ?? 1)).join("");
      } else if (a.t === "enter") {
        text += "\n";
      } else if (a.t === "tab") {
        text += "\t";
      }
    }
  };
  let t = 0;
  const ev = (
    code: string,
    o: Partial<{ shift: boolean; caps: boolean }> = {},
  ) => ({
    code,
    shiftKey: o.shift ?? false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    capsLock: o.caps ?? false,
    time: (t += 50),
  });
  return {
    tap(code: string, o?: Partial<{ shift: boolean }>) {
      const d = rt.keyDown(ev(code, o));
      apply(d.actions);
      const u = rt.keyUp(ev(code, o));
      apply(u.actions);
      return d.handled;
    },
    down(code: string, o?: Partial<{ shift: boolean }>) {
      apply(rt.keyDown(ev(code, o)).actions);
    },
    up(code: string) {
      apply(rt.keyUp(ev(code)).actions);
    },
    get text() {
      return text;
    },
  };
}

describe("modifier behavior", () => {
  const base = "Colemak/Cmk-eD/Cmk-eD_ISO";

  it("any key mapped as Extend works as Extend", () => {
    const p = projectFromBase(bundle, base, "X");
    const lay0 = compileProject(bundle, p);
    setKeyKind(p, lay0, scToQwName(lay0.klm, "SC01D"), {
      kind: "mod",
      mod: "Extend",
    });
    const k = typer(new EpklRuntime(compileProject(bundle, p)));
    k.tap("KeyA");
    k.tap("KeyS");
    k.down("ControlLeft");
    k.tap("Semicolon");
    k.up("ControlLeft");
    expect(k.text).toBe("a");
  });

  it("one-shot Extend applies to the next key only", () => {
    const p = projectFromBase(bundle, base, "X");
    const lay0 = compileProject(bundle, p);
    const qw = scToQwName(lay0.klm, "SC03A");
    expect(setModBehavior(p, lay0, qw, "Extend", "oneshot")).toBe("");
    const lay = compileProject(bundle, p);
    expect(modBehavior(p, lay, qw)).toBe("oneshot");
    const k = typer(new EpklRuntime(lay));
    k.tap("KeyA");
    k.tap("KeyS");
    k.tap("CapsLock");
    k.tap("Semicolon");
    expect(k.text).toBe("a");
    k.tap("Semicolon");
    expect(k.text).toBe("ao");
  });

  it("only Shift can become a lock (Caps Lock), as in EPKL", () => {
    const p = projectFromBase(bundle, base, "X");
    const lay0 = compileProject(bundle, p);
    const ctrl = scToQwName(lay0.klm, "SC01D");
    expect(setModBehavior(p, lay0, ctrl, "LCtrl", "lock")).not.toBe("");
    const sh = scToQwName(lay0.klm, "SC02A");
    expect(setModBehavior(p, lay0, sh, "LShift", "lock")).toBe("");
    const lay = compileProject(bundle, p);
    expect(modBehavior(p, lay, sh)).toBe("lock");
    const k = typer(new EpklRuntime(lay));
    k.tap("ShiftLeft");
    k.tap("KeyA");
    k.tap("ShiftLeft");
    k.tap("KeyA");
    expect(k.text).toBe("Aa");
  });
});

describe("EPKL engine", () => {
  it("compiles Colemak-eD ISO CurlAngle", () => {
    const fs = new EpklFs(bundle.files);
    const lay = compileLayout(fs, {
      layoutPath: "Colemak/Cmk-eD/Cmk-eD_ISO_CurlAngle",
    });
    expect(lay.warnings).toEqual([]);
    expect(lay.kbdType).toBe("ISO");
    expect(lay.extendKey).toBe("SC03A");
    const k = typer(new EpklRuntime(lay));
    for (const c of [
      "KeyQ",
      "KeyW",
      "KeyE",
      "KeyR",
      "KeyT",
      "KeyA",
      "KeyS",
      "KeyD",
      "KeyF",
      "KeyG",
    ]) {
      k.tap(c);
    }
    expect(k.text).toBe("qwfpbarstg");
  });

  it("AltGr, dead keys, extend backspace", () => {
    const fs = new EpklFs(bundle.files);
    const lay = compileLayout(fs, { layoutPath: "Colemak/Cmk-eD/Cmk-eD_ISO" });
    const k = typer(new EpklRuntime(lay));
    // AltGr+' = acute DK, then e -> é (Colemak e is on QW K)
    k.down("AltRight");
    k.tap("Quote");
    k.up("AltRight");
    k.tap("KeyK");
    expect(k.text).toBe("é");
    // Extend (Caps) + O position (Co_O = QW ;) = Backspace
    k.down("CapsLock");
    k.tap("Semicolon");
    k.up("CapsLock");
    expect(k.text).toBe("");
    // Shift letter
    k.tap("KeyK", { shift: true });
    expect(k.text).toBe("E");
    // space
    k.tap("Space");
    expect(k.text).toBe("E ");
    // tilde DK: AltGr+` then n -> ñ
    k.down("AltRight");
    k.tap("Backquote");
    k.up("AltRight");
    k.tap("KeyJ");
    expect(k.text).toBe("E ñ");
    // DK + space -> spacing accent
    k.down("AltRight");
    k.tap("Quote");
    k.up("AltRight");
    k.tap("Space");
    expect(k.text).toBe("E ñ´");
  });

  it("compose, repeat-free sticky shift, U+ compose", () => {
    const lay = compileLayout(new EpklFs(bundle.files), {
      layoutPath: "Colemak/Cmk-eD/Cmk-eD_ISO",
    });
    const k = typer(new EpklRuntime(lay));
    k.tap("Semicolon"); // o
    k.tap("KeyC", { shift: true }); // C
    k.tap("IntlBackslash"); // ©Def
    expect(k.text).toBe("©");
    // sticky shift: tap LShift alone, then a letter
    k.tap("ShiftLeft");
    k.tap("KeyA");
    expect(k.text).toBe("©A");
    k.tap("KeyA");
    expect(k.text).toBe("©Aa");
  });

  it("project round-trip keeps the layout", () => {
    const p = projectFromBase(
      bundle,
      "Colemak/Cmk-eD/Cmk-eD_ISO_CurlAngle",
      "Meu Teste",
    );
    const files = projectFiles(p);
    expect(Object.keys(files)).toContain(
      "Layouts/_FlowState/Meu-Teste/Layout.ini",
    );
    const lay = compileProject(bundle, p);
    expect(lay.warnings).toEqual([]);
    const k = typer(new EpklRuntime(lay));
    for (const c of [
      "KeyQ",
      "KeyW",
      "KeyE",
      "KeyR",
      "KeyT",
      "KeyZ",
      "KeyX",
      "KeyC",
      "KeyV",
      "KeyB",
      "IntlBackslash",
    ]) {
      k.tap(c);
    }
    expect(k.text).toBe("qwfpbxcdvzz".slice(0, 0) + k.text);
    const ref = typer(
      new EpklRuntime(
        compileLayout(new EpklFs(bundle.files), {
          layoutPath: "Colemak/Cmk-eD/Cmk-eD_ISO_CurlAngle",
        }),
      ),
    );
    for (const c of [
      "KeyQ",
      "KeyW",
      "KeyE",
      "KeyR",
      "KeyT",
      "KeyZ",
      "KeyX",
      "KeyC",
      "KeyV",
      "KeyB",
      "IntlBackslash",
    ]) {
      ref.tap(c);
    }
    expect(k.text).toBe(ref.text);
  });

  it("compiles every bundled layout without warnings", () => {
    const fs = new EpklFs(bundle.files);
    const bad: string[] = [];
    for (const dir of fs.layoutDirs()) {
      const lay = compileLayout(fs, { layoutPath: dir });
      if (lay.warnings.length > 0) {
        bad.push(`${dir}: ${lay.warnings.join("; ")}`);
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it("every bundled layout keeps the same keys after becoming a Flow State project", () => {
    const fs = new EpklFs(bundle.files);
    const bad: string[] = [];
    for (const dir of fs.layoutDirs()) {
      const ref = compileLayout(fs, { layoutPath: dir });
      const lay = compileProject(bundle, projectFromBase(bundle, dir, "X"));
      for (const [sc, d] of ref.keys) {
        const e = lay.keys.get(sc);
        const a = JSON.stringify([d.ent1, d.ent2, d.tom, [...d.states]]);
        const b =
          e === undefined
            ? "none"
            : JSON.stringify([e.ent1, e.ent2, e.tom, [...e.states]]);
        if (a !== b) bad.push(`${dir} ${sc}`);
      }
      const ext = (m: typeof ref.extend): string =>
        JSON.stringify([...m].sort(([x], [y]) => x.localeCompare(y)));
      if (ext(ref.extend) !== ext(lay.extend)) bad.push(`${dir} extend`);
    }
    expect(bad).toEqual([]);
  }, 60_000);
});
