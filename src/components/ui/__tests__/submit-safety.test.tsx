import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse, delay } from "msw";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { server } from "@/test/msw/server";
import useSafeSubmit, { type SafeSubmitOptions } from "@/hooks/use-safe-submit";
import useUnsavedGuard from "@/hooks/use-unsaved-guard";
import SubmitFeedback from "@/components/ui/submit-feedback";
import UnsavedChangesDialog from "@/components/ui/unsaved-changes-dialog";
import { apiRequest } from "@/lib/api/client";
import { AppError } from "@/lib/errors/app-error";
import {
  PartialSaveError,
  classifyFailure,
  keyedRequest,
} from "@/lib/submit/safe-submit";
import { UI_LABEL } from "@/constants/uiLabels";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));

const ORIGIN = "http://localhost:3000";
const ENDPOINT = `${ORIGIN}/api/notes`;
const ok = (data: unknown) => HttpResponse.json({ success: true, data });
const fail = (code: string, status: number) =>
  HttpResponse.json({ success: false, error: { code } }, { status });

type Result = { id: string };

/** A small form using the hook the way every write will. */
function Harness(
  props: Partial<SafeSubmitOptions<string, Result>> & {
    submitFn?: SafeSubmitOptions<string, Result>["submit"];
    onReload?: () => void;
    onResult?: (r: Result) => void;
  },
) {
  const { submitFn, onReload, onResult, ...rest } = props;
  const submit = useSafeSubmit<string, Result>({
    submit:
      submitFn ??
      (async (note, { idempotencyKey }) =>
        (
          await apiRequest<Result>("/api/notes", {
            method: "POST",
            body: { note },
            ...keyedRequest(idempotencyKey),
          })
        ).data),
    successLabelKey: "COMMON_SAVED",
    onSuccess: onResult,
    ...rest,
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit.run(
          (e.currentTarget.elements.namedItem("note") as HTMLInputElement)
            .value,
        );
      }}
    >
      <input
        aria-label="Note"
        defaultValue="hello"
        name="note"
        onChange={submit.markEdited}
      />
      <button type="submit" {...submit.submitProps}>
        Save
      </button>
      <span data-testid="status">{submit.status}</span>
      <SubmitFeedback onReload={onReload} submit={submit as never} />
    </form>
  );
}

const setOnline = (value: boolean) =>
  Object.defineProperty(window.navigator, "onLine", {
    configurable: true,
    value,
  });

beforeEach(() => navigation.reset("/notes"));
afterEach(() => {
  cleanup();
  setOnline(true);
});

describe("TC-FND-017-01 double submit", () => {
  it("TC-FND-017-01 double click and Enter plus click send one request and show busy", async () => {
    let calls = 0;
    server.use(
      http.post(ENDPOINT, async () => {
        calls += 1;
        await delay(200);
        return ok({ id: "N1" });
      }),
    );
    renderWithProviders(<Harness />);
    const save = screen.getByRole("button", { name: "Save" });
    fireEvent.click(save);
    fireEvent.click(save);
    fireEvent.submit(save.closest("form")!);
    expect(save).toHaveAttribute("aria-busy", "true");
    expect(save).toBeDisabled();
    await waitFor(() =>
      expect(screen.getByTestId("status")).toHaveTextContent("success"),
    );
    expect(calls).toBe(1);
  });
});

describe("TC-FND-017-02 timeout after the server committed", () => {
  it("TC-FND-017-02 retries with the same Idempotency-Key and shows success only after a confirmed answer", async () => {
    const keys: (string | null)[] = [];
    let committed: Result | null = null;
    server.use(
      http.post(ENDPOINT, ({ request }) => {
        const key = request.headers.get("Idempotency-Key");
        keys.push(key);
        // The first answers are lost; the record is created once.
        committed ??= { id: "N1" };
        if (keys.length <= 3) return HttpResponse.error();
        return ok(committed);
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<Harness />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByRole("alert", undefined, { timeout: 5000 });
    expect(screen.queryByText("Saved.")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() =>
      expect(screen.getByTestId("status")).toHaveTextContent("success"),
    );
    expect(new Set(keys).size).toBe(1);
    expect(keys[0]).toMatch(/[0-9a-f-]{8,}/);
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
  }, 15000);
});

describe("TC-FND-017-03 no key support", () => {
  it("TC-FND-017-03 does not auto-retry, asks to check status and never shows success", async () => {
    let calls = 0;
    server.use(
      http.post(ENDPOINT, () => {
        calls += 1;
        return HttpResponse.error();
      }),
    );
    const verify = vi.fn().mockResolvedValue(null);
    const user = userEvent.setup();
    renderWithProviders(
      <Harness
        keySupport={false}
        submitFn={async (note) =>
          (
            await apiRequest<Result>("/api/notes", {
              method: "POST",
              body: { note },
            })
          ).data
        }
        verify={verify}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't confirm that your changes were saved. Check before trying again.",
    );
    expect(calls).toBe(1);
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Check status" }));
    expect(verify).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Saved.")).not.toBeInTheDocument();
    expect(screen.getByTestId("status")).not.toHaveTextContent("success");
  });

  it("TC-FND-017-03 shows success when Check status proves the commit", async () => {
    server.use(http.post(ENDPOINT, () => HttpResponse.error()));
    const user = userEvent.setup();
    renderWithProviders(
      <Harness
        keySupport={false}
        submitFn={async () => {
          throw new AppError({ kind: "timeout" });
        }}
        verify={async () => ({ id: "N1" })}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(
      await screen.findByRole("button", { name: "Check status" }),
    );
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
  });
});

describe("TC-FND-017-04 stale-data conflict", () => {
  it("TC-FND-017-04 shows the conflict, keeps the edits and offers Reload latest", async () => {
    server.use(http.post(ENDPOINT, () => fail("CONFLICT", 409)));
    const onReload = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<Harness onReload={onReload} />);
    const note = screen.getByLabelText("Note");
    await user.clear(note);
    await user.type(note, "my edit");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      UI_LABEL.ERR_CONFLICT,
    );
    expect(note).toHaveValue("my edit");
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reload latest" }));
    expect(onReload).toHaveBeenCalledTimes(1);
  });
});

describe("TC-FND-017-05 lost network", () => {
  it("TC-FND-017-05 shows the offline banner, keeps the data and sends one request after reconnecting", async () => {
    let calls = 0;
    server.use(
      http.post(ENDPOINT, () => {
        calls += 1;
        return ok({ id: "N1" });
      }),
    );
    setOnline(false);
    const user = userEvent.setup();
    renderWithProviders(<Harness />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(
      (await screen.findAllByText(/You are offline/)).length,
    ).toBeGreaterThan(0);
    expect(calls).toBe(0);
    expect(screen.getByLabelText("Note")).toHaveValue("hello");
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    setOnline(true);
    fireEvent(window, new Event("online"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(screen.getByTestId("status")).toHaveTextContent("success"),
    );
    expect(calls).toBe(1);
  });
});

describe("TC-FND-017-06 partial save", () => {
  it("TC-FND-017-06 lists the failed part, stays open and retries only that part", async () => {
    const seen: (string[] | undefined)[] = [];
    const user = userEvent.setup();
    renderWithProviders(
      <Harness
        submitFn={async (_note, { retryParts }) => {
          seen.push(retryParts);
          if (seen.length === 1) throw new PartialSaveError(["attachment"]);
          return { id: "N1" };
        }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Some changes were saved, but attachment could not be saved.",
    );
    expect(screen.getByLabelText("Note")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() =>
      expect(screen.getByTestId("status")).toHaveTextContent("success"),
    );
    expect(seen).toEqual([undefined, ["attachment"]]);
  });
});

function GuardedForm({ dirty }: { dirty: boolean }) {
  const guard = useUnsavedGuard(dirty);
  return (
    <>
      {/* A plain link on purpose: the guard intercepts same-origin anchors. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/elsewhere">Elsewhere</a>
      <button onClick={() => guard.requestLeave(() => navigation.back())}>
        Cancel
      </button>
      <UnsavedChangesDialog
        onDiscard={guard.discard}
        onKeepEditing={guard.keepEditing}
        open={guard.dialogOpen}
      />
    </>
  );
}

describe("TC-FND-017-07 unsaved-changes guard", () => {
  it("TC-FND-017-07 asks before leaving a dirty form and never for a pristine one", async () => {
    const user = userEvent.setup();
    renderWithProviders(<GuardedForm dirty />);
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);

    await user.click(screen.getByRole("link", { name: "Elsewhere" }));
    expect(
      await screen.findByRole("alertdialog", {
        name: "Discard unsaved changes?",
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(navigation.url).toBe("/notes");

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(await screen.findByRole("button", { name: "Discard" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    cleanup();
    renderWithProviders(<GuardedForm dirty={false} />);
    const calm = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(calm);
    expect(calm.defaultPrevented).toBe(false);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});

describe("TC-FND-017-08 session expired during a form", () => {
  it("TC-FND-017-08 a 401 goes to sign-in, keeps nothing and sends no second write", async () => {
    let calls = 0;
    server.use(
      http.post(ENDPOINT, () => {
        calls += 1;
        return fail("UNAUTHENTICATED", 401);
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<Harness />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(navigation.url).toBe("/?reason=session"));
    expect(calls).toBe(1);
    expect(screen.queryByText("Saved.")).not.toBeInTheDocument();
  });
});

describe("TC-FND-017-09 error mapping", () => {
  it("TC-FND-017-09 maps every kind to a label and carries field errors, never backend text", () => {
    const kinds = [
      "validation",
      "unauthenticated",
      "forbidden",
      "not_found",
      "conflict",
      "server",
      "network",
      "timeout",
    ] as const;
    for (const kind of kinds) {
      const failure = classifyFailure(
        new AppError({
          kind,
          code: "SECRET_BACKEND_TEXT",
          fieldErrors: { note: ["bad"] },
        }),
        { keySupport: true, online: true },
      );
      expect(failure.labelKey).toMatch(/^ERR_/);
      expect(JSON.stringify(failure)).not.toContain("SECRET_BACKEND_TEXT");
    }
    expect(
      classifyFailure(
        new AppError({ kind: "validation", fieldErrors: { note: ["x"] } }),
        { keySupport: true, online: true },
      ).fieldErrors,
    ).toEqual({ note: ["x"] });
  });
});

describe("TC-FND-017-10 overlapping saves", () => {
  it("TC-FND-017-10 each save has its own key and a late first answer does not overwrite the second", async () => {
    const keys: string[] = [];
    const done: string[] = [];
    let release: (() => void) | undefined;
    const user = userEvent.setup();
    renderWithProviders(
      <Harness
        onResult={(r) => done.push(r.id)}
        submitFn={async (note, { idempotencyKey }) => {
          keys.push(idempotencyKey);
          if (note === "first")
            await new Promise<void>((resolve) => (release = resolve));
          return { id: note };
        }}
      />,
    );
    const note = screen.getByLabelText("Note");
    await user.clear(note);
    await user.type(note, "first");
    await user.click(screen.getByRole("button", { name: "Save" }));
    // The user edits again while the first save is still in flight.
    fireEvent.change(note, { target: { value: "second" } });
    fireEvent.submit(note.closest("form")!);
    await waitFor(() => expect(done).toEqual(["second"]));
    release?.();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(done).toEqual(["second"]);
    expect(new Set(keys).size).toBe(2);
  });
});

describe("TC-FND-017-LBL labels", () => {
  it("TC-FND-017-LBL the submit-safety keys exist", () => {
    for (const key of [
      "COMMON_SAVING_STATUS",
      "COMMON_UNSAVED_TITLE",
      "COMMON_UNSAVED_BODY",
      "COMMON_UNSAVED_STAY_BUTTON",
      "COMMON_UNSAVED_DISCARD_BUTTON",
      "ERR_COMMIT_UNKNOWN",
      "ERR_CHECK_STATUS_BUTTON",
      "ERR_CONFLICT_RELOAD_BUTTON",
      "ERR_OFFLINE_BANNER",
      "ERR_PARTIAL_SAVE",
    ] as const)
      expect(UI_LABEL[key]).toBeTruthy();
  });
});
