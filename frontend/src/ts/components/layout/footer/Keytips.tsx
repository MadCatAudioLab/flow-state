import { JSXElement, Show } from "solid-js";

import { getConfig } from "../../../config/store";
import { isFocusMode } from "../../../states/test";
import { cn } from "../../../utils/cn";
import { CommandlineHotkey } from "../../core/hotkeys/CommandlineHotkey";

export function Keytips(): JSXElement {
  return (
    <Show when={getConfig.showKeyTips}>
      <div
        class={cn("mb-8 flex flex-col items-center gap-2 transition-opacity", {
          "opacity-0": isFocusMode(),
        })}
      >
        <div class="flex items-center gap-2">
          <kbd>tab</kbd>
          <span>- recomeça o parágrafo (no início, volta ao anterior)</span>
        </div>

        <div class="flex items-center gap-2">
          <CommandlineHotkey />
          <span>- linha de comando</span>
        </div>
      </div>
    </Show>
  );
}
