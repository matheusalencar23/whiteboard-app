import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const EXTERNAL = [/^react($|\/)/, /^react-dom($|\/)/, /^react-icons($|\/)/, /^roughjs($|\/)/, /^zustand($|\/)/, /^nanoid($|\/)/];

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: resolve(import.meta.dirname, "src/index.ts"),
      formats: ["es"],
      fileName: "index",
      cssFileName: "style",
    },
    rolldownOptions: {
      external: EXTERNAL,
      output: { chunkFileNames: "chunks/[name]-[hash].js" },
    },
    minify: false,
    sourcemap: true,
  },
});
