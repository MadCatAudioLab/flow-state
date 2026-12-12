import { useQuery } from "@tanstack/solid-query";
import {
  createMemo,
  createSignal,
  JSXElement,
  onCleanup,
  Show,
} from "solid-js";

import { usePendingConnectionsQuery } from "../../../collections/connections";
import { getLang, toggleLang } from "../../../flowstate/i18n";
import { createEffectOn } from "../../../hooks/effects";
import { useRefWithUtils } from "../../../hooks/useRefWithUtils";
import { getServerConfigurationQueryOptions } from "../../../queries/server-configuration";
import { getUserData } from "../../../queries/user";
import {
  getAccountButtonSpinner,
  getAnimatedLevel,
  setAnimatedLevel,
} from "../../../states/header";
import { showModal } from "../../../states/modals";
import { getRoutePage } from "../../../states/router";
import { isFocusMode } from "../../../states/test";
import { restartTest } from "../../../test/test-logic";
import { cn } from "../../../utils/cn";
import { getLevelFromTotalXp } from "../../../utils/levels";
import { Anime } from "../../common/anime";
import { AnimePresence } from "../../common/anime/AnimePresence";
import { Button } from "../../common/Button";
import { NotificationBubble } from "../../common/NotificationBubble";
import { User } from "../../common/User";
import { AccountMenu } from "./AccountMenu";
import { AccountXpBar } from "./AccountXpBar";
import { TEXT_BUTTON, TipsButton, toggleTimerSettings } from "./FlowPanels";

export function Nav(): JSXElement {
  const [getAccountMenuOpen, setAccountMenuOpen] = createSignal(false);
  const isCoarse = () => window.matchMedia("(pointer: coarse)").matches;
  const [accountMenuRef, accountMenuEl] = useRefWithUtils<HTMLDivElement>();

  const pendingConnections = usePendingConnectionsQuery();

  const handleClickOutside = (e: MouseEvent) => {
    const el = accountMenuEl();
    if (getAccountMenuOpen() && el && !el.native.contains(e.target as Node)) {
      setAccountMenuOpen(false);
    }
  };
  document.addEventListener("click", handleClickOutside);
  onCleanup(() => document.removeEventListener("click", handleClickOutside));

  const buttonClass = () =>
    cn("aspect-square", {
      "opacity-(--nav-focus-opacity)": isFocusMode(),
    });

  // on sign in and out only: XP gains animate the level through the XP bar
  createEffectOn(
    () => getUserData()?.uid,
    (uid) => {
      if (uid === undefined) {
        setAnimatedLevel(0);
        return;
      }
      setAnimatedLevel(getLevelFromTotalXp(getUserData()?.xp ?? 0));
    },
  );

  const showFriendsNotificationBubble = createMemo((): boolean => {
    return pendingConnections().length > 0;
  });

  const showAlertsNotificationBubble = createMemo((): boolean => {
    const userData = getUserData();
    if (userData === undefined) return false;

    return userData.inboxUnreadSize > 0;
  });

  const serverConfig = useQuery(() => getServerConfigurationQueryOptions());
  const showLoginButton = (): boolean =>
    serverConfig.data?.users.signUp ?? true;

  return (
    <nav
      class={cn("z-5 flex flex-col items-center gap-2")}
      style={{
        position: "fixed",
        left: "1.25rem",
        top: "50%",
        transform: "translateY(-50%)",
      }}
    >
      <Button
        variant="text"
        fa={{
          icon: "fa-keyboard",
          fixedWidth: true,
        }}
        to="/"
        class={buttonClass()}
        dataset={{
          "data-nav-item": "test",
        }}
        onClick={() => {
          if (getRoutePage() === "test") void restartTest();
        }}
      />
      <Button
        variant="text"
        fa={{
          icon: "fa-book",
          fixedWidth: true,
        }}
        dataset={{
          "data-nav-item": "books",
        }}
        balloon={{ text: "livros", position: "right" }}
        class={buttonClass()}
        onClick={() => showModal("Books")}
      />
      <Button
        variant="text"
        fa={{
          icon: "fa-th",
          fixedWidth: true,
        }}
        class={buttonClass()}
        dataset={{
          "data-nav-item": "epkl",
        }}
        balloon={{ text: "layouts EPKL", position: "right" }}
        to="/epkl"
      />
      <Button
        variant="text"
        fa={{
          icon: "fa-info",
          fixedWidth: true,
        }}
        class={buttonClass()}
        dataset={{
          "data-nav-item": "about",
        }}
        to="/about"
      />
      <Button
        variant="text"
        fa={{
          icon: "fa-cog",
          fixedWidth: true,
        }}
        class={buttonClass()}
        to="/settings"
        dataset={{
          "data-nav-item": "settings",
        }}
      />
      <TipsButton class={buttonClass()} />
      <button
        id="fs-timer-settings-btn"
        type="button"
        class={cn(TEXT_BUTTON, buttonClass())}
        aria-label="pausas"
        data-balloon-pos="right"
        onClick={() => toggleTimerSettings()}
      >
        <i class="fas fa-fw fa-hourglass-half" />
      </button>
      {/* idioma: mostra para qual língua o clique troca */}
      <button
        id="fs-lang-btn"
        type="button"
        class={cn(TEXT_BUTTON, buttonClass())}
        aria-label={getLang() === "en" ? "Português" : "English"}
        data-balloon-pos="right"
        data-i18n-skip
        onClick={() => toggleLang()}
      >
        <i class="fas fa-fw fa-globe"></i>
      </button>
    </nav>
  );
}
