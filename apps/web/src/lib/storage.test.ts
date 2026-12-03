import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FORMAT_VERSION, INITIAL_VIEWPORT, type BoardContent } from "@sketchboard/react";
import { DEFAULT_BOARD_NAME, createStoredBoard, listBoards, loadStoredBoard, saveStoredBoard } from "./storage";

const storage = new Map<string, string>();

const board: BoardContent = { name: "Fluxo", elements: [], viewport: { offsetX: 10, offsetY: -5, zoom: 2 } };

beforeEach(() => {
  storage.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("board salvo no navegador", () => {
  it("grava com a versão atual, relê o mesmo conteúdo e entra na lista", () => {
    expect(saveStoredBoard("abc", board)).toBe(true);
    expect(JSON.parse(storage.get("whiteboard:board:abc") ?? "{}").version).toBe(FORMAT_VERSION);
    expect(loadStoredBoard("abc")).toEqual(board);
    expect(listBoards().map((summary) => summary.name)).toEqual(["Fluxo"]);
  });

  it("abre o que foi salvo antes da versão", () => {
    storage.set("whiteboard:board:antigo", JSON.stringify(board));
    expect(loadStoredBoard("antigo")).toEqual(board);
  });

  it("não abre o que foi salvo por uma versão mais nova", () => {
    storage.set("whiteboard:board:novo", JSON.stringify({ ...board, version: FORMAT_VERSION + 1 }));
    expect(loadStoredBoard("novo")).toBeNull();
  });

  it("usa o nome padrão do app quando falta o nome", () => {
    const id = createStoredBoard({ name: "   " });
    expect(id && loadStoredBoard(id)).toEqual({ name: DEFAULT_BOARD_NAME, elements: [], viewport: INITIAL_VIEWPORT });
  });
});
