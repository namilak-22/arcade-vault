// Hook PostToolUse (Write|Edit): pasa ESLint y Prettier al archivo modificado.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const CODE = new Set([".tsx", ".jsx", ".ts", ".js", ".mjs"]);
const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

const input = JSON.parse(readFileSync(0, "utf8"));
const file = input.tool_input?.file_path;
if (!file || !existsSync(file)) process.exit(0);

const relative = path.relative(root, file);
if (relative.startsWith("..") || path.isAbsolute(relative)) process.exit(0);

const extension = path.extname(file);
if (extension !== ".md" && !CODE.has(extension)) process.exit(0);

// Sin shell: la ruta del proyecto tiene espacios.
function run(bin, args) {
  const script = path.join(root, "node_modules", bin);
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    encoding: "utf8",
  });
  if (result.status === 0) return "";
  return `${result.stdout ?? ""}${result.stderr ?? ""}${result.error ?? ""}`;
}

const errors = [];
if (CODE.has(extension)) {
  errors.push(
    run("eslint/bin/eslint.js", ["--fix", "--no-warn-ignored", relative]),
  );
}
// Prettier va al final para formatear también lo que haya corregido ESLint.
errors.push(run("prettier/bin/prettier.cjs", ["--write", relative]));

const output = errors.filter(Boolean).join("\n");
if (output) {
  process.stderr.write(output);
  process.exit(2);
}
