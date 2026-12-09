// Dev helper: node scripts/add-labels.mjs labels.json  ({ KEY: "value" })
// Adds missing keys to src/constants/uiLabels.ts and public/ui-labels-en.json.
import { readFileSync, writeFileSync } from "node:fs";

const add = JSON.parse(readFileSync(process.argv[2], "utf8"));
const tsPath = "src/constants/uiLabels.ts";
const jsonPath = "public/ui-labels-en.json";
let ts = readFileSync(tsPath, "utf8");
const json = JSON.parse(readFileSync(jsonPath, "utf8"));
let lines = "";
for (const [key, value] of Object.entries(add)) {
  if (json[key]) {
    if (json[key].value !== value) console.warn(`exists, differs: ${key}`);
    continue;
  }
  json[key] = { type: "STRING", value };
  lines += `  ${key}: ${JSON.stringify(value)},\n`;
}
ts = ts.replace("} as const;", `${lines}} as const;`);
writeFileSync(tsPath, ts);
writeFileSync(jsonPath, JSON.stringify(json, null, 2) + "\n");
console.log("added", lines.split("\n").filter(Boolean).length);
