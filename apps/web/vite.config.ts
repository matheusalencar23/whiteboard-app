import { defineConfig, defaultClientConditions, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const SOURCE_CONDITION = "@sketchboard/source";
const PACKAGE_STYLE = "@sketchboard/react/style.css";
const EMPTY_STYLE = "\0sketchboard-style";

const useDist = process.env.SKETCHBOARD_DIST === "1";

function packageSourceStyle(): Plugin {
  return {
    name: "sketchboard-source-style",
    enforce: "pre",
    resolveId: (id) => (id === PACKAGE_STYLE ? EMPTY_STYLE : null),
    load: (id) => (id === EMPTY_STYLE ? "" : null),
  };
}

export default defineConfig({
  plugins: [react(), ...(useDist ? [] : [packageSourceStyle()])],
  resolve: useDist ? {} : { conditions: [SOURCE_CONDITION, ...defaultClientConditions] },
});
