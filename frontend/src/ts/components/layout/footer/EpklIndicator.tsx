import { JSXElement, Show } from "solid-js";

import { getEpklOn, getEpklVersion, setEpklTyping } from "../../../epkl/active";
import { loadProject } from "../../../epkl/project";
import { Fa } from "../../common/Fa";

/** Flow State: mostra o layout EPKL ligado na digitação, com "release". */
export function EpklIndicator(): JSXElement {
  const name = (): string => {
    getEpklVersion();
    return loadProject()?.name ?? "EPKL";
  };
  return (
    <Show when={getEpklOn()}>
      <button
        type="button"
        class="flex items-center gap-2 rounded px-2 py-1 text-main hover:bg-main hover:text-bg"
        title="o EPKL está interceptando o teclado; clique para soltar e voltar ao teclado normal"
        onClick={() => void setEpklTyping(false)}
      >
        <Fa icon="fa-keyboard" />
        <span>{name()} · release</span>
      </button>
    </Show>
  );
}
