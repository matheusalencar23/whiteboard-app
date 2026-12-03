import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

const distDir = resolve(import.meta.dirname, "../dist");
const require = createRequire(join(distDir, "index.js"));
const SPECIFIER = /((?:from|import)\s*\(?\s*)"([^"]+)"/g;

function declarationFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return declarationFiles(path);
    return entry.name.endsWith(".d.ts") ? [path] : [];
  });
}

function withExtension(base, specifier) {
  if (existsSync(`${base}.d.ts`)) return `${specifier}.js`;
  if (existsSync(join(base, "index.d.ts"))) return `${specifier}/index.js`;
  return null;
}

function packageRoot(name) {
  try {
    return dirname(require.resolve(`${name}/package.json`));
  } catch {
    return null;
  }
}

function resolveSpecifier(file, specifier) {
  if (specifier.startsWith(".")) return withExtension(resolve(dirname(file), specifier), specifier);
  const parts = specifier.split("/");
  const nameLength = specifier.startsWith("@") ? 2 : 1;
  if (parts.length <= nameLength || /\.[cm]?js$/.test(specifier)) return specifier;
  const name = parts.slice(0, nameLength).join("/");
  const root = packageRoot(name);
  if (!root || JSON.parse(readFileSync(join(root, "package.json"), "utf8")).exports) return specifier;
  return withExtension(join(root, ...parts.slice(nameLength)), specifier);
}

const unresolved = [];
for (const file of declarationFiles(distDir)) {
  const source = readFileSync(file, "utf8");
  const updated = source.replace(SPECIFIER, (match, prefix, specifier) => {
    if (specifier.endsWith(".js")) return match;
    const next = resolveSpecifier(file, specifier);
    if (next === null) {
      unresolved.push(`${file}: ${specifier}`);
      return match;
    }
    return `${prefix}"${next}"`;
  });
  if (updated !== source) writeFileSync(file, updated);
}

if (unresolved.length > 0) {
  console.error(`Imports sem arquivo de tipos:\n${unresolved.join("\n")}`);
  process.exit(1);
}
