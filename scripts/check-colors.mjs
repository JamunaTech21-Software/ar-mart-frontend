// Fails if a colour literal appears in src/ outside the token file
// (CLAUDE.md rule 5: "No colour literals in components").
// Usage: npm run check:colors
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");
const ALLOWED = new Set([join("src", "styles", "tokens.css")]);
const EXTENSIONS = /\.(tsx?|jsx?|css|mjs)$/;

// #rgb, #rrggbb, #rrggbbaa, rgb()/rgba()/hsl()/hsla()/oklch()/oklab()/lab()/lch()/color(),
// and Tailwind arbitrary colours such as bg-[#123456].
const PATTERNS = [
  /#[0-9a-fA-F]{3,8}\b/g,
  /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\(/g,
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const problems = [];
for (const file of walk(SRC)) {
  const rel = relative(ROOT, file);
  if (!EXTENSIONS.test(file) || ALLOWED.has(rel)) continue;
  readFileSync(file, "utf8")
    .split(/\r?\n/)
    .forEach((line, i) => {
      for (const pattern of PATTERNS) {
        for (const match of line.matchAll(pattern)) {
          problems.push(`${rel.split(sep).join("/")}:${i + 1}  ${match[0]}`);
        }
      }
    });
}

if (problems.length > 0) {
  console.error("Colour literals found outside src/styles/tokens.css:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("check:colors — no colour literals outside src/styles/tokens.css");
