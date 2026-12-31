import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { UI_LABEL } from "@/constants/uiLabels";
import { findHardcodedStrings } from "../lib/hardcoded-strings.mjs";

const walk = (dir: string, out: string[] = []): string[] => {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx$/.test(p) && !/\.test\.tsx$|__tests__/.test(p)) out.push(p);
  }
  return out;
};

describe("HRD-011 label audit rules", () => {
  it("TC-HRD-011-04 the messages the FRD words exactly are character-exact in the catalogue", () => {
    expect(UI_LABEL.AUTH_ACCOUNT_LOCKED).toBe(
      "Too many attempts \u2014 this account is locked for 15 minutes. Reset your password to unlock it now.",
    );
    expect(UI_LABEL.AUTH_VERIFY_NOTE).toBe(
      "One-time code \u00b7 expires in 10 min",
    );
    expect(UI_LABEL.NOTIF_PANEL_EMPTY).toBe("No notifications yet.");
    expect(UI_LABEL.COMMON_PAGER_FOOTER).toBe("{count} of {total}");
    expect(UI_LABEL.AUTH_RESET_SUCCESS).toBe(
      "Password updated \u2014 sign in with your new password.",
    );
  });

  it("TC-HRD-011-05 no value uses a banned role name or says SMS", () => {
    const banned = /\bNutritionist\b|\bGym coach\b|\bGym trainer\b|\bSMS\b/i;
    const hits = Object.entries(UI_LABEL).filter(
      ([k, v]) => banned.test(String(v)) && k !== "COMMON_ROLE_ENDOCRINOLOGIST",
    );
    expect(hits).toEqual([]);
  });

  it("TC-HRD-011-06 no component prints an error's own message", () => {
    const shown = /\{[^}]*(?:error|err|failure|e)\.message\b[^}]*\}/;
    const hits = walk("src").flatMap((f) =>
      readFileSync(f, "utf8")
        .split("\n")
        .flatMap((l, i) => (shown.test(l) ? [`${f}:${i + 1}`] : [])),
    );
    expect(hits).toEqual([]);
  });

  it("TC-HRD-011-LBL the scan fails with file and line when a literal 'Save' is introduced", () => {
    const found = findHardcodedStrings(
      "const A = () => (\n  <button>Save</button>\n);",
      "src/components/sample.tsx",
    );
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ line: 2, text: "Save" });
  });
});
