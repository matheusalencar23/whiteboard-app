export { Whiteboard, type WhiteboardApi, type WhiteboardBackAction, type WhiteboardProps } from "./components/Board/Whiteboard";
export type {
  ChangeInfo,
  ChangeReason,
  InitialStyle,
  SceneHistoryMode,
  UpdateSceneOptions,
  WhiteboardScene,
} from "./store/boardStore";
export {
  TOOL_TYPES,
  type ColorOption,
  type ColorSwatch,
  type ThemeOverride,
  type Tool,
  type WhiteboardConfigInput,
  type WhiteboardFeatures,
} from "./store/whiteboardConfig";
export { DEFAULT_LOCALE, LOCALES, type MessagesOverride, type WhiteboardLocale } from "./i18n/locales";
export type { Messages } from "./i18n/messages";

export {
  DEFAULT_PREFERENCES,
  MAX_BOARD_NAME_LENGTH,
  fromBoardData,
  normalizeBoardName,
  normalizePreferences,
  parseBoardFile,
  parseClipboard,
  serializeBoardFile,
  serializeClipboard,
  toBoardData,
  type BoardContent,
  type BoardData,
  type BoardFileResult,
  type Preferences,
} from "./lib/boardFormat";
export { FORMAT_VERSION } from "./lib/migrations";
export {
  BOARD_FILE_EXTENSION,
  downloadBoardFile,
  isBoardFileCandidate,
  pickBoardFile,
  readBoardFile,
  type BoardFileOpenResult,
} from "./lib/boardFile";

export { canvasToBlob, getExportBounds, renderToCanvas, type ExportOptions } from "./lib/export/exportScene";
export { renderToSvg } from "./lib/export/renderToSvg";

export {
  applyTheme,
  darkTheme,
  getTheme,
  lightTheme,
  themeVariables,
  type ColorScheme,
  type Theme,
  type ThemeMode,
} from "./lib/theme";
export { resolveColorScheme, useResolvedColorScheme } from "./components/useColorScheme";
export { FONT_STYLESHEET_URL, useFontsVersion } from "./components/fonts";

export { INITIAL_VIEWPORT, MAX_ZOOM, MIN_ZOOM, ZOOM_STEPS, type Viewport } from "./lib/viewport";
export {
  DEFAULT_STYLE,
  DEFAULT_TEXT_STYLE,
  type ArrowBinding,
  type ArrowElement,
  type BoardElement,
  type CompartmentsElement,
  type DiamondElement,
  type ElementStyle,
  type ElementType,
  type EllipseElement,
  type FreedrawElement,
  type RectangleElement,
  type ShapeElement,
  type ShapeKind,
  type TableElement,
  type TextElement,
  type TextStyle,
} from "./lib/elements/types";
