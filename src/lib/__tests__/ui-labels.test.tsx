import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { UI_LABEL } from "@/constants/uiLabels";
import AppProvider from "@/providers/app-provider";
import SignInForm from "@/components/auth/sign-in-form";
import { PORTAL_ROLE_LABEL_KEY } from "@/lib/portal-role";
import { getStaticUiLabel } from "@/lib/ui-label-static";
import { resolveUiLabel } from "@/lib/ui-label-resolve";
import { server } from "@/test/msw/server";
import type { UiLabels } from "@/types";
import labelsJson from "../../../public/ui-labels-en.json";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const labels = labelsJson as unknown as UiLabels;
const roleName = {
  dietitian: "Dietitian",
  endocrinologist: "Endocrinologist",
  personal_trainer: "Personal trainer",
} as const;

describe("TC-FND-003-06 typed placeholders", () => {
  it("TC-FND-003-06 requires values at compile time when a label has placeholders", () => {
    // @ts-expect-error `count` is required for AUTH_INVALID_CREDENTIALS
    getStaticUiLabel("AUTH_INVALID_CREDENTIALS");
    expect(
      getStaticUiLabel("AUTH_INVALID_CREDENTIALS", { count: 3 }),
    ).toContain("3 attempts left");
  });
});

describe("TC-FND-003-07 role-neutral sign-in labels (single build for all portals)", () => {
  it("TC-FND-003-07 the sign-in page names no role and the wrong-role message is neutral", async () => {
    server.use(
      http.post("http://localhost:3000/api/auth/sign-in", () =>
        HttpResponse.json(
          { success: false, error: { code: "role_forbidden", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    render(
      <AppProvider uiLabels={labels}>
        <SignInForm />
      </AppProvider>,
    );
    const user = userEvent.setup();
    await user.type(
      screen.getByLabelText(new RegExp(`^${UI_LABEL.AUTH_WORK_EMAIL_LABEL}`)),
      "staff@fixobese.test",
    );
    await user.type(
      screen.getByLabelText(new RegExp(`^${UI_LABEL.AUTH_PASSWORD_LABEL}`)),
      "abcdef12",
    );
    await user.click(
      screen.getByRole("button", { name: UI_LABEL.AUTH_SIGN_IN_BUTTON }),
    );
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        UI_LABEL.AUTH_ROLE_FORBIDDEN,
      ),
    );
    for (const key of [
      "AUTH_SIGN_IN_SUBTITLE",
      "AUTH_ROLE_FORBIDDEN",
      "META_LOGIN_DESCRIPTION",
    ] as const) {
      for (const role of Object.values(roleName)) {
        expect(UI_LABEL[key]).not.toContain(role);
      }
    }
  });
});

describe("TC-FND-003-08 role synonyms", () => {
  it("TC-FND-003-08 no label value uses Nutritionist / Gym coach / Gym trainer", () => {
    const values = Object.values(UI_LABEL).join("\n");
    for (const banned of ["Nutritionist", "Gym coach", "Gym trainer"]) {
      expect(values).not.toContain(banned);
    }
  });

  it("TC-FND-003-08 Endocrinologist appears only in its role key or specific screens", () => {
    const hits = Object.entries(UI_LABEL)
      .filter(([, v]) => v.includes("Endocrinologist"))
      .map(([k]) => k);
    expect(hits).toEqual(["COMMON_ROLE_ENDOCRINOLOGIST"]);
  });
});

describe("TC-FND-003-09 rename migration", () => {
  it("TC-FND-003-09 no old key from the rename table remains in the catalogue", () => {
    const old = [
      "BUTTON_CONTINUE",
      "BUTTON_SUBMIT",
      "BUTTON_SAVE",
      "BUTTON_CANCEL",
      "BUTTON_TRY_AGAIN",
      "FIELD_EMAIL_LABEL",
      "FIELD_PASSWORD_LABEL",
      "VALIDATION_REQUIRED",
      "VALIDATION_EMAIL_INVALID",
      "VALIDATION_PASSWORD_MIN_LENGTH",
      "VALIDATION_FORM_INVALID",
      "PAGE_NOT_FOUND_TITLE",
      "ERROR_PAGE_TITLE",
      "ERROR_GLOBAL_TITLE",
      "ACCESSIBILITY_HOME",
      "HOME_TITLE",
      "APP_NAME",
    ];
    for (const key of old) expect(UI_LABEL).not.toHaveProperty(key);
  });
});

describe("TC-FND-003-10 runtime fallback", () => {
  it("TC-FND-003-10 falls back to the constant when no catalogue is fetched", () => {
    expect(resolveUiLabel(undefined, "ERR_NETWORK")).toBe(UI_LABEL.ERR_NETWORK);
  });

  it("TC-FND-003-10 throws in test mode when the fetched catalogue lacks a key", () => {
    const partial = { COMMON_APP_NAME: { value: "Fixobese" } };
    expect(() => resolveUiLabel(partial, "ERR_NETWORK")).toThrow(/ERR_NETWORK/);
  });
});

describe("TC-FND-003-LBL catalogue contents", () => {
  it("TC-FND-003-LBL role keys exist in both the constant and the JSON", () => {
    for (const key of Object.values(PORTAL_ROLE_LABEL_KEY)) {
      expect(UI_LABEL[key]).toBeTruthy();
      expect(labelsJson).toHaveProperty(key);
    }
  });

  it("TC-FND-003-LBL JSON file is the committed mirror of the constant", () => {
    const json = JSON.parse(
      readFileSync("public/ui-labels-en.json", "utf8"),
    ) as Record<string, { value: string }>;
    for (const [key, value] of Object.entries(UI_LABEL)) {
      expect(json[key]?.value).toBe(value);
    }
  });
});
