type RenderToSvg = typeof import("./exportSvg").renderToSvg;

export const renderToSvg: RenderToSvg = async (...args) => {
  const { renderToSvg: render } = await import("./exportSvg");
  return render(...args);
};
