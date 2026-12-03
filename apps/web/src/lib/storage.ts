import { nanoid } from "nanoid";
import {
  INITIAL_VIEWPORT,
  MAX_BOARD_NAME_LENGTH,
  fromBoardData,
  normalizeBoardName,
  normalizePreferences,
  toBoardData,
  type BoardContent,
  type Preferences,
} from "@sketchboard/react";

const INDEX_KEY = "whiteboard:boards";
const BOARD_KEY_PREFIX = "whiteboard:board:";
const PREFERENCES_KEY = "whiteboard:preferences";

export const DEFAULT_BOARD_NAME = "Board sem título";

export interface BoardSummary {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function readItem(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : parseJson(raw);
  } catch {
    return null;
  }
}

function writeItem(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Não foi possível salvar "${key}".`, error);
    return false;
  }
}

function removeItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.warn(`Não foi possível apagar "${key}".`, error);
  }
}

function boardKey(id: string): string {
  return BOARD_KEY_PREFIX + id;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isValidSummary(value: unknown): value is BoardSummary {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    isNumber(value.createdAt) &&
    isNumber(value.updatedAt)
  );
}

function readIndex(): BoardSummary[] {
  const data = readItem(INDEX_KEY);
  return Array.isArray(data) ? data.filter(isValidSummary) : [];
}

export function listBoards(): BoardSummary[] {
  return readIndex().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function loadStoredBoard(id: string): BoardContent | null {
  const result = fromBoardData(readItem(boardKey(id)));
  if (!result.ok) {
    console.warn(`Board "${id}" salvo inválido.`);
    return null;
  }
  return { ...result.content, name: result.content.name || DEFAULT_BOARD_NAME };
}

export function saveStoredBoard(id: string, content: BoardContent): boolean {
  if (!writeItem(boardKey(id), toBoardData(content))) return false;
  const now = Date.now();
  const index = readIndex();
  const existing = index.find((summary) => summary.id === id);
  const summary = { id, name: content.name, createdAt: existing?.createdAt ?? now, updatedAt: now };
  return writeItem(INDEX_KEY, existing ? index.map((s) => (s.id === id ? summary : s)) : [...index, summary]);
}

export function createStoredBoard(content: Partial<BoardContent> = {}): string | null {
  const id = nanoid(10);
  const board: BoardContent = {
    name: normalizeBoardName(content.name) ?? DEFAULT_BOARD_NAME,
    elements: content.elements ?? [],
    viewport: content.viewport ?? INITIAL_VIEWPORT,
  };
  return saveStoredBoard(id, board) ? id : null;
}

export function duplicateStoredBoard(id: string): string | null {
  const board = loadStoredBoard(id);
  if (!board) return null;
  return createStoredBoard({ ...board, name: `${board.name} (cópia)`.slice(0, MAX_BOARD_NAME_LENGTH) });
}

export function renameStoredBoard(id: string, name: string): boolean {
  const board = loadStoredBoard(id);
  if (!board) return false;
  return saveStoredBoard(id, { ...board, name: normalizeBoardName(name) ?? DEFAULT_BOARD_NAME });
}

export function deleteStoredBoard(id: string): void {
  removeItem(boardKey(id));
  writeItem(
    INDEX_KEY,
    readIndex().filter((summary) => summary.id !== id),
  );
}

export function loadPreferences(): Preferences {
  return normalizePreferences(readItem(PREFERENCES_KEY));
}

export function savePreferences(preferences: Preferences): void {
  writeItem(PREFERENCES_KEY, preferences);
}

export function debounce<A extends unknown[]>(fn: (...args: A) => void, delay: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: A | undefined;

  const run = () => {
    clearTimeout(timer);
    timer = undefined;
    if (!pending) return;
    const args = pending;
    pending = undefined;
    fn(...args);
  };

  const debounced = (...args: A) => {
    pending = args;
    clearTimeout(timer);
    timer = setTimeout(run, delay);
  };
  debounced.flush = run;
  debounced.cancel = () => {
    clearTimeout(timer);
    pending = undefined;
  };
  return debounced;
}
