# @sketchboard/react

[![npm](https://img.shields.io/npm/v/@sketchboard/react)](https://www.npmjs.com/package/@sketchboard/react)
[![license](https://img.shields.io/npm/l/@sketchboard/react)](https://github.com/matheusalencar23/whiteboard-app/blob/master/packages/react/LICENSE)

A hand-drawn whiteboard and diagramming component for React. It mixes free drawing with the sketchy look of [rough.js](https://roughjs.com) and structured diagrams: shapes connected by arrows that follow them, tables, swimlanes, and a library of flowchart, UML, ER, BPMN, architecture and wireframe shapes. Boards export to PNG and SVG and save to a versioned JSON format.

The interface ships in English (the default) and Brazilian Portuguese, and every text can be overridden.

What comes built in:

- Tools for rectangles, diamonds, ellipses, arrows, free drawing and text, with a style bar for stroke, fill, sketchiness, corners, arrowheads and text.
- Arrows that stay attached to shapes, in straight, curved or orthogonal routing, with labels.
- Tables with merged cells, UML classes, BPMN pools that grow lane by lane, groups, bring to front and send to back, and copy and paste between boards.
- Undo and redo, zoom and pan, a dot or line grid, light and dark themes, and an in-board help (press `?`) that lists every keyboard shortcut.

## Install

```sh
npm install @sketchboard/react
```

React 19 is a peer dependency. The package is ESM only.

## Quick start

Import the component and the stylesheet once. The board fills its parent, so give the parent a size.

```tsx
import { Whiteboard } from "@sketchboard/react";
import "@sketchboard/react/style.css";

export function App() {
  return (
    <div style={{ height: "100vh" }}>
      <Whiteboard onChange={(scene) => console.log(scene.elements.length)} />
    </div>
  );
}
```

## Saving and loading

The board does not persist anything by itself. It receives its content through `initialData` and reports every change through `onChange`, and saving is up to you.

```tsx
import { Whiteboard, toBoardData, fromBoardData, type WhiteboardScene } from "@sketchboard/react";

function Editor({ saved, save }: { saved: unknown; save: (data: unknown) => void }) {
  const result = fromBoardData(saved);
  const initialData = result.ok ? result.content : undefined;

  return (
    <Whiteboard
      initialData={initialData}
      onChange={(scene: WhiteboardScene, info) => {
        if (info.reason !== "viewport") save(toBoardData(scene));
      }}
    />
  );
}
```

- `onChange(scene, info)` fires once per history step (a finished drag, a typed text, an undo), and when the name or the viewport changes. It never fires on every pointer move. `info.reason` is `"commit"`, `"undo"`, `"redo"`, `"name"`, `"viewport"` or `"external"`, and `info.changedIds` lists the changed elements.
- `toBoardData(scene)` adds the format `version` to the scene, so you can store it anywhere (an API, a database). `fromBoardData(data)` validates it and migrates older versions, and returns `{ ok: true, content }` or `{ ok: false, reason: "invalid" | "newer" }`. `"newer"` means the data was saved by a newer version of this package.
- `serializeBoardFile` and `parseBoardFile` do the same for `.whiteboard.json` text files, and `downloadBoardFile`, `pickBoardFile` and `readBoardFile` handle the browser side.

To work with files from your own interface (the board menu already has open and save):

```tsx
import { downloadBoardFile, pickBoardFile, readBoardFile, type WhiteboardApi } from "@sketchboard/react";

async function openFile(board: WhiteboardApi) {
  const file = await pickBoardFile();
  if (!file) return;
  const result = await readBoardFile(file);
  if (result.ok) board.updateScene(result.board);
  else alert(result.reason === "newer" ? "Saved by a newer version" : "Not a whiteboard file");
}

function saveFile(board: WhiteboardApi) {
  downloadBoardFile(board.getScene());
}
```

`initialData`, `initialPreferences` and `initialStyle` are read only when the board mounts. To load another board, change the component `key` or call `updateScene` on the ref.

## Controlling the board from outside

Pass a ref to get the board API:

```tsx
import { useRef } from "react";
import { Whiteboard, type WhiteboardApi, type WhiteboardScene } from "@sketchboard/react";

function Board({ incoming }: { incoming: WhiteboardScene | null }) {
  const board = useRef<WhiteboardApi>(null);

  async function download() {
    const png = await board.current?.exportPng({ scale: 2 });
    if (png) window.open(URL.createObjectURL(png));
  }

  return (
    <>
      <button onClick={() => incoming && board.current?.updateScene(incoming)}>Load</button>
      <button onClick={download}>PNG</button>
      <Whiteboard ref={board} />
    </>
  );
}
```

| Method | What it does |
|---|---|
| `getScene()` | Returns `{ name, elements, viewport }`. |
| `updateScene(patch, { history })` | Replaces part of the scene. With `history: "clear"` (the default) the undo history is reset; with `"record"` the change becomes an undo step, so undoing also reverts it. A change that arrives during a drag or while text is being edited waits until it ends. |
| `undo()`, `redo()`, `resetHistory()` | History control. |
| `exportPng(options)` | A PNG `Blob` of the whole board (`{ scale, background, scheme, backgroundColor }`), or `null` when it is empty. |

## Read-only viewer

```tsx
<Whiteboard initialData={scene} config={{ readOnly: true }} />
```

Read-only mode keeps panning, zooming, the grid, the theme switch, help, saving to a file and image export, and turns off everything that edits.

## Configuration

`config` turns parts of the interface on and off and sets interface values. Everything is optional, and it can change at any time.

```tsx
<Whiteboard
  config={{
    tools: ["selection", "rectangle", "arrow", "text"],
    library: false,
    openFile: false,
    strokeColors: ["#1f2328", { color: "#c9463d", label: "Alert" }],
    zoomSteps: [0.5, 1, 2],
    theme: { light: { color: { accent: "#7c3aed" } } },
  }}
/>
```

- Parts: `tools`, `library`, `styleBar`, `openFile`, `saveFile`, `exportImage`, `rename`, `grid`, `zoomControls`, `themeToggle`, `help`, `fileDrop` and `readOnly`. Turning a part off also removes its keyboard shortcuts and its section in the help.
- `strokeColors` and `fillColors` replace the color swatches, `zoomSteps` sets the levels used by the zoom buttons, and `theme` overrides theme tokens for the light and dark themes.

Other props:

| Prop | |
|---|---|
| `locale` | `"en"` (default) or `"pt-BR"`. |
| `messages` | A partial dictionary merged over the locale, for example `{ toolbar: { library: "Stencils" } }`. |
| `initialPreferences` | `{ showGrid, gridStyle, libraryOpen, themeMode, collapsedLibraryGroups }`. `themeMode` is `"light"`, `"dark"` or `"system"`. |
| `onPreferencesChange` | Called when the user changes one of those preferences. |
| `initialStyle` | `{ element, text }`, the style of the first shapes and texts. |
| `back` | `{ label, onClick }` shows a back button in the top left corner. |
| `autoFocus` | Focuses the board on mount. Keyboard shortcuts work only while the focus is inside the board. |
| `loadFonts` | See below. |

## Fonts

By default the board adds a Google Fonts stylesheet to the page head with the three families it uses: [Caveat](https://fonts.google.com/specimen/Caveat) (400 to 700), [IBM Plex Sans](https://fonts.google.com/specimen/IBM+Plex+Sans) (400, 500, 600 and 700, plus italic 400 and 700) and [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono) (400, 500 and 700, plus italic 400 and 700), all under the SIL Open Font License. Pass `loadFonts={false}` to host them yourself, for example because of a content security policy. SVG export still fetches font subsets from Google Fonts to embed them in the file, and falls back to linking the stylesheet when it can't.

## Server rendering

The package can be imported and rendered on the server. In the Next.js App Router, use it from a client component. With the `"system"` theme mode the server renders the light theme, and the board switches after hydration.

```tsx
"use client";

import { Whiteboard } from "@sketchboard/react";
import "@sketchboard/react/style.css";

export default function BoardPage() {
  return (
    <main style={{ height: "100dvh" }}>
      <Whiteboard autoFocus />
    </main>
  );
}
```

## Image export without the component

`renderToCanvas(elements, options)` and `renderToSvg(elements, options)` draw a list of elements outside the board, for thumbnails and previews (they need a browser). `getExportBounds(elements)` returns the area they cover.

## Links

- [Changelog](https://github.com/matheusalencar23/whiteboard-app/blob/master/packages/react/CHANGELOG.md)
- [Source code](https://github.com/matheusalencar23/whiteboard-app/tree/master/packages/react)
- [Issues](https://github.com/matheusalencar23/whiteboard-app/issues)

## License

MIT
