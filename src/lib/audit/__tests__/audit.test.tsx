import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UI_LABEL } from "@/constants/uiLabels";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import { redact } from "@/lib/security/redact";
import { toUtcIso, formatActivityTime } from "@/lib/audit/time";
import { createAudit, type AuditSink } from "@/lib/audit/record";
import { auditEventSchema } from "@/lib/audit/schema";
import { mergeActivity, type ActivityEvent } from "@/lib/audit/activity";
import ActivityTimeline from "@/components/ui/activity-timeline";

afterEach(cleanup);

const base = {
  actor: "u1",
  role: "dietitian",
  recordType: "Patient",
  recordId: "FXO-0012",
};
const collecting = () => {
  const events: unknown[] = [];
  const sink: AuditSink = { write: async (event) => void events.push(event) };
  return { events, audit: createAudit(sink) };
};

describe("TC-FND-015-01 UTC timestamps", () => {
  it("TC-FND-015-01 always renders three ms digits and a literal Z", () => {
    expect(toUtcIso(new Date("2026-12-08T09:15:03.007Z"))).toBe(
      "2026-12-08T09:15:03.007Z",
    );
    expect(toUtcIso(new Date("2026-12-08T09:15:03.000Z"))).toBe(
      "2026-12-08T09:15:03.000Z",
    );
    expect(() => toUtcIso(new Date("nope"))).toThrow(RangeError);
  });

  it("TC-FND-015-01 a recorded event has actor, role, action, record and a valid timestamp", async () => {
    const { audit, events } = collecting();
    const event = await audit.record(
      { ...base, action: "patient.view", outcome: "success" },
      { now: new Date("2026-12-08T09:15:03.007Z") },
    );
    expect(auditEventSchema.safeParse(events[0]).success).toBe(true);
    expect(event).toMatchObject({
      actor: "u1",
      role: "dietitian",
      record: { type: "Patient", id: "FXO-0012" },
      timestamp: "2026-12-08T09:15:03.007Z",
    });
    expect(
      auditEventSchema.safeParse({
        ...event,
        timestamp: "2026-12-08T09:15:03Z",
      }).success,
    ).toBe(false);
  });
});

describe("TC-FND-015-02 redaction", () => {
  it("TC-FND-015-02 removes passwords, OTP-like codes, tokens, JWTs, cookies and file contents", async () => {
    const { audit, events } = collecting();
    await audit.record({
      ...base,
      action: "auth.sign_in",
      outcome: "failure",
      meta: {
        password: "Passw0rd1",
        otp: "123456",
        code: "654321",
        resetToken: "abc",
        inviteToken: "def",
        authorization: "Bearer x",
        cookie: "sid=1",
        fileContent: "hello",
        blob: "A".repeat(300),
        jwt: "eyJhbGciOi.eyJzdWIiOi.sig",
        reason: "invalid_credentials",
        nested: { token: "t", ok: 1 },
      },
    });
    const meta = (events[0] as { meta: Record<string, unknown> }).meta;
    for (const key of [
      "password",
      "otp",
      "code",
      "resetToken",
      "inviteToken",
      "authorization",
      "cookie",
      "fileContent",
      "blob",
      "jwt",
    ]) {
      expect(meta[key], key).toBe("[redacted]");
    }
    expect(meta.reason).toBe("invalid_credentials");
    expect(meta.nested).toEqual({ token: "[redacted]", ok: 1 });
    expect(redact({ code: "invalid_credentials" })).toEqual({
      code: "invalid_credentials",
    });
  });
});

describe("TC-FND-015-03 outcomes", () => {
  it("TC-FND-015-03 writes exactly one event per outcome (sign-in route wiring is pending)", async () => {
    const { audit, events } = collecting();
    for (const [action, outcome] of [
      ["auth.sign_in", "failure"],
      ["auth.lock", "locked"],
      ["auth.role_denied", "denied"],
      ["patient.update", "denied"],
    ] as const) {
      await audit.record({ ...base, action, outcome });
    }
    expect(events.map((e) => (e as { outcome: string }).outcome)).toEqual([
      "failure",
      "locked",
      "denied",
      "denied",
    ]);
  });
});

describe("TC-FND-015-04 audit sink failures", () => {
  it("TC-FND-015-04 denied events continue and log the request id; critical mutations fail with a server error", async () => {
    const logged = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const audit = createAudit({
      write: async () => {
        throw new Error("down");
      },
    });
    await expect(
      audit.record(
        { ...base, action: "x", outcome: "denied" },
        { requestId: "req-1" },
      ),
    ).resolves.toBeTruthy();
    expect(logged).toHaveBeenCalledWith(
      "audit write failed",
      expect.objectContaining({ requestId: "req-1" }),
    );
    await expect(
      audit.record(
        { ...base, action: "x", outcome: "success" },
        { critical: true, requestId: "req-2" },
      ),
    ).rejects.toMatchObject({ kind: "server" });
    await expect(
      audit.record(
        { ...base, action: "x", outcome: "success" },
        { critical: true },
      ),
    ).rejects.toBeInstanceOf(AppError);
    logged.mockRestore();
  });
});

const events: ActivityEvent[] = [
  {
    id: "e1",
    actor: "Priya Shah",
    role: "Dietitian",
    text: "Updated the macro target",
    timestamp: "2026-12-08T09:15:03.007Z",
  },
  {
    id: "e2",
    actor: "Dr Rao",
    role: "Endocrinologist",
    text: "Added a prescription",
    timestamp: "2026-12-08T11:00:00.000Z",
  },
  {
    id: "e3",
    actor: "Asha",
    role: "Personal trainer",
    text: "Logged a session",
    timestamp: "2026-12-07T08:00:00.000Z",
  },
];

describe("TC-FND-015-05 activity list", () => {
  it("TC-FND-015-05 renders newest first with actor, role, text, local time and an ISO datetime", () => {
    const { container } = renderWithProviders(
      <ActivityTimeline events={events} />,
    );
    const items = within(
      screen.getByRole("list", { name: "Comments / Activity" }),
    ).getAllByRole("listitem");
    expect(items.map((i) => i.textContent)).toEqual([
      expect.stringContaining("Dr Rao · Endocrinologist"),
      expect.stringContaining("Priya Shah · Dietitian"),
      expect.stringContaining("Asha · Personal trainer"),
    ]);
    expect(items[0]).toHaveTextContent("08 Dec 2026 · 16:30");
    expect(container.querySelectorAll("time")[0]).toHaveAttribute(
      "datetime",
      "2026-12-08T11:00:00.000Z",
    );
    expect(screen.getByTitle("2026-12-08T11:00:00.000Z")).toBeInTheDocument();
  });
});

describe("TC-FND-015-06 empty, error and load more", () => {
  it("TC-FND-015-06 shows the empty message, an error with retry and a load more button", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onLoadMore = vi.fn();
    const view = renderWithProviders(<ActivityTimeline events={[]} />);
    expect(screen.getByText("No activity yet.")).toBeInTheDocument();
    view.unmount();
    const err = renderWithProviders(
      <ActivityTimeline
        error={new AppError({ kind: "server" })}
        events={[]}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "We couldn't load activity.",
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalled();
    err.unmount();
    renderWithProviders(
      <ActivityTimeline events={events} hasMore onLoadMore={onLoadMore} />,
    );
    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(onLoadMore).toHaveBeenCalled();
  });
});

describe("TC-FND-015-07 merge", () => {
  it("TC-FND-015-07 drops duplicate ids and orders by timestamp then id", () => {
    const same = "2026-12-08T09:15:03.000Z";
    const merged = mergeActivity([
      { ...events[0], id: "e1" },
      { ...events[0], id: "e1" },
      { ...events[0], id: "b", timestamp: same },
      { ...events[0], id: "a", timestamp: same },
      { ...events[2], id: "old" },
    ]);
    expect(merged.map((e) => e.id)).toEqual(["e1", "a", "b", "old"]);
  });
});

describe("TC-FND-015-08 timezone", () => {
  it("TC-FND-015-08 shows 23:45 UTC on 31 Dec as 05:15 on 01 Jan in IST", () => {
    expect(formatActivityTime("2026-12-31T23:45:00.000Z", "Asia/Kolkata")).toBe(
      "01 Jan 2027 05:15",
    );
    expect(formatActivityTime("2026-12-31T23:45:00.000Z", "UTC")).toBe(
      "31 Dec 2026 23:45",
    );
  });
});

describe("TC-FND-015-LBL labels", () => {
  it("TC-FND-015-LBL has the activity keys in the catalogue and JSON", () => {
    const json = JSON.parse(readFileSync("public/ui-labels-en.json", "utf8"));
    for (const key of [
      "COMMON_ACTIVITY_TITLE",
      "COMMON_ACTIVITY_EMPTY",
      "COMMON_ACTIVITY_ACTOR_ROLE",
      "COMMON_ACTIVITY_LOAD_MORE",
      "COMMON_ACTIVITY_LOAD_ERROR",
      "COMMON_ACTIVITY_TIME_FORMAT",
    ]) {
      expect(UI_LABEL).toHaveProperty(key);
      expect(json).toHaveProperty(key);
    }
  });
});
