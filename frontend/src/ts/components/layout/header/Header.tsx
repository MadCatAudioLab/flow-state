import { JSXElement } from "solid-js";

import { getIsScreenshotting } from "../../../states/core";
import { isFocusMode } from "../../../states/test";
import { cn } from "../../../utils/cn";
import { isLoadingShown } from "../../core/PageSwitcher";
import { Logo } from "./Logo";
import { Nav } from "./Nav";
import { SessionTimer } from "./FlowPanels";

export function Header(): JSXElement {
  return (
    <header
      class={cn("flex place-items-center gap-2", {
        "opacity-0": getIsScreenshotting(),
      })}
      data-ui-element="header"
      data-focused={isFocusMode() ? "" : undefined}
      inert={isLoadingShown()}
    >
      {/* Flow State: the logo stays in the top left corner */}
      <div style={{ position: "fixed", top: "1.4rem", left: "1.5rem", "z-index": "6" }}>
        <Logo />
      </div>
      <Nav />
      <SessionTimer />
    </header>
  );
}
