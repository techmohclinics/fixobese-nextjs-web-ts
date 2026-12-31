import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  deriveOnboardingStatus,
  onboardingBadgeText,
} from "@/lib/patient/onboarding";
import { UI_LABEL as UI_LABELS } from "@/constants/uiLabels";

/**
 * ADM-017: the onboarding journey of an admin-added or app-signed-up patient, walked as a
 * sequence of saves over the real status rules and labels (the screens each have their own
 * tests; a browser run against a mock ERP needs a second server and is not part of this suite).
 */
const t = ((key: string, params?: Record<string, string | number>) =>
  String(UI_LABELS[key as keyof typeof UI_LABELS]).replace(
    /\{(\w+)\}/g,
    (_, name) => String(params?.[name] ?? ""),
  )) as Parameters<typeof onboardingBadgeText>[1];
const badge = (steps: number[]) =>
  onboardingBadgeText(deriveOnboardingStatus(steps), t);

describe("ADM-017 onboarding journey", () => {
  it("TC-ADM-017-01 a new walk-in starts at Awaiting patient (0/5) and the app-account card says Invited", () => {
    expect(badge([])).toBe("Awaiting patient (0/5)");
    expect(badge([1, 2])).toBe("Awaiting patient (2/5)");
    expect(UI_LABELS.ADMIN_APP_ACCOUNT_INVITED_BADGE).toBe("Invited");
    expect(UI_LABELS.ADMIN_APP_ACCOUNT_SIGNED_UP_BADGE).toBe("Signed up");
  });

  it("TC-ADM-017-02 once sections 1-5 are saved the status is Pending clinic · 6–7 and the score is Provisional", () => {
    expect(badge([1, 2, 3, 4, 5])).toBe("Pending clinic · 6–7");
    expect(badge([1, 2, 3, 4, 5, 6])).toBe("Pending clinic · 6–7");
    expect(UI_LABELS.ADMIN_OASIS_SCORE_PROVISIONAL_BADGE).toContain(
      "Provisional",
    );
  });

  it("TC-ADM-017-03 with 6 and 7 saved the status is Onboarding complete and the toast names the score and band", () => {
    expect(badge([1, 2, 3, 4, 5, 6, 7])).toBe("Onboarding complete");
    expect(
      t(
        "ADMIN_OASIS_SAVED_SCORE_TOAST" as never,
        { percent: 72, band: "Moderate" } as never,
      ),
    ).toBe("Saved · OASIS 72% (Moderate)");
  });

  it("TC-ADM-017-04 nothing in the portal sends or edits the onboarding status: it is only derived and shown", () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory()
          ? walk(path)
          : /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name)
            ? [path]
            : [];
      });
    const files = [
      ...walk(join(process.cwd(), "src/components")),
      ...walk(join(process.cwd(), "src/app")),
    ];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toMatch(/onboarding_status\s*:/);
      expect(source, file).not.toMatch(
        /<(Select|select|input|Input|Radio|Checkbox|Switch)[^>]*(name|id)=["'][^"']*onboarding/i,
      );
    }
  });
});
