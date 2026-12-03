import rough from "roughjs";
import { renderElement } from "../elements/registry";
import type { BoardElement } from "../elements/types";
import { exportBackground, getExportBounds, type ExportOptions } from "./exportScene";
import { SvgContext, escapeXml } from "./svgContext";
import { buildFontStyles, collectFontUsage } from "./fonts";

export async function renderToSvg(
  elements: BoardElement[],
  options: Pick<ExportOptions, "background" | "scheme" | "backgroundColor">,
): Promise<string | null> {
  const bounds = getExportBounds(elements);
  if (!bounds) return null;
  const svg = new SvgContext();
  svg.translate(-bounds.x, -bounds.y);
  const ctx = svg as unknown as CanvasRenderingContext2D;
  const rc = rough.canvas({ getContext: () => ctx } as unknown as HTMLCanvasElement);
  for (const element of elements) renderElement(element, rc, ctx, null, options.scheme);

  const fontStyles = await buildFontStyles(collectFontUsage(elements));
  return svg.toSvg(bounds.width, bounds.height, {
    defs: fontStyles ? `<style>${escapeXml(fontStyles)}</style>` : "",
    background: options.background ? exportBackground(options) : undefined,
  });
}
