import { useRef } from "react";
import {
  Whiteboard,
  fromBoardData,
  parseBoardFile,
  renderToSvg,
  toBoardData,
  type BoardElement,
  type WhiteboardApi,
  type WhiteboardScene,
} from "@sketchboard/react";

export function Consumer({ elements, save }: { elements: BoardElement[]; save: (scene: WhiteboardScene) => void }) {
  const api = useRef<WhiteboardApi>(null);
  const opened = parseBoardFile("{}", "arquivo");
  const restored = fromBoardData(toBoardData({ name: "board", elements, viewport: { offsetX: 0, offsetY: 0, zoom: 1 } }));
  void renderToSvg(elements, { background: true, scheme: "dark" });
  return (
    <Whiteboard
      ref={api}
      initialData={{ elements, name: opened.ok ? opened.content.name : restored.ok ? restored.content.name : "" }}
      config={{ readOnly: true, tools: ["hand"], theme: { light: { color: { accent: "#3f6fc4" } } } }}
      locale="en"
      messages={{ toolbar: { library: "Shapes" } }}
      onChange={(scene, info) => info.reason !== "viewport" && save(scene)}
    />
  );
}
