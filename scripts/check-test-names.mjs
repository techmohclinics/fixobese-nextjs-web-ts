// Warns when a test title in a *.test.ts(x) file lacks a TC-<ID>-NN prefix.
// Warning only (exit 0) unless --strict is passed. Files whose name starts with
// "_" or that contain "tooling" in the path are skipped.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const strict = process.argv.includes("--strict");
const roots = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const targets = roots.length ? roots : ["src"];
const TITLE = /\b(?:it|test)(?:\.\w+)?\(\s*(["'`])((?:(?!\1).)*)\1/g;
const OK = /^TC-[A-Z]{2,4}-\d{3}[a-z]?-(?:\d{2}|LBL)\b/;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".next") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.test\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

const problems = [];
for (const root of targets) {
  for (const file of walk(root)) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(TITLE)) {
      if (!OK.test(m[2])) problems.push(`${file}: "${m[2]}"`);
    }
  }
}
if (problems.length) {
  console.warn(`Test titles missing a TC-<ID>-NN prefix (${problems.length}):`);
  problems.forEach((p) => console.warn("  " + p));
  if (strict) process.exit(1);
} else {
  console.log("All test titles carry a TC id.");
}
