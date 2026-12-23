import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { axe } from "vitest-axe";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { server } from "@/test/msw/server";
import VerifyForm from "@/components/auth/verify-form";
import SignInForm from "@/components/auth/sign-in-form";
import ForgotPasswordForm from "@/components/auth/forgot-password-form";
import ResetPasswordScreen from "@/components/auth/reset-password-screen";
import ActivateScreen from "@/components/auth/activate-screen";
import SignInBanner from "@/components/auth/sign-in-banner";
import { fillBoxes, otpDigits, parseMask } from "@/lib/auth/otp";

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
const digit = (n: number) => screen.getByLabelText(`Digit ${n} of 6`);
const apiError = (code: string, status: number, details?: unknown) =>
  HttpResponse.json(
    { success: false, error: { code, ...(details ? { details } : {}) } },
    { status },
  );
const ok = (data: unknown) => HttpResponse.json({ success: true, data });

beforeEach(() => navigation.reset("/verify"));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});

describe("TC-FND-008-02 OTP helpers", () => {
  it("TC-FND-008-02 keeps digits only and ignores extras on paste", () => {
    expect(otpDigits("12 3-45a6789")).toBe("123456");
    expect(fillBoxes(["", "", "", "", "", ""], 0, "12345")).toMatchObject({
      full: false,
      focus: 5,
    });
    expect(
      fillBoxes(["", "", "", "", "", ""], 0, "1234567").boxes.join(""),
    ).toBe("123456");
    expect(parseMask("+91 98••• ••657|30")).toEqual({
      mask: "+91 98••• ••657",
      resendIn: 30,
    });
    expect(parseMask(undefined)).toEqual({ mask: "", resendIn: 30 });
  });
});

describe("TC-FND-008 verify screen", () => {
  it("TC-FND-008-02 auto-advances, rejects letters and Backspace moves back", async () => {
    const user = userEvent.setup();
    renderWithProviders(<VerifyForm resendIn={30} />);
    await user.click(digit(1));
    await user.keyboard("12");
    expect(digit(1)).toHaveValue("1");
    expect(digit(2)).toHaveValue("2");
    expect(digit(3)).toHaveFocus();
    await user.keyboard("a");
    expect(digit(3)).toHaveValue("");
    await user.keyboard("{Backspace}");
    expect(digit(2)).toHaveFocus();
    expect(digit(2)).toHaveValue("");
  });

  it("TC-FND-008-03 paste fills all six boxes and never submits", async () => {
    const calls = vi.fn();
    server.use(
      http.post(
        `${ORIGIN}/api/auth/verify`,
        () => (calls(), ok({ role: "dietitian" })),
      ),
    );
    renderWithProviders(<VerifyForm resendIn={30} />);
    fireEvent.paste(digit(1), { clipboardData: { getData: () => "123 456" } });
    expect(
      Array.from(
        { length: 6 },
        (_, i) => (digit(i + 1) as HTMLInputElement).value,
      ).join(""),
    ).toBe("123456");
    expect(calls).not.toHaveBeenCalled();
  });

  it("TC-FND-008-04 asks for all six digits and sends nothing", async () => {
    const user = userEvent.setup();
    const calls = vi.fn();
    server.use(
      http.post(
        `${ORIGIN}/api/auth/verify`,
        () => (calls(), ok({ role: "dietitian" })),
      ),
    );
    renderWithProviders(<VerifyForm resendIn={30} />);
    await user.click(digit(1));
    await user.keyboard("12345");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Enter the 6-digit code.",
    );
    expect(calls).not.toHaveBeenCalled();
  });

  it("TC-FND-008-13 an empty code asks 'Please enter One-time code' and sends nothing", async () => {
    const user = userEvent.setup();
    const calls = vi.fn();
    server.use(
      http.post(
        `${ORIGIN}/api/auth/verify`,
        () => (calls(), ok({ role: "dietitian" })),
      ),
    );
    renderWithProviders(<VerifyForm resendIn={30} />);
    await user.click(screen.getByRole("button", { name: "Verify" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please enter One-time code",
    );
    expect(calls).not.toHaveBeenCalled();
  });

  it("TC-FND-008-14 a reload counts the resend wait from when the code was sent", () => {
    const sent = 1_000_000;
    expect(parseMask("+91 98••• ••657|30|" + sent, sent + 12_000)).toEqual({
      mask: "+91 98••• ••657",
      resendIn: 18,
    });
    expect(
      parseMask("+91 98••• ••657|30|" + sent, sent + 45_000).resendIn,
    ).toBe(0);
  });

  it("TC-FND-008-05 a wrong code shows the message with attempts left, clears boxes and refocuses box 1", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${ORIGIN}/api/auth/verify`, () =>
        apiError("otp_invalid", 400, { attemptsLeft: 3 }),
      ),
    );
    renderWithProviders(<VerifyForm resendIn={30} />);
    await user.click(digit(1));
    await user.keyboard("000000");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That code is incorrect or has expired. 3 attempts left.",
    );
    await waitFor(() => expect(digit(1)).toHaveFocus());
    expect(digit(1)).toHaveValue("");
  });

  it("TC-FND-008-12 one attempt left reads '1 attempt left.' for the code and for the password", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${ORIGIN}/api/auth/verify`, () =>
        apiError("otp_invalid", 400, { attemptsLeft: 1 }),
      ),
      http.post(`${ORIGIN}/api/auth/sign-in`, () =>
        apiError("invalid_credentials", 401, { attemptsLeft: 1 }),
      ),
    );
    const verify = renderWithProviders(<VerifyForm resendIn={30} />);
    await user.click(digit(1));
    await user.keyboard("000000");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That code is incorrect or has expired. 1 attempt left.",
    );
    verify.unmount();

    renderWithProviders(<SignInForm />);
    await user.type(screen.getByLabelText(/Work Email/), "a@b.co");
    await user.type(screen.getByLabelText(/^Password/), "Passw0rd1");
    await user.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email or password is incorrect. 1 attempt left.",
    );
  });

  it("TC-FND-008-13 at sign-in a locked code says how long to wait (a password reset does not clear it); a password lock still points to the reset; no portal role says so", async () => {
    const user = userEvent.setup();
    const signIn = async () => {
      await user.type(screen.getByLabelText(/Work Email/), "a@b.co");
      await user.type(screen.getByLabelText(/^Password/), "Passw0rd1");
      await user.click(screen.getByRole("button", { name: "Sign In" }));
      return screen.findByRole("alert");
    };
    for (const [code, status, details, text] of [
      [
        "otp_locked",
        429,
        { retryIn: 600 },
        "Too many incorrect codes. Please wait 10 minutes and sign in again.",
      ],
      [
        "account_locked",
        429,
        { retryIn: 900 },
        "Reset your password to unlock it now.",
      ],
      ["no_portal_access", 403, {}, "This account doesn't have portal access."],
    ] as const) {
      server.use(
        http.post(`${ORIGIN}/api/auth/sign-in`, () =>
          apiError(code, status, details),
        ),
      );
      const view = renderWithProviders(<SignInForm />);
      expect(await signIn()).toHaveTextContent(text);
      view.unmount();
    }
  });

  it("TC-FND-008-07 success goes to the role home", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${ORIGIN}/api/auth/verify`, () =>
        ok({ role: "personal_trainer" }),
      ),
    );
    renderWithProviders(<VerifyForm resendIn={30} />);
    await user.click(digit(1));
    await user.keyboard("048213");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    await waitFor(() => expect(navigation.url).toBe("/home"));
  });

  it("TC-FND-008-08 resend is disabled until the countdown ends, then restarts it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    server.use(
      http.post(`${ORIGIN}/api/auth/resend`, () =>
        ok({ resendIn: 30, expiresIn: 600 }),
      ),
    );
    renderWithProviders(<VerifyForm resendIn={30} />);
    expect(
      screen.getByRole("button", { name: /Resend available in 30s/ }),
    ).toBeDisabled();
    await act(async () => void (await vi.advanceTimersByTimeAsync(29_000)));
    expect(
      screen.getByRole("button", { name: /Resend available in/ }),
    ).toBeDisabled();
    await act(async () => void (await vi.advanceTimersByTimeAsync(1_000)));
    const resend = screen.getByRole("button", { name: "Resend Code" });
    expect(resend).toBeEnabled();
    await act(async () => resend.click());
    expect(await screen.findByText("A new code was sent.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Resend available in/ }),
    ).toBeDisabled();
  });

  it("TC-FND-008-12 a missing challenge sends the user back to sign-in", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${ORIGIN}/api/auth/verify`, () =>
        apiError("unauthenticated", 401),
      ),
    );
    renderWithProviders(<VerifyForm resendIn={30} />);
    await user.click(digit(1));
    await user.keyboard("123456");
    await user.click(screen.getByRole("button", { name: "Verify" }));
    await waitFor(() => expect(navigation.url).toBe("/?reason=session"));
  });

  it("TC-FND-008-15 has a named group, digit labels, a one-time-code box and no axe violations", async () => {
    const { container } = renderWithProviders(<VerifyForm resendIn={30} />);
    expect(
      screen.getByRole("group", { name: "One-time code" }),
    ).toBeInTheDocument();
    expect(digit(1)).toHaveAttribute("autocomplete", "one-time-code");
    expect(digit(1)).toHaveAttribute("inputmode", "numeric");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("TC-FND-009 forgot and reset password", () => {
  // The page checks the link on open (auth.reset_inspect); a good link by default.
  beforeEach(() =>
    server.use(
      http.post(`${ORIGIN}/api/auth/reset-password`, () => ok({ valid: true })),
    ),
  );
  it("TC-FND-009-01 rejects an empty or invalid email without a request", async () => {
    const user = userEvent.setup();
    const calls = vi.fn();
    server.use(
      http.post(
        `${ORIGIN}/api/auth/forgot-password`,
        () => (calls(), ok({ requested: true })),
      ),
    );
    renderWithProviders(<ForgotPasswordForm />);
    await user.click(screen.getByRole("button", { name: "Send Reset Link" }));
    expect(
      await screen.findByText("Please enter Work Email"),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Work Email/), "nope");
    await user.click(screen.getByRole("button", { name: "Send Reset Link" }));
    expect(
      await screen.findByText("Enter a valid email address."),
    ).toBeInTheDocument();
    expect(calls).not.toHaveBeenCalled();
  });

  it("TC-FND-009-02 shows the same confirmation with the email trimmed and lower-cased", async () => {
    const user = userEvent.setup();
    let body: unknown;
    server.use(
      http.post(
        `${ORIGIN}/api/auth/forgot-password`,
        async ({ request }) => (
          (body = await request.json()),
          ok({ requested: true })
        ),
      ),
    );
    renderWithProviders(<ForgotPasswordForm />);
    await user.type(
      screen.getByLabelText(/Work Email/),
      " Priya.Shah@Fixobese.in ",
    );
    await user.click(screen.getByRole("button", { name: "Send Reset Link" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "If an account exists for priya.shah@fixobese.in, a reset link is on its way. It expires in 30 minutes.",
    );
    expect(body).toEqual({ email: "priya.shah@fixobese.in" });
  });

  it("TC-FND-009-03 checks the new password rules and that both fields match", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/reset-password?token=TOK");
    renderWithProviders(<ResetPasswordScreen />);
    await user.click(
      await screen.findByRole("button", { name: "Update Password" }),
    );
    expect(await screen.findByText("Please enter New Password")).toBeVisible();
    expect(
      await screen.findByText("Please enter Confirm Password"),
    ).toBeVisible();
    await user.type(screen.getByLabelText(/^New Password/), "Passw0rd1");
    await user.type(screen.getByLabelText(/^Confirm Password/), "Passw0rd2");
    await user.click(screen.getByRole("button", { name: "Update Password" }));
    expect(
      await screen.findByText("Passwords do not match."),
    ).toBeInTheDocument();
  });

  it("TC-FND-009-04 sends the token and password, then returns to sign-in with the success banner", async () => {
    const user = userEvent.setup();
    let body: unknown;
    server.use(
      http.post(`${ORIGIN}/api/auth/reset-password`, async ({ request }) => {
        const sent = (await request.json()) as object;
        if (!("password" in sent)) return ok({ valid: true });
        body = sent;
        return ok({ reset: true });
      }),
    );
    window.history.replaceState(null, "", "/reset-password?token=TOK");
    renderWithProviders(<ResetPasswordScreen />);
    await user.type(await screen.findByLabelText(/^New Password/), "Passw0rd1");
    await user.type(screen.getByLabelText(/^Confirm Password/), "Passw0rd1");
    await user.click(screen.getByRole("button", { name: "Update Password" }));
    await waitFor(() => expect(navigation.url).toBe("/?reason=password-reset"));
    expect(body).toEqual({ token: "TOK", password: "Passw0rd1" });
  });

  it("TC-FND-009-05 an expired or used link shows the message and a link to request a new one", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${ORIGIN}/api/auth/reset-password`, async ({ request }) =>
        "password" in ((await request.json()) as object)
          ? apiError("reset_link_invalid", 410)
          : ok({ valid: true }),
      ),
    );
    window.history.replaceState(null, "", "/reset-password?token=TOK");
    renderWithProviders(<ResetPasswordScreen />);
    await user.type(await screen.findByLabelText(/^New Password/), "Passw0rd1");
    await user.type(screen.getByLabelText(/^Confirm Password/), "Passw0rd1");
    await user.click(screen.getByRole("button", { name: "Update Password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This reset link has expired or was already used.",
    );
    expect(
      screen.getByRole("link", { name: "Request a new link" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  it("TC-FND-009-10 a link the ERP says is invalid is refused when the page opens, before any password is typed", async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/reset-password`, () =>
        apiError("reset_link_invalid", 410),
      ),
    );
    window.history.replaceState(null, "", "/reset-password?token=TOK");
    renderWithProviders(<ResetPasswordScreen />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This reset link has expired or was already used.",
    );
    expect(screen.queryByLabelText(/^New Password/)).toBeNull();
    expect(
      screen.getByRole("link", { name: "Request a new link" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  it("TC-FND-009-11 if the link check itself fails, the form still opens (the reset checks the link)", async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/reset-password`, () =>
        apiError("unavailable", 503),
      ),
    );
    window.history.replaceState(null, "", "/reset-password?token=TOK");
    renderWithProviders(<ResetPasswordScreen />);
    expect(await screen.findByLabelText(/^New Password/)).toBeVisible();
  });

  it("TC-FND-009-08 removes the token from the address bar once read", async () => {
    window.history.replaceState(null, "", "/reset-password?token=TOK&x=1");
    renderWithProviders(<ResetPasswordScreen />);
    await screen.findByLabelText(/^New Password/);
    expect(window.location.search).toBe("?x=1");
    expect(document.body.innerHTML).not.toContain("TOK");
  });

  it("TC-FND-009-09 has labelled fields and no axe violations", async () => {
    window.history.replaceState(null, "", "/reset-password?token=TOK");
    const { container } = renderWithProviders(<ResetPasswordScreen />);
    await screen.findByLabelText(/^New Password/);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("TC-FND-010 invite activation", () => {
  const invite = {
    fullName: "Riya Shah",
    email: "riya@fixobese.in",
    roles: ["dietitian"],
  };

  it("TC-FND-010-01 shows name, email and role as read-only text", async () => {
    server.use(http.post(`${ORIGIN}/api/auth/invite`, () => ok(invite)));
    window.history.replaceState(null, "", "/activate?token=INV");
    renderWithProviders(<ActivateScreen />);
    expect(await screen.findByText("Riya Shah")).toBeInTheDocument();
    expect(screen.getByText("riya@fixobese.in")).toBeInTheDocument();
    expect(screen.getByText("Dietitian")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("Riya Shah")).toBeNull();
  });

  it("TC-FND-010-03 activates and continues to the code step", async () => {
    const user = userEvent.setup();
    const bodies: unknown[] = [];
    server.use(
      http.post(`${ORIGIN}/api/auth/invite`, async ({ request }) => {
        const body = await request.json();
        bodies.push(body);
        return ok(
          "password" in (body as object)
            ? { status: "verification_required" }
            : invite,
        );
      }),
    );
    window.history.replaceState(null, "", "/activate?token=INV");
    renderWithProviders(<ActivateScreen />);
    await user.type(await screen.findByLabelText(/^New Password/), "Passw0rd1");
    await user.type(screen.getByLabelText(/^Confirm Password/), "Passw0rd1");
    await user.click(screen.getByRole("button", { name: "Activate Account" }));
    await waitFor(() => expect(navigation.url).toBe("/verify"));
    expect(bodies[1]).toEqual({ token: "INV", password: "Passw0rd1" });
  });

  it("TC-FND-010-04 an expired invite shows the message, no form and an already-activated link", async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/invite`, () =>
        apiError("invite_expired", 410),
      ),
    );
    window.history.replaceState(null, "", "/activate?token=INV");
    renderWithProviders(<ActivateScreen />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This invite has expired. Ask your super-admin to send a new one.",
    );
    expect(screen.queryByLabelText(/^New Password/)).toBeNull();
    expect(
      screen.getByRole("link", { name: "Already activated? Sign in" }),
    ).toHaveAttribute("href", "/");
  });
});

describe("TC-FND-007-13 sign-in banner", () => {
  it("TC-FND-007-13 shows the reason once and removes it from the address bar", async () => {
    window.history.replaceState(null, "", "/?reason=timeout");
    const first = renderWithProviders(<SignInBanner />);
    expect(
      await screen.findByText(/signed out after 30 minutes of inactivity/),
    ).toBeInTheDocument();
    expect(window.location.search).toBe("");
    first.unmount();
    renderWithProviders(<SignInBanner />);
    expect(screen.queryByText(/signed out after 30 minutes/)).toBeNull();
  });
});

describe("TC-FND-007-22 2-step settings screen", () => {
  const stepped = async () => {
    const { default: TwoStepSettings } =
      await import("@/components/settings/two-step-settings");
    return TwoStepSettings;
  };

  it("TC-FND-007-22 turns on with the WhatsApp code and shows the status", async () => {
    const calls: unknown[] = [];
    server.use(
      http.post(`${ORIGIN}/api/auth/two-step`, async ({ request }) => {
        const body = (await request.json()) as { action: string };
        calls.push(body);
        return body.action === "start"
          ? ok({
              maskedMobile: "+91 98••• ••657",
              expiresIn: 600,
              resendIn: 30,
            })
          : ok({ twoStep: true });
      }),
    );
    const TwoStepSettings = await stepped();
    const user = userEvent.setup();
    renderWithProviders(<TwoStepSettings initialOn={false} />);
    expect(screen.getByTestId("two-step-status")).toHaveTextContent("is off");
    await user.click(screen.getByRole("button", { name: "Turn on" }));
    expect(await screen.findByText(/\+91 98••• ••657/)).toBeInTheDocument();
    await user.click(digit(1));
    await user.paste("048213");
    await user.click(screen.getByRole("button", { name: "Confirm code" }));
    await waitFor(() =>
      expect(screen.getByTestId("two-step-status")).toHaveTextContent("is on"),
    );
    expect(calls).toEqual([
      { action: "start" },
      { action: "enable", code: "048213" },
    ]);
  });

  it("TC-FND-007-23 turning off asks for the password and shows attempts left on a wrong one", async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/two-step`, () =>
        apiError("invalid_credentials", 401, { attemptsLeft: 3 }),
      ),
    );
    const TwoStepSettings = await stepped();
    const user = userEvent.setup();
    renderWithProviders(<TwoStepSettings initialOn />);
    await user.click(screen.getByRole("button", { name: "Turn off" }));
    await user.type(screen.getByLabelText(/Password/), "Wrong1234");
    await user.click(
      screen.getByRole("button", { name: "Turn off 2-step verification" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(/3/);
    expect(screen.getByTestId("two-step-status")).toHaveTextContent("is on");
  });

  it("TC-FND-007-24 has no axe violations", async () => {
    const TwoStepSettings = await stepped();
    const { container } = renderWithProviders(<TwoStepSettings initialOn />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
