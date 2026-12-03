import {
  ARROWHEADS,
  CORNER_STYLES,
  FILL_STYLES,
  FONT_FAMILIES,
  SHAPE_KINDS,
  STROKE_STYLES,
  TEXT_ALIGNS,
  VERTICAL_ALIGNS,
  type BoardElement,
  type ElementType,
} from "./elements/types";
import { updateBoundArrows } from "./elements/bindings";
import { MAX_ZOOM, MIN_ZOOM, type Viewport } from "./viewport";
import { GRID_STYLES, type GridStyle } from "./render/grid";
import { THEME_MODES, type ThemeMode } from "./theme";
import { FORMAT_VERSION, migrate } from "./migrations";

export interface BoardContent {
  name: string;
  elements: BoardElement[];
  viewport: Viewport;
}

export interface BoardData extends BoardContent {
  version: number;
}

export interface Preferences {
  showGrid: boolean;
  gridStyle: GridStyle;
  libraryOpen: boolean;
  themeMode: ThemeMode;
  collapsedLibraryGroups: string[];
}

const FILE_TYPE = "whiteboard";

export type BoardFileResult = { ok: true; content: BoardContent } | { ok: false; reason: "invalid" | "newer" };

export const MAX_BOARD_NAME_LENGTH = 80;

export function normalizeBoardName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.replace(/\s+/g, " ").trim().slice(0, MAX_BOARD_NAME_LENGTH);
  return name === "" ? null : name;
}

export const DEFAULT_PREFERENCES: Preferences = {
  showGrid: true,
  gridStyle: "dots",
  libraryOpen: false,
  themeMode: "system",
  collapsedLibraryGroups: [],
};

const ELEMENT_TYPES: Record<ElementType, true> = {
  rectangle: true,
  ellipse: true,
  diamond: true,
  shape: true,
  compartments: true,
  table: true,
  arrow: true,
  freedraw: true,
  text: true,
};

export function normalizePreferences(value: unknown): Preferences {
  if (!isObject(value)) return DEFAULT_PREFERENCES;
  return {
    showGrid: typeof value.showGrid === "boolean" ? value.showGrid : DEFAULT_PREFERENCES.showGrid,
    gridStyle: GRID_STYLES.find((style) => style === value.gridStyle) ?? DEFAULT_PREFERENCES.gridStyle,
    libraryOpen: typeof value.libraryOpen === "boolean" ? value.libraryOpen : DEFAULT_PREFERENCES.libraryOpen,
    themeMode: THEME_MODES.find((mode) => mode === value.themeMode) ?? DEFAULT_PREFERENCES.themeMode,
    collapsedLibraryGroups: Array.isArray(value.collapsedLibraryGroups)
      ? value.collapsedLibraryGroups.filter((id): id is string => typeof id === "string")
      : DEFAULT_PREFERENCES.collapsedLibraryGroups,
  };
}

export function toBoardData({ name, elements, viewport }: BoardContent): BoardData {
  return { version: FORMAT_VERSION, name, elements, viewport };
}

export function fromBoardData(data: unknown, fallbackName = ""): BoardFileResult {
  if (!isObject(data)) return { ok: false, reason: "invalid" };
  const migrated = migrate(data);
  if (!migrated.ok) return migrated;
  const content = readBoardContent(migrated.data);
  if (!content) return { ok: false, reason: "invalid" };
  const name = normalizeBoardName(migrated.data.name) ?? normalizeBoardName(fallbackName) ?? "";
  return { ok: true, content: { ...content, name } };
}

export function serializeBoardFile(content: BoardContent): string {
  return JSON.stringify({ type: FILE_TYPE, ...toBoardData(content) }, null, 2);
}

export function parseBoardFile(raw: string, fallbackName = ""): BoardFileResult {
  const data = parseJson(raw);
  if (!isObject(data) || data.type !== FILE_TYPE) return { ok: false, reason: "invalid" };
  return fromBoardData(data, fallbackName);
}

export function serializeClipboard(elements: BoardElement[]): string {
  return JSON.stringify({ type: FILE_TYPE, version: FORMAT_VERSION, elements });
}

export function parseClipboard(raw: string): BoardElement[] | null {
  if (!raw.trimStart().startsWith("{")) return null;
  const data = parseJson(raw);
  if (!isObject(data) || data.type !== FILE_TYPE) return null;
  const migrated = migrate(data);
  if (!migrated.ok) return null;
  const { elements } = migrated.data;
  if (!Array.isArray(elements) || elements.length === 0 || !elements.every(isValidElement)) return null;
  return elements;
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function readBoardContent(data: Record<string, unknown>): Omit<BoardContent, "name"> | null {
  const { elements, viewport } = data;
  if (!Array.isArray(elements) || !elements.every(isValidElement)) return null;
  if (!isValidViewport(viewport)) return null;
  if (new Set(elements.map((el) => el.id)).size !== elements.length) return null;
  return { elements: updateBoundArrows(elements, []), viewport };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isValidViewport(value: unknown): value is Viewport {
  return (
    isObject(value) &&
    isNumber(value.offsetX) &&
    isNumber(value.offsetY) &&
    isNumber(value.zoom) &&
    value.zoom >= MIN_ZOOM &&
    value.zoom <= MAX_ZOOM
  );
}

function isValidPoints(value: unknown): boolean {
  return Array.isArray(value) && value.every((p) => isObject(p) && isNumber(p.x) && isNumber(p.y));
}

function isValidSegments(value: unknown): boolean {
  if (value === undefined) return true;
  return (
    Array.isArray(value) &&
    value.every((s) => isObject(s) && isValidPoints([s.start, s.end]))
  );
}

function isValidBinding(value: unknown): boolean {
  if (value === null) return true;
  if (!isObject(value) || typeof value.elementId !== "string") return false;
  if (typeof value.fixed !== "boolean") return false;
  if (value.row !== undefined && !(Number.isInteger(value.row) && (value.row as number) >= -1)) return false;
  const { anchor } = value;
  return isObject(anchor) && isNumber(anchor.x) && isNumber(anchor.y);
}

function isValidElement(value: unknown): value is BoardElement {
  if (!isObject(value)) return false;
  if (typeof value.type !== "string" || !Object.hasOwn(ELEMENT_TYPES, value.type)) return false;

  const { style } = value;
  const baseOk =
    typeof value.id === "string" &&
    isNumber(value.x) &&
    isNumber(value.y) &&
    isNumber(value.width) &&
    isNumber(value.height) &&
    isNumber(value.rotation) &&
    isNumber(value.seed) &&
    (value.version === undefined || (Number.isInteger(value.version) && (value.version as number) >= 0)) &&
    (value.index === undefined || typeof value.index === "string") &&
    isValidGroupIds(value.groupIds) &&
    isObject(style) &&
    typeof style.strokeColor === "string" &&
    isNumber(style.strokeWidth) &&
    isOneOf(STROKE_STYLES, style.strokeStyle) &&
    isNumber(style.strokeRoughness) &&
    isNumber(style.strokeOpacity) &&
    typeof style.fillColor === "string" &&
    isOneOf(FILL_STYLES, style.fillStyle) &&
    isNumber(style.fillRoughness) &&
    isNumber(style.fillOpacity) &&
    (style.corners === undefined || isOneOf(CORNER_STYLES, style.corners));
  if (!baseOk) return false;

  switch (value.type as ElementType) {
    case "arrow":
      return (
        isValidPoints(value.points) &&
        (value.points as unknown[]).length >= 2 &&
        (value.routing === "straight" || value.routing === "elbow" || value.routing === "curved") &&
        isArrowhead(value.startArrowhead) &&
        isArrowhead(value.endArrowhead) &&
        isValidSegments(value.fixedSegments) &&
        isValidBinding(value.startBinding) &&
        isValidBinding(value.endBinding) &&
        isValidLabel(value.label) &&
        isValidLabelPosition(value.labelPosition)
      );
    case "freedraw":
      return isValidPoints(value.points);
    case "text":
      return typeof value.text === "string" && isValidTextStyle(value.textStyle);
    case "rectangle":
    case "ellipse":
    case "diamond":
      return isValidLabel(value.label);
    case "compartments":
      return (
        Array.isArray(value.sections) &&
        value.sections.length > 0 &&
        value.sections.every((section) => isObject(section) && typeof section.text === "string") &&
        isValidTextStyle(value.textStyle)
      );
    case "shape":
      return isOneOf(SHAPE_KINDS, value.kind) && isValidLabel(value.label);
    case "table":
      return isValidTable(value);
  }
}

function isValidCellTextStyle(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isObject(value)) return false;
  const optionalBoolean = (key: string) => value[key] === undefined || typeof value[key] === "boolean";
  return (
    optionalBoolean("bold") &&
    optionalBoolean("italic") &&
    optionalBoolean("underline") &&
    (value.color === undefined || value.color === null || typeof value.color === "string") &&
    (value.align === undefined || isOneOf(TEXT_ALIGNS, value.align)) &&
    (value.verticalAlign === undefined || isOneOf(VERTICAL_ALIGNS, value.verticalAlign))
  );
}

function isSpan(value: unknown): boolean {
  return value === undefined || (Number.isInteger(value) && (value as number) >= 1);
}

function hasValidMerges(cells: Record<string, unknown>[][]): boolean {
  const covered = cells.map((row) => row.map(() => false));
  for (let r = 0; r < cells.length; r++) {
    for (let c = 0; c < cells[r].length; c++) {
      if (covered[r][c]) continue;
      const rowSpan = (cells[r][c].rowSpan as number | undefined) ?? 1;
      const colSpan = (cells[r][c].colSpan as number | undefined) ?? 1;
      if (r + rowSpan > cells.length || c + colSpan > cells[r].length) return false;
      for (let i = r; i < r + rowSpan; i++) {
        for (let j = c; j < c + colSpan; j++) {
          if (covered[i][j] || ((i !== r || j !== c) && (cells[i][j].rowSpan !== undefined || cells[i][j].colSpan !== undefined))) {
            return false;
          }
          covered[i][j] = true;
        }
      }
    }
  }
  return true;
}

function isValidTable(value: Record<string, unknown>): boolean {
  const { columns, cells } = value;
  if (!Array.isArray(columns) || columns.length === 0 || !columns.every((width) => isNumber(width) && width > 0)) {
    return false;
  }
  return (
    Array.isArray(cells) &&
    cells.length > 0 &&
    cells.every(
      (row) =>
        Array.isArray(row) &&
        row.length === columns.length &&
        row.every(
          (cell) =>
            isObject(cell) &&
            typeof cell.text === "string" &&
            (cell.fill === undefined || typeof cell.fill === "string") &&
            isValidCellTextStyle(cell.textStyle) &&
            isSpan(cell.rowSpan) &&
            isSpan(cell.colSpan),
        ),
    ) &&
    hasValidMerges(cells as Record<string, unknown>[][]) &&
    (value.columnAligns === undefined ||
      (Array.isArray(value.columnAligns) &&
        value.columnAligns.length === columns.length &&
        value.columnAligns.every((align) => align === null || isOneOf(TEXT_ALIGNS, align)))) &&
    (value.title === undefined || typeof value.title === "string") &&
    typeof value.headerRow === "boolean" &&
    typeof value.headerFill === "string" &&
    isValidTextStyle(value.textStyle)
  );
}

function isValidGroupIds(value: unknown): boolean {
  return value === undefined || (Array.isArray(value) && value.every((id) => typeof id === "string"));
}

function isValidLabelPosition(value: unknown): boolean {
  return value === undefined || (isNumber(value) && value >= 0 && value <= 1);
}

function isOneOf(options: readonly string[], value: unknown): boolean {
  return (options as readonly unknown[]).includes(value);
}

function isArrowhead(value: unknown): boolean {
  return isOneOf(ARROWHEADS, value);
}

function isValidLabel(value: unknown): boolean {
  if (value === undefined) return true;
  return isObject(value) && typeof value.text === "string" && isValidTextStyle(value.textStyle);
}

function isValidTextStyle(value: unknown): boolean {
  return (
    isObject(value) &&
    isOneOf(FONT_FAMILIES, value.fontFamily) &&
    isNumber(value.fontSize) &&
    (value.color === null || typeof value.color === "string") &&
    typeof value.bold === "boolean" &&
    typeof value.italic === "boolean" &&
    (value.underline === undefined || typeof value.underline === "boolean") &&
    isOneOf(TEXT_ALIGNS, value.align) &&
    isOneOf(VERTICAL_ALIGNS, value.verticalAlign)
  );
}
