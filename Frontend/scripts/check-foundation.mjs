#!/usr/bin/env node
/**
 * Guards the centralised foundation (PRD: "Centralised architecture").
 * Run: npm run check   — exits 1 if a rule is broken.
 *
 * Rules (fail):
 *  1. axios is imported only by src/api/client.ts (+ the utils/axios shim)
 *  2. no fetch() outside src/api
 *  3. no hard-coded http://localhost URLs in src
 *  4. every theme in design/themes.ts has a CSS block and is in UserService's allow-list (and vice versa)
 *  5. the UI kit (src/components/ui) uses design tokens only: no hex colours or Tailwind palette colours
 *
 * Migration report (informational, shrinks as screens move to the kit in Phase 2+):
 *  - raw toLocaleString("en-IN") money formatting → lib/format.ts
 *  - raw Tailwind palette colours in screens → tokens
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const src = join(root, "src");
const rel = (p) => relative(root, p).split(sep).join("/");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|js|jsx)$/.test(name)) out.push(p);
  }
  return out;
}

const files = walk(src).map((p) => ({ path: rel(p), text: readFileSync(p, "utf8") }));
const errors = [];
const fail = (rule, file, msg) => errors.push(`  [${rule}] ${file}: ${msg}`);
const lineOf = (text, idx) => text.slice(0, idx).split("\n").length;

const AXIOS_OK = new Set(["src/api/client.ts", "src/utils/axios.ts"]);
for (const f of files) {
  // 1. axios only in the client
  if (/from\s+["']axios["']/.test(f.text) && !AXIOS_OK.has(f.path)) fail(1, f.path, "imports axios — use src/api/client instead");
  // 2. fetch only in src/api
  if (!f.path.startsWith("src/api/")) {
    for (const m of f.text.matchAll(/(^|[^\w.])fetch\(/g)) fail(2, `${f.path}:${lineOf(f.text, m.index)}`, "fetch() — call the API through src/api");
  }
  // 3. no localhost URLs
  for (const m of f.text.matchAll(/https?:\/\/(localhost|127\.0\.0\.1)[:/]/g)) fail(3, `${f.path}:${lineOf(f.text, m.index)}`, "hard-coded localhost URL — use relative /api or config.ts");
}

// 4. themes in sync
const themesTs = readFileSync(join(src, "design/themes.ts"), "utf8");
const themeValues = [...themesTs.matchAll(/value:\s*"([\w-]+)"/g)].map((m) => m[1]);
const themesCss = readFileSync(join(src, "design/themes.css"), "utf8");
for (const t of themeValues) {
  if (t !== "default" && !themesCss.includes(`[data-experience="${t}"] {`)) fail(4, "src/design/themes.css", `no [data-experience="${t}"] block for theme "${t}"`);
}
try {
  const userService = readFileSync(join(root, "../Backend/UserService/Program.cs"), "utf8");
  const m = userService.match(/var allowed = new\[\]\s*\{([^}]*)\}/);
  const allowed = m ? [...m[1].matchAll(/"([\w-]+)"/g)].map((x) => x[1]) : [];
  for (const t of themeValues) if (!allowed.includes(t)) fail(4, "Backend/UserService/Program.cs", `theme "${t}" missing from the experience allow-list`);
  for (const a of allowed) if (!themeValues.includes(a)) fail(4, "src/design/themes.ts", `server allows "${a}" but it is not in EXPERIENCE_MODES`);
} catch {
  console.warn("  (skipped server allow-list check: Backend/UserService/Program.cs not found)");
}

// 5. UI kit uses tokens only
const PALETTE = /\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|shadow)-(?:gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(?:-\d{2,3})?\b/g;
for (const f of files.filter((f) => f.path.startsWith("src/components/ui/"))) {
  for (const m of f.text.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) fail(5, `${f.path}:${lineOf(f.text, m.index)}`, `raw colour ${m[0]} — use a token`);
  for (const m of f.text.matchAll(PALETTE)) fail(5, `${f.path}:${lineOf(f.text, m.index)}`, `palette class ${m[0]} — use a token class (bg-surface, text-ink, …)`);
}

// Migration report
const screens = files.filter((f) => !f.path.startsWith("src/components/ui/") && !f.path.startsWith("src/pages/dev/"));
const count = (re) => screens.reduce((n, f) => n + (f.text.match(re)?.length ?? 0), 0);
console.log("Migration report (to shrink in Phase 2+):");
console.log(`  toLocaleString("en-IN") formatting calls : ${count(/toLocaleString\(\s*["']en-IN["']/g)}  → lib/format.ts`);
console.log(`  Tailwind palette colour classes          : ${count(PALETTE)}  → token classes`);
console.log(`  raw <button> elements                    : ${count(/<button\b/g)}  → Button / IconButton`);

if (errors.length) {
  console.error(`\nFoundation check FAILED (${errors.length}):\n${errors.join("\n")}`);
  process.exit(1);
}
console.log("\nFoundation check passed.");
