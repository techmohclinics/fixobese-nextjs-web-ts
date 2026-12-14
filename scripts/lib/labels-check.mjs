// Catalogue checks for `npm run labels:check` (FND-003).
// Key naming: <AREA>_<NAME> in UPPER_SNAKE_CASE with an allowed AREA prefix.
import ts from "typescript";

export const ALLOWED_AREAS = [
  "COMMON",
  "AUTH",
  "SHELL",
  "PATIENT",
  "CONSULT",
  "MEDICINE",
  "ENDO",
  "DIET",
  "TRAINER",
  "ADMIN",
  "ERR",
  "NOTIF",
  "META",
  "SHOWCASE",
];
const KEY_STYLE = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/;
const PLACEHOLDER = /\{([A-Za-z][A-Za-z0-9]*)\}/g;
const TYPES = new Set(["STRING", "MULTI_LINE"]);

/** Duplicate keys in the TS object literal (a TS object silently keeps the last). */
export function findDuplicateKeys(tsSource) {
  const file = ts.createSourceFile(
    "uiLabels.ts",
    tsSource,
    ts.ScriptTarget.Latest,
    true,
  );
  const seen = new Set();
  const dupes = [];
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && node.name.getText() === "UI_LABEL") {
      let init = node.initializer;
      if (init && ts.isAsExpression(init)) init = init.expression;
      if (init && ts.isObjectLiteralExpression(init)) {
        for (const prop of init.properties) {
          const name = prop.name?.getText();
          if (name && seen.has(name)) dupes.push(name);
          seen.add(name);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return dupes;
}

/** @returns {string[]} human-readable problems; empty when the catalogue is valid. */
export function checkCatalogue(uiLabel, json, tsSource = "") {
  const problems = [];
  const tsKeys = new Set(Object.keys(uiLabel));
  const jsonKeys = new Set(Object.keys(json));

  for (const k of tsKeys)
    if (!jsonKeys.has(k))
      problems.push(`${k}: in uiLabels.ts but missing from ui-labels-en.json`);
  for (const k of jsonKeys)
    if (!tsKeys.has(k))
      problems.push(`${k}: in ui-labels-en.json but missing from uiLabels.ts`);

  for (const k of new Set([...tsKeys, ...jsonKeys])) {
    if (k === "") {
      problems.push("empty key");
      continue;
    }
    const area = k.split("_")[0];
    if (!KEY_STYLE.test(k))
      problems.push(
        `${k}: invalid key style (use UPPER_SNAKE_CASE <AREA>_<NAME>)`,
      );
    else if (!ALLOWED_AREAS.includes(area))
      problems.push(
        `${k}: invalid AREA prefix "${area}" (allowed: ${ALLOWED_AREAS.join("|")})`,
      );
  }

  for (const [k, entry] of Object.entries(json)) {
    if (!entry || !TYPES.has(entry.type))
      problems.push(`${k}: JSON type must be STRING or MULTI_LINE`);
    if (typeof entry?.value !== "string" || entry.value === "")
      problems.push(`${k}: JSON value must be a non-empty string`);
    if (k in uiLabel && typeof entry?.value === "string") {
      const a = [...uiLabel[k].matchAll(PLACEHOLDER)]
        .map((m) => m[1])
        .sort()
        .join(",");
      const b = [...entry.value.matchAll(PLACEHOLDER)]
        .map((m) => m[1])
        .sort()
        .join(",");
      if (a !== b)
        problems.push(
          `${k}: placeholders differ between TS ({${a}}) and JSON ({${b}})`,
        );
    }
  }

  if (tsSource)
    for (const d of findDuplicateKeys(tsSource))
      problems.push(`${d}: duplicate key in uiLabels.ts`);
  return problems;
}
