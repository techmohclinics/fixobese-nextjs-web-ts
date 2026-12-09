// `npm run labels:check` - catalogue sync/naming + hard-coded string scan.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { UI_LABEL } from "../src/constants/uiLabels.ts";
import { checkCatalogue } from "./lib/labels-check.mjs";
import { findHardcodedStrings } from "./lib/hardcoded-strings.mjs";

const SKIP = [/\.test\.tsx?$/, /[\/]src[\/]test[\/]/];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(name) && !SKIP.some((r) => r.test(p))) out.push(p);
  }
  return out;
}

const tsSource = readFileSync("src/constants/uiLabels.ts", "utf8");
const json = JSON.parse(readFileSync("public/ui-labels-en.json", "utf8"));
const problems = checkCatalogue(UI_LABEL, json, tsSource);

for (const f of walk("src")) {
  for (const h of findHardcodedStrings(readFileSync(f, "utf8"), f)) {
    problems.push(`${f}:${h.line} hard-coded ${h.kind}: "${h.text}"`);
  }
}

if (problems.length) {
  console.error(`labels:check failed (${problems.length}):`);
  problems.forEach((p) => console.error("  " + p));
  process.exit(1);
}
console.log(`labels:check OK (${Object.keys(UI_LABEL).length} labels).`);
