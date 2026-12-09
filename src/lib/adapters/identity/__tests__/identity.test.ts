import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import { parseEnvironment, EnvironmentError } from "@/lib/env-schema";
import { createAudit } from "@/lib/audit/record";
import {
  createErpNextIdentity,
  IDENTITY_METHODS,
} from "@/lib/adapters/identity/real";
import {
  createStubIdentity,
  STUB_LIMITS,
  STUB_OTP,
  STUB_PASSWORD,
} from "@/lib/adapters/identity/stub";
import { withIdentityAudit } from "@/lib/adapters/identity";
import {
  advanceMinutes,
  advanceSeconds,
  freezeClock,
  restoreClock,
} from "@/test/fixtures/clock";

afterEach(restoreClock);

const dietitian = { email: "dietitian@fixobese.test", password: STUB_PASSWORD };

describe("TC-FND-018-01 sign-in result", () => {
  it("TC-FND-018-01 returns verification_required with a challenge for an active dietitian", async () => {
    const real = createErpNextIdentity(async () => ({
      status: "verification_required",
      challengeId: "c1",
      extra: "ignored",
    }));
    expect(await real.signIn(dietitian)).toEqual({
      status: "verification_required",
      challengeId: "c1",
    });
    const stub = createStubIdentity();
    const result = await stub.signIn(dietitian);
    expect(result.status).toBe("verification_required");
    const verified = await stub.otpVerify({
      challengeId: (result as { challengeId: string }).challengeId,
      code: STUB_OTP,
    });
    expect(verified).toMatchObject({
      status: "verified",
      user: { role: "dietitian" },
    });
  });
});

describe("TC-FND-018-02 parsing", () => {
  it("TC-FND-018-02 ignores extra fields and fails closed on an unknown status or role", async () => {
    const weird = createErpNextIdentity(async () => ({ status: "weird" }));
    await expect(weird.signIn(dietitian)).rejects.toMatchObject({
      kind: "server",
      code: "invalid_response",
    });
    const badRole = createErpNextIdentity(async () => ({
      status: "verified",
      sessionId: "s",
      user: { userId: "u", name: "N", role: "Customer", clinics: [] },
    }));
    await expect(
      badRole.otpVerify({ challengeId: "c", code: "1" }),
    ).rejects.toMatchObject({ kind: "server" });
    const aliased = createErpNextIdentity(async () => ({
      status: "verified",
      sessionId: "s",
      user: { userId: "u", name: "N", role: "Personal Trainer" },
    }));
    expect(
      await aliased.otpVerify({ challengeId: "c", code: "1" }),
    ).toMatchObject({ user: { role: "personal_trainer", clinics: [] } });
  });

  it("TC-FND-018-02 calls the assumed method name for each operation", async () => {
    const call = vi.fn(async () => ({ status: "accepted" }));
    await createErpNextIdentity(call).requestReset({ email: "a@b.co" });
    expect(call).toHaveBeenCalledWith(IDENTITY_METHODS.requestReset, {
      email: "a@b.co",
    });
  });
});

describe("TC-FND-018-03 stub scenarios", () => {
  it("TC-FND-018-03 counts 4..1 attempts left, locks on the 5th, and a reset clears it", async () => {
    freezeClock();
    const stub = createStubIdentity();
    const wrong = { email: dietitian.email, password: "Wrong1234" };
    const lefts: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const result = await stub.signIn(wrong);
      lefts.push((result as { attemptsLeft: number }).attemptsLeft);
    }
    expect(lefts).toEqual([4, 3, 2, 1]);
    const locked = await stub.signIn(wrong);
    expect(locked).toEqual({
      status: "locked",
      lockedUntil: new Date(Date.now() + STUB_LIMITS.LOCKOUT_MS).toISOString(),
    });
    expect((await stub.signIn(dietitian)).status).toBe("locked");
    expect(
      await stub.consumeReset({
        token: "reset-valid",
        password: "NewPassw0rd",
      }),
    ).toEqual({ status: "reset" });
    expect((await stub.signIn(dietitian)).status).toBe("verification_required");
  });

  it("TC-FND-018-03 lock ends after 15 minutes", async () => {
    freezeClock();
    const stub = createStubIdentity();
    for (let i = 0; i < 5; i += 1)
      await stub.signIn({ email: dietitian.email, password: "Wrong1234" });
    advanceMinutes(16);
    expect((await stub.signIn(dietitian)).status).toBe("verification_required");
  });

  it("TC-FND-018-03 covers deactivated, wrong role, locked, unknown email and OTP rules", async () => {
    freezeClock();
    const stub = createStubIdentity();
    expect(
      await stub.signIn({
        email: "deactivated@fixobese.test",
        password: STUB_PASSWORD,
      }),
    ).toEqual({ status: "deactivated" });
    expect(
      await stub.signIn({
        email: "wrongrole@fixobese.test",
        password: STUB_PASSWORD,
      }),
    ).toEqual({ status: "role_forbidden" });
    expect(
      (
        await stub.signIn({
          email: "locked@fixobese.test",
          password: STUB_PASSWORD,
        })
      ).status,
    ).toBe("locked");
    expect(
      await stub.signIn({
        email: "nobody@fixobese.test",
        password: "x1234567",
      }),
    ).toEqual({ status: "invalid_credentials", attemptsLeft: 4 });

    const { challengeId } = (await stub.signIn(dietitian)) as {
      challengeId: string;
    };
    expect(await stub.otpVerify({ challengeId, code: "000000" })).toEqual({
      status: "invalid_code",
      attemptsLeft: 4,
    });
    expect((await stub.otpResend({ challengeId })).status).toBe("too_soon");
    advanceSeconds(31);
    expect((await stub.otpResend({ challengeId })).status).toBe("sent");
    advanceMinutes(11);
    expect(await stub.otpVerify({ challengeId, code: STUB_OTP })).toEqual({
      status: "expired",
    });
  });

  it("TC-FND-018-03 handles reset and invite tokens and sessions", async () => {
    const stub = createStubIdentity();
    expect(await stub.requestReset({ email: "nobody@x.test" })).toEqual({
      status: "accepted",
    });
    expect(
      await stub.consumeReset({
        token: "reset-expired",
        password: "NewPassw0rd",
      }),
    ).toEqual({ status: "expired" });
    expect(
      await stub.consumeReset({ token: "reset-used", password: "NewPassw0rd" }),
    ).toEqual({ status: "used" });
    expect(
      await stub.consumeReset({ token: "reset-valid", password: "short" }),
    ).toEqual({ status: "invalid_password" });
    expect(await stub.getInvite({ token: "invite-valid" })).toMatchObject({
      status: "valid",
      role: "dietitian",
    });
    expect(await stub.getInvite({ token: "invite-used" })).toEqual({
      status: "used",
    });
    expect(
      await stub.activateInvite({
        token: "invite-expired",
        password: "NewPassw0rd",
      }),
    ).toEqual({ status: "expired" });
    expect(
      await stub.activateInvite({
        token: "invite-valid",
        password: "NewPassw0rd",
      }),
    ).toEqual({ status: "activated" });

    const { challengeId } = (await stub.signIn(dietitian)) as {
      challengeId: string;
    };
    const { sessionId } = (await stub.otpVerify({
      challengeId,
      code: STUB_OTP,
    })) as { sessionId: string };
    expect((await stub.getSession({ sessionId })).status).toBe("active");
    await stub.revokeSession({ sessionId });
    expect((await stub.getSession({ sessionId })).status).toBe("revoked");
    expect((await stub.getSession({ sessionId: "nope" })).status).toBe(
      "expired",
    );
  });
});

describe("TC-FND-018-04 production guard", () => {
  const base = {
    ERPNEXT_BASE_URL: "https://erp.example.test",
    ERPNEXT_API_KEY: "k",
    ERPNEXT_API_SECRET: "s",
    SESSION_SECRET: "x".repeat(32),
  };
  it("TC-FND-018-04 refuses IDENTITY_STUB in production and allows it elsewhere", () => {
    expect(() =>
      parseEnvironment({
        ...base,
        NEXT_PUBLIC_ENV: "production",
        IDENTITY_STUB: "true",
      }),
    ).toThrow(EnvironmentError);
    try {
      parseEnvironment({
        ...base,
        NEXT_PUBLIC_ENV: "production",
        IDENTITY_STUB: "1",
      });
    } catch (error) {
      expect((error as EnvironmentError).variables).toEqual(["IDENTITY_STUB"]);
    }
    expect(
      parseEnvironment({ ...base, NEXT_PUBLIC_ENV: "production" })
        .IDENTITY_STUB,
    ).toBe(false);
    expect(
      parseEnvironment({
        NEXT_PUBLIC_ENV: "development",
        IDENTITY_STUB: "true",
      }).IDENTITY_STUB,
    ).toBe(true);
    expect(
      parseEnvironment({
        ...base,
        NEXT_PUBLIC_ENV: "uat",
        IDENTITY_STUB: "true",
      }).IDENTITY_STUB,
    ).toBe(true);
  });
});

describe("TC-FND-018-05 transport errors", () => {
  it("TC-FND-018-05 passes normalised kinds through without backend text", async () => {
    for (const kind of [
      "rate_limited",
      "server",
      "timeout",
      "network",
      "forbidden",
      "unauthenticated",
      "conflict",
    ] as const) {
      const real = createErpNextIdentity(async () => {
        throw new AppError({ kind });
      });
      const error = await real.signIn(dietitian).catch((e: AppError) => e);
      expect(error).toMatchObject({ kind });
      expect((error as AppError).message).toBe(kind);
    }
  });
});

describe("TC-FND-018-06 lockedUntil", () => {
  it("TC-FND-018-06 returns lockedUntil as UTC ISO when supplied and rejects a non-ISO value", async () => {
    const ok = createErpNextIdentity(async () => ({
      status: "locked",
      lockedUntil: "2026-12-08T09:30:00.000Z",
    }));
    expect(await ok.signIn(dietitian)).toEqual({
      status: "locked",
      lockedUntil: "2026-12-08T09:30:00.000Z",
    });
    const none = createErpNextIdentity(async () => ({ status: "locked" }));
    expect(await none.signIn(dietitian)).toEqual({ status: "locked" });
    const bad = createErpNextIdentity(async () => ({
      status: "locked",
      lockedUntil: "tomorrow",
    }));
    await expect(bad.signIn(dietitian)).rejects.toMatchObject({
      kind: "server",
    });
  });
});

describe("TC-FND-018-08 audit", () => {
  it("TC-FND-018-08 writes one event per failure, lock and denial with no email or password", async () => {
    const events: {
      action: string;
      outcome: string;
      actor: string;
      meta?: unknown;
    }[] = [];
    const audit = createAudit({
      write: async (event) => void events.push(event),
    });
    const wrapped = withIdentityAudit(createStubIdentity(), audit);
    await wrapped.signIn({ email: dietitian.email, password: "Wrong1234" });
    await wrapped.signIn({
      email: "locked@fixobese.test",
      password: STUB_PASSWORD,
    });
    await wrapped.signIn({
      email: "wrongrole@fixobese.test",
      password: STUB_PASSWORD,
    });
    await wrapped.signIn(dietitian);
    expect(events.map((e) => e.outcome)).toEqual([
      "failure",
      "locked",
      "denied",
    ]);
    expect(events[0].actor).toMatch(/^anonymous:[0-9a-f]{12}$/);
    expect(JSON.stringify(events)).not.toMatch(
      /fixobese\.test|Passw0rd1|Wrong1234/,
    );
  });
});

describe("TC-FND-018-LBL no UI strings", () => {
  it("TC-FND-018-LBL adds no user-visible labels (adapter layer only)", async () => {
    const { UI_LABEL } = await import("@/constants/uiLabels");
    expect(Object.keys(UI_LABEL).some((k) => k.includes("IDENTITY"))).toBe(
      false,
    );
  });
});
