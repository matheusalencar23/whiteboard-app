import { flushBoardSave } from "../../store/appBoardSaving";
import type { BoardContent } from "@sketchboard/react";
import { listBoards, loadStoredBoard, type BoardSummary } from "../../lib/storage";

export interface BoardEntry {
  summary: BoardSummary;
  content: BoardContent | null;
}

export function homeLoader(): BoardEntry[] {
  flushBoardSave();
  return listBoards().map((summary) => ({ summary, content: loadStoredBoard(summary.id) }));
}
