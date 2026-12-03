import type { BoardStore } from "../../store/boardStore";

export function failToLoad(boardStore: BoardStore, close: () => void) {
  close();
  const { showNotice, messages } = boardStore.getState();
  showNotice(messages.common.loadFailed, "error");
}
