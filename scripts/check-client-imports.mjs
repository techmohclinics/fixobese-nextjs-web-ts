// `npm run client:check` - a client component must not reach a server-only module, directly or
// through other imports (vitest mocks `server-only`, so only the browser build shows this).
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";

const walk = (d, out = []) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (
      /\.(ts|tsx)$/.test(n) &&
      !/\.test\./.test(n) &&
      !p.includes("__tests__")
    )
      out.push(p);
  }
  return out;
};
const files = walk("src");
const src = new Map(files.map((f) => [resolve(f), readFileSync(f, "utf8")]));
const resolveImport = (from, spec) => {
  const base = spec.startsWith("@/")
    ? resolve("src", spec.slice(2))
    : spec.startsWith(".")
      ? resolve(dirname(from), spec)
      : null;
  if (!base) return null;
  for (const c of [
    base,
    base + ".ts",
    base + ".tsx",
    join(base, "index.ts"),
    join(base, "index.tsx"),
  ])
    if (src.has(c)) return c;
  return null;
};
const importsOf = (f) =>
  [
    ...src
      .get(f)
      .matchAll(
        /^\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+["']([^"']+)["']/gm,
      ),
  ]
    .map((m) => resolveImport(f, m[1]))
    .filter(Boolean);
const isServer = (f) => /^\s*import\s+["']server-only["']/m.test(src.get(f));
const isClient = (f) => /^\s*["']use client["']/m.test(src.get(f));

const problems = [];
for (const f of src.keys().filter?.(isClient) ??
  [...src.keys()].filter(isClient)) {
  const seen = new Set([f]);
  const walkDeps = (cur, trail) => {
    for (const dep of importsOf(cur)) {
      if (seen.has(dep)) continue;
      seen.add(dep);
      if (isServer(dep))
        problems.push(
          [...trail, dep]
            .map((x) =>
              x
                .replace(resolve("src") + "\\", "")
                .replace(resolve("src") + "/", ""),
            )
            .join(" -> "),
        );
      else walkDeps(dep, [...trail, dep]);
    }
  };
  walkDeps(f, [f]);
}
if (problems.length) {
  console.error(`client:check failed (${problems.length}):`);
  problems.forEach((p) => console.error("  " + p));
  process.exit(1);
}
console.log(
  "client:check OK (no client component reaches a server-only module).",
);
