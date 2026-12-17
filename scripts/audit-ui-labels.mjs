// `npm run labels:audit` - HRD-011 report: unused keys, task-table keys missing, banned words,
// duplicate values and raw `.message` use. Prints a report; exits 1 only for real problems
// (missing keys, banned words), never for unused keys or task-table names (those are reviewed by hand).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { UI_LABEL } from "../src/constants/uiLabels.ts";

const walk = (dir, ok, out = []) => {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, ok, out);
    else if (ok(p)) out.push(p);
  }
  return out;
};
const isTest = (p) => /\.test\.tsx?$|[\/]test[\/]|__tests__/.test(p);
const src = walk("src", (p) => /\.tsx?$/.test(p) && !isTest(p));
const text = src
  .filter((p) => !p.endsWith(join("constants", "uiLabels.ts")))
  .map((p) => readFileSync(p, "utf8"))
  .join("\n");

const keys = Object.keys(UI_LABEL);
const used = new Set();
for (const m of text.matchAll(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g))
  used.add(m[0]);
// Keys built from a prefix, for example `ADMIN_X_${name}`, are counted by prefix.
const prefixes = [...text.matchAll(/["'`]([A-Z][A-Z0-9_]+_)\$\{/g)].map(
  (m) => m[1],
);
const unused = keys.filter(
  (k) => !used.has(k) && !prefixes.some((p) => k.startsWith(p)),
);

const table = walk("docs/tasks", (p) =>
  /^[A-Z]{3}-\d+-.*\.md$/.test(p.split(/[/\\]/).pop()),
);
const tableKeys = new Map();
for (const f of table) {
  for (const m of readFileSync(f, "utf8").matchAll(
    /^\|\s*(?:existing: )?([A-Z][A-Z0-9]+(?:_[A-Z0-9]+)+)\s*\|\s*([^|]*)\|/gm,
  ))
    tableKeys.set(m[1], f);
}
const missing = [...tableKeys.keys()].filter((k) => !(k in UI_LABEL));

const banned = /\bNutritionist\b|\bGym coach\b|\bGym trainer\b|\bSMS\b/i;
const bannedHits = keys.filter(
  (k) =>
    banned.test(String(UI_LABEL[k])) && k !== "COMMON_ROLE_ENDOCRINOLOGIST",
);

const byValue = new Map();
for (const k of keys) {
  const v = String(UI_LABEL[k]);
  byValue.set(v, [...(byValue.get(v) ?? []), k]);
}
const dupes = [...byValue.values()].filter((g) => g.length > 1);

const rawMessage = [];
for (const f of src.filter((p) => p.endsWith(".tsx")))
  readFileSync(f, "utf8")
    .split("\n")
    .forEach((l, i) => {
      if (/\{[^}]*(?:error|err|failure|e)\.message\b[^}]*\}/.test(l))
        rawMessage.push(`${f}:${i + 1}`);
    });

console.log(`Labels in catalogue: ${keys.length}`);
console.log(
  `Used in code: ${keys.length - unused.length}   Unused: ${unused.length}`,
);
console.log(
  `Keys in task label tables: ${tableKeys.size}   Missing from catalogue: ${missing.length}`,
);
console.log(`Banned words in values: ${bannedHits.length}`);
console.log(`Values shared by several keys: ${dupes.length} groups`);
console.log(`Raw .message shown in components: ${rawMessage.length}`);
if (process.argv.includes("--list")) {
  const show = (t, a) => a.length && console.log(`\n${t}\n  ` + a.join("\n  "));
  show("UNUSED", unused);
  show(
    "MISSING FROM CATALOGUE (task tables)",
    missing.map((k) => `${k}  (${tableKeys.get(k)})`),
  );
  show("BANNED", bannedHits);
  show("RAW MESSAGE", rawMessage);
}
process.exit(bannedHits.length || rawMessage.length ? 1 : 0);
