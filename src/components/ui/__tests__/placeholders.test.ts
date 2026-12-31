// @vitest-environment node
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Every text input tells the user what to type. `TextField`, `PasswordField` and
 * `TextareaField` require `placeholderKey` in the type; this test covers the raw
 * `<Input>`, `<Textarea>` and `<input>` elements, which TypeScript cannot.
 */
const ROOT = join(process.cwd(), "src");
// Wrappers that build the field from a key, and native pickers that show their own format.
const EXEMPT_FILES = [
  "components/ui/text-field.tsx",
  "components/ui/textarea-field.tsx",
  "components/ui/date-picker.tsx",
  "components/ui/input.tsx",
  "components/ui/textarea.tsx",
  "components/ui/checkbox.tsx",
  "components/ui/radio.tsx",
  "components/ui/switch.tsx",
  "components/ui/file-upload.tsx",
  "components/auth/otp-input.tsx",
];
const NATIVE_TYPES =
  /type="(date|file|checkbox|radio|hidden|range|time|month|week|datetime-local|color)"/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory())
      return name === "__tests__" ? [] : sourceFiles(path);
    return path.endsWith(".tsx") && !path.endsWith(".test.tsx") ? [path] : [];
  });
}

/** The opening tags of `<Input`, `<Textarea` and `<input` elements (braces balanced). */
function openingTags(source: string) {
  const tags: { tag: string; line: number }[] = [];
  for (const match of source.matchAll(/<(Input|Textarea|input)\b/g)) {
    let depth = 0;
    let i = match.index + match[0].length;
    for (; i < source.length; i++) {
      const c = source[i];
      if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) break;
    }
    tags.push({
      tag: source.slice(match.index, i),
      line: source.slice(0, match.index).split("\n").length,
    });
  }
  return tags;
}

describe("FND-004 placeholders", () => {
  it("TC-FND-004-90 every text input and textarea has a placeholder", () => {
    const missing: string[] = [];
    for (const file of sourceFiles(ROOT)) {
      const rel = file.slice(ROOT.length + 1).replaceAll("\\", "/");
      if (EXEMPT_FILES.includes(rel)) continue;
      for (const { tag, line } of openingTags(readFileSync(file, "utf8"))) {
        if (NATIVE_TYPES.test(tag) || tag.includes("{...props}")) continue;
        if (!/\bplaceholder=/.test(tag)) missing.push(`${rel}:${line}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
