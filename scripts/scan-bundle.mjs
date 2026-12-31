// Fails if a server secret (or its variable name) appears in client bundles.
// Usage: npm run build && npm run scan:bundle
// Secret values come from the environment (CI sets sentinels such as SENTINEL-SECRET-123).
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const SECRET_VARS = ["ERPNEXT_API_KEY", "ERPNEXT_API_SECRET", "SESSION_SECRET"];
const dir = process.argv[2] ?? ".next/static";

function walk(d, out = []) {
  for (const name of readdirSync(d)) {
    const p = join(d, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(js|css|map|json|html|txt)$/.test(name)) out.push(p);
  }
  return out;
}

if (!existsSync(dir)) {
  console.error(`scan:bundle: ${dir} not found. Run \`npm run build\` first.`);
  process.exit(2);
}

const needles = [...SECRET_VARS];
for (const name of SECRET_VARS) {
  const v = process.env[name];
  if (v && v.length >= 8) needles.push(v);
}
needles.push(...(process.env.SCAN_SENTINELS?.split(",").filter(Boolean) ?? []));

const hits = [];
for (const file of walk(dir)) {
  const text = readFileSync(file, "utf8");
  for (const n of needles) {
    if (text.includes(n)) {
      // never print the secret itself, only which variable (or "sentinel") matched
      const label = SECRET_VARS.includes(n) ? `name ${n}` : "a secret value";
      hits.push(`${file}: contains ${label}`);
    }
  }
}

if (hits.length) {
  console.error(`scan:bundle FAILED (${hits.length}):`);
  hits.forEach((h) => console.error("  " + h));
  process.exit(1);
}
console.log(`scan:bundle OK (${needles.length} needles, ${dir}).`);
