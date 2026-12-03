import { execFileSync } from "node:child_process";

const ALLOWED_TOP_LEVEL = new Set(["package.json", "README.md", "LICENSE", "CHANGELOG.md"]);
const FORBIDDEN = /(\.test\.|\/fixtures\/|\.tsbuildinfo$)/;

const output = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json"], { encoding: "utf8" }));
const [report] = Array.isArray(output) ? output : Object.values(output);
const unexpected = report.files
  .map((file) => file.path)
  .filter((path) => !(ALLOWED_TOP_LEVEL.has(path) || path.startsWith("dist/")) || FORBIDDEN.test(path));

if (!report.files.some((file) => file.path === "dist/index.js")) {
  console.error("O pacote não tem o dist/index.js. Rode o build antes.");
  process.exit(1);
}
if (unexpected.length > 0) {
  console.error(`Arquivos que não deviam ir no pacote:\n${unexpected.join("\n")}`);
  process.exit(1);
}
console.log(`Pacote com ${report.files.length} arquivos, ${Math.round(report.size / 1024)} KB.`);
