import { afterEach, describe, expect, it } from "vitest";
import "server-only";
import { createSignInSchema } from "@/lib/validation";
import { getStaticUiLabel } from "@/lib/ui-label-static";
import { UI_LABEL } from "@/constants/uiLabels";
import { generatePatients } from "@/test/fixtures/patients";
import {
  FIXED_NOW_ISO,
  TIME_LIMITS,
  advanceMs,
  advanceMinutes,
  advanceSeconds,
  freezeClock,
  isExpired,
  restoreClock,
} from "@/test/fixtures/clock";
import { ERPNEXT_TEST_BASE_URL, erpMethodHandler } from "@/test/msw/handlers";
import type { ErpScenario } from "@/test/msw/handlers";
import { server } from "@/test/msw/server";

const t = (
  key: keyof typeof UI_LABEL,
  values?: Record<string, string | number>,
) => getStaticUiLabel(key, values);

describe("TC-FND-019-02 runner, alias and server-only stub", () => {
  it("TC-FND-019-02 validates the sign-in schema via the @/ alias", () => {
    const schema = createSignInSchema(t);
    expect(
      schema.safeParse({
        email: "a@fixobese.test",
        password: "abcdef12",
        keepSignedIn: false,
      }).success,
    ).toBe(true);
    expect(
      schema.safeParse({ email: "bad", password: "short", keepSignedIn: false })
        .success,
    ).toBe(false);
  });

  it("TC-FND-019-LBL label interpolation replaces placeholders", () => {
    expect(
      getStaticUiLabel("AUTH_INVALID_CREDENTIALS", { count: 2 }),
    ).toContain("2 attempts left");
  });
});

describe("TC-FND-019-03 deterministic clock", () => {
  afterEach(restoreClock);

  it("TC-FND-019-03 reports expiry exactly after each threshold", () => {
    freezeClock();
    expect(new Date().toISOString()).toBe(FIXED_NOW_ISO);
    const start = Date.now();

    advanceMs(TIME_LIMITS.OTP_EXPIRY_MS);
    expect(isExpired(start, TIME_LIMITS.OTP_EXPIRY_MS)).toBe(false);
    advanceMs(1);
    expect(isExpired(start, TIME_LIMITS.OTP_EXPIRY_MS)).toBe(true);

    const s2 = Date.now();
    advanceSeconds(30);
    expect(isExpired(s2, TIME_LIMITS.OTP_RESEND_MS)).toBe(false);
    advanceMs(1);
    expect(isExpired(s2, TIME_LIMITS.OTP_RESEND_MS)).toBe(true);

    const s3 = Date.now();
    advanceMinutes(15);
    expect(isExpired(s3, TIME_LIMITS.LOCKOUT_MS)).toBe(false);
    advanceMs(1);
    expect(isExpired(s3, TIME_LIMITS.LOCKOUT_MS)).toBe(true);

    const s4 = Date.now();
    advanceMinutes(30);
    expect(isExpired(s4, TIME_LIMITS.RESET_TOKEN_MS)).toBe(false);
    advanceMs(1);
    expect(isExpired(s4, TIME_LIMITS.RESET_TOKEN_MS)).toBe(true);
  });
});

describe("TC-FND-019-04 synthetic patients", () => {
  it("TC-FND-019-04 is deterministic and uses only fake identifiers", () => {
    const a = generatePatients(50, 1);
    const b = generatePatients(50, 1);
    expect(a).toEqual(b);
    expect(a[0].id).toBe("FXO-0001");
    for (const p of a) {
      expect(p.email.endsWith("@fixobese.test")).toBe(true);
      expect(p.phone).toMatch(/^\+91 90000 00\d{3}$/);
    }
  });
});

describe("TC-FND-019-05 ERPNext mock scenarios", () => {
  const matrix: Array<[ErpScenario, number]> = [
    ["ok", 200],
    ["400", 400],
    ["401", 401],
    ["403", 403],
    ["404", 404],
    ["409", 409],
    ["423", 423],
    ["429", 429],
    ["500", 500],
    ["503", 503],
  ];
  it.each(matrix)(
    "TC-FND-019-05 scenario %s returns %i",
    async (scenario, status) => {
      server.use(erpMethodHandler("fixobese.test.method", scenario));
      const res = await fetch(
        `${ERPNEXT_TEST_BASE_URL}/api/method/fixobese.test.method`,
      );
      expect(res.status).toBe(status);
    },
  );

  it("TC-FND-019-05 timeout scenario never resolves before the caller aborts", async () => {
    server.use(erpMethodHandler("fixobese.test.method", "timeout"));
    const controller = new AbortController();
    const pending = fetch(
      `${ERPNEXT_TEST_BASE_URL}/api/method/fixobese.test.method`,
      {
        signal: controller.signal,
      },
    );
    setTimeout(() => controller.abort(), 20);
    await expect(pending).rejects.toThrow();
  });
});
