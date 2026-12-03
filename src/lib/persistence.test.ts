import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import boardV0 from "./fixtures/board-v0.whiteboard.json?raw";
import boardV1 from "./fixtures/board-v1.whiteboard.json?raw";
import { FORMAT_VERSION, migrate } from "./migrations";
import {
  DEFAULT_BOARD_NAME,
  loadStoredBoard,
  parseBoardFile,
  parseClipboard,
  saveStoredBoard,
  serializeBoardFile,
  serializeClipboard,
  type BoardContent,
} from "./persistence";

type RawElement = Record<string, unknown>;
type RawBoard = Record<string, unknown> & { elements: RawElement[] };

const FIXTURES: Record<number, string> = { 0: boardV0, 1: boardV1 };

function parsed(raw: string, fallbackName = "arquivo"): BoardContent {
  const result = parseBoardFile(raw, fallbackName);
  if (!result.ok) throw new Error(`esperava um board válido, veio "${result.reason}"`);
  return result.content;
}

function current(): RawBoard {
  const raw = FIXTURES[FORMAT_VERSION];
  if (!raw) throw new Error(`falta o arquivo de exemplo da versão ${FORMAT_VERSION} em src/lib/fixtures`);
  return JSON.parse(raw);
}

function edited(change: (board: RawBoard) => void): string {
  const board = current();
  change(board);
  return JSON.stringify(board);
}

function firstOfType(board: RawBoard, type: string): RawElement {
  const element = board.elements.find((el) => el.type === type);
  if (!element) throw new Error(`o arquivo de exemplo não tem "${type}"`);
  return element;
}

describe("versões do formato", () => {
  it("tem um arquivo de exemplo para cada versão", () => {
    for (let version = 0; version <= FORMAT_VERSION; version++) expect(FIXTURES[version]).toBeDefined();
  });

  it("abre o arquivo de exemplo de cada versão com o mesmo conteúdo", () => {
    const latest = parsed(FIXTURES[FORMAT_VERSION]);
    expect(latest.elements).toHaveLength(98);
    for (let version = 0; version < FORMAT_VERSION; version++) expect(parsed(FIXTURES[version])).toEqual(latest);
  });

  it("trata o arquivo sem versão como a versão 0", () => {
    expect(JSON.parse(boardV0).version).toBeUndefined();
    expect(parseBoardFile(boardV0, "x").ok).toBe(true);
  });

  it("migra até a versão atual", () => {
    const result = migrate(JSON.parse(boardV0));
    expect(result.ok && result.data.version).toBe(FORMAT_VERSION);
  });

  it("recusa um arquivo de versão mais nova", () => {
    const raw = edited((board) => (board.version = FORMAT_VERSION + 1));
    expect(parseBoardFile(raw, "x")).toEqual({ ok: false, reason: "newer" });
  });

  it.each([["1"], [-1], [1.5], [null]])("recusa a versão %j", (version) => {
    const raw = edited((board) => (board.version = version));
    expect(parseBoardFile(raw, "x")).toEqual({ ok: false, reason: "invalid" });
  });
});

describe("arquivo do board", () => {
  it("grava a versão atual e relê o mesmo conteúdo", () => {
    const content = parsed(boardV0);
    const raw = serializeBoardFile(content);
    expect(JSON.parse(raw)).toMatchObject({ type: "whiteboard", version: FORMAT_VERSION });
    expect(parsed(raw)).toEqual(content);
  });

  it("usa o nome do arquivo e depois o nome padrão quando falta o nome", () => {
    const raw = edited((board) => delete board.name);
    expect(parsed(raw, "meu arquivo").name).toBe("meu arquivo");
    expect(parsed(raw, "   ").name).toBe(DEFAULT_BOARD_NAME);
  });

  it("solta as setas ligadas a uma forma que não está no arquivo", () => {
    const raw = edited((board) => {
      const arrow = board.elements.find((el) => el.type === "arrow" && el.startBinding);
      const bound = (arrow?.startBinding as { elementId: string }).elementId;
      board.elements = board.elements.filter((el) => el.id !== bound);
    });
    const arrows = parsed(raw).elements.filter((el) => el.type === "arrow");
    const ids = new Set(parsed(raw).elements.map((el) => el.id));
    for (const arrow of arrows) {
      if (arrow.startBinding) expect(ids.has(arrow.startBinding.elementId)).toBe(true);
      if (arrow.endBinding) expect(ids.has(arrow.endBinding.elementId)).toBe(true);
    }
  });

  it.each([
    ["texto que não é JSON", "{ quebrado"],
    ["outro tipo de arquivo", JSON.stringify({ type: "outro", elements: [] })],
    ["ids repetidos", edited((board) => board.elements.push({ ...board.elements[0] }))],
    ["zoom fora do limite", edited((board) => ((board.viewport as RawElement).zoom = 1000))],
    ["tipo de elemento desconhecido", edited((board) => (board.elements[0].type = "triangulo"))],
    ["elemento sem seed", edited((board) => delete board.elements[0].seed)],
    ["cor que não é texto", edited((board) => ((board.elements[0].style as RawElement).strokeColor = 3))],
    ["formato de shape desconhecido", edited((board) => (firstOfType(board, "shape").kind = "estrela-cadente"))],
    ["seta com um ponto só", edited((board) => (firstOfType(board, "arrow").points = [{ x: 0, y: 0 }]))],
    ["texto sem estilo", edited((board) => delete firstOfType(board, "text").textStyle)],
    ["compartimentos sem seções", edited((board) => (firstOfType(board, "compartments").sections = []))],
    [
      "linha de tabela com colunas a menos",
      edited((board) => {
        const table = firstOfType(board, "table");
        (table.cells as unknown[][])[0] = (table.cells as unknown[][])[0].slice(1);
      }),
    ],
    [
      "mesclagem que passa da tabela",
      edited((board) => {
        const table = firstOfType(board, "table");
        (table.cells as RawElement[][])[0][0].colSpan = 99;
      }),
    ],
  ])("recusa %s", (_, raw) => {
    expect(parseBoardFile(raw, "x")).toEqual({ ok: false, reason: "invalid" });
  });
});

describe("área de transferência", () => {
  const elements = parsed(boardV0).elements.slice(0, 5);

  it("grava a versão atual e relê os mesmos elementos", () => {
    const raw = serializeClipboard(elements);
    expect(JSON.parse(raw).version).toBe(FORMAT_VERSION);
    expect(parseClipboard(raw)).toEqual(elements);
  });

  it("aceita o que foi copiado antes da versão", () => {
    expect(parseClipboard(JSON.stringify({ type: "whiteboard", elements }))).toEqual(elements);
  });

  it("aceita o conteúdo de um arquivo do board", () => {
    expect(parseClipboard(boardV0)).toHaveLength(98);
  });

  it.each([
    ["texto comum", "olá"],
    ["lista vazia", JSON.stringify({ type: "whiteboard", version: FORMAT_VERSION, elements: [] })],
    ["versão mais nova", JSON.stringify({ type: "whiteboard", version: FORMAT_VERSION + 1, elements })],
  ])("ignora %s", (_, raw) => {
    expect(parseClipboard(raw)).toBeNull();
  });
});

describe("board salvo no navegador", () => {
  const storage = new Map<string, string>();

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

  it("grava com a versão atual e relê o mesmo conteúdo", () => {
    const content = parsed(boardV0);
    expect(saveStoredBoard("abc", content)).toBe(true);
    expect(JSON.parse(storage.get("whiteboard:board:abc") ?? "{}").version).toBe(FORMAT_VERSION);
    expect(loadStoredBoard("abc")).toEqual(content);
  });

  it("abre o que foi salvo antes da versão", () => {
    const { name, elements, viewport } = JSON.parse(boardV0);
    storage.set("whiteboard:board:antigo", JSON.stringify({ name, elements, viewport }));
    expect(loadStoredBoard("antigo")).toEqual(parsed(boardV0));
  });

  it("não abre o que foi salvo por uma versão mais nova", () => {
    const { name, elements, viewport } = JSON.parse(boardV0);
    storage.set("whiteboard:board:novo", JSON.stringify({ version: FORMAT_VERSION + 1, name, elements, viewport }));
    expect(loadStoredBoard("novo")).toBeNull();
  });
});
