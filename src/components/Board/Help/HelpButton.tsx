import { lazy } from "react";
import { LuCircleHelp } from "react-icons/lu";
import styles from "./Help.module.scss";
import { IconButton } from "../../../ui/IconButton/IconButton";
import { useBoardStore, useBoardStoreApi } from "../../../store/boardStoreContext";
import { LazyPart } from "../LazyPart";
import { failToLoad } from "../lazyLoad";
import { SHORTCUTS, formatShortcut } from "../shortcuts";
import { useMessages } from "../../../i18n/useMessages";

const HelpDialog = lazy(() => import("./HelpDialog").then((module) => ({ default: module.HelpDialog })));

export function HelpButton() {
  const boardStore = useBoardStoreApi();
  const open = useBoardStore((s) => s.helpOpen);
  const setHelpOpen = useBoardStore((s) => s.setHelpOpen);
  const messages = useMessages();

  return (
    <div className={styles.button}>
      <IconButton
        icon={LuCircleHelp}
        label={messages.help.button}
        shortcut={formatShortcut(SHORTCUTS.help.keys)}
        size="sm"
        tooltipSide="top"
        active={open}
        onClick={() => setHelpOpen(!open)}
      />
      {open && (
        <LazyPart onError={() => failToLoad(boardStore, () => setHelpOpen(false))}>
          <HelpDialog onClose={() => setHelpOpen(false)} />
        </LazyPart>
      )}
    </div>
  );
}
