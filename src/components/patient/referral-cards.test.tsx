import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import type { ReferralCard } from "@/lib/referrals";
import ReferralCardsScreen from "@/components/patient/referral-cards";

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
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/referrals");
  cleanup();
  vi.clearAllMocks();
});

const card = (id: string, over: Partial<ReferralCard> = {}): ReferralCard => ({
  patientId: id,
  patientName: `Patient ${id}`,
  score: 57,
  band: "High",
  onboarding: { status: "Pending clinic", sectionsDone: 5 },
  domains: [
    { number: 1, label: "Body & weight history", percent: 73 },
    { number: 3, label: "Comorbidities", percent: 64 },
  ],
  referTo: [],
  ...over,
});
type Init = {
  method?: string;
  body?: Record<string, unknown>;
  params?: Record<string, unknown>;
};
const serve = (
  cards: ReferralCard[],
  total = cards.length,
  save?: (b: Record<string, unknown>) => unknown,
) =>
  request.mockImplementation(async (_p: string, init?: Init) =>
    init?.method === "POST"
      ? save!(init.body ?? {})
      : { data: { cards, total, page: init?.params?.page ?? 1, pageSize: 20 } },
  );
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");

describe("END-027 referrals", () => {
  it("TC-END-027-01 (axe, no violations) a card shows score and band, onboarding status, the top domains and the ticked referrals", async () => {
    serve([
      card("A", { referTo: ["dietitian"] }),
      card("B", {
        score: null,
        band: null,
        domains: [],
        onboarding: { status: "Awaiting patient", sectionsDone: 3 },
      }),
    ]);
    renderWithProviders(<ReferralCardsScreen />);
    const a = (await screen.findByText("Patient A")).closest(
      "div.flex",
    )!.parentElement!;
    expect(a).toHaveTextContent("57% High");
    expect(a).toHaveTextContent("Pending clinic");
    expect(a).toHaveTextContent(
      "Body & weight history 73% · Comorbidities 64%",
    );
    expect(
      within(a as HTMLElement).getByRole("checkbox", { name: "Dietitian" }),
    ).toBeChecked();
    expect(
      within(a as HTMLElement).getByRole("checkbox", {
        name: "Personal trainer",
      }),
    ).not.toBeChecked();
    const b = screen.getByText("Patient B").closest("div.flex")!.parentElement!;
    expect(b).toHaveTextContent("—");
    expect(b).toHaveTextContent("Awaiting patient (3/5)");
    expect(screen.queryByText("Psychologist")).toBeNull();
    expect(
      (
        await axe(document.body, {
          rules: {
            "color-contrast": { enabled: false },
            region: { enabled: false },
          },
        })
      ).violations.map((v) => v.id),
    ).toEqual([]);
  });

  it("TC-END-027-05 Save Referral sends the ticked consultants once and shows the toast", async () => {
    let release: (v: unknown) => void = () => {};
    serve([card("A")], 1, () => new Promise((r) => (release = r)));
    const u = userEvent.setup();
    renderWithProviders(<ReferralCardsScreen />);
    await u.click(
      await screen.findByRole("checkbox", { name: "Personal trainer" }),
    );
    const save = screen.getByRole("button", {
      name: "Save Referral Patient A",
    });
    await u.dblClick(save);
    expect(posts()).toHaveLength(1);
    expect(posts()[0][1].body).toEqual({ patient: "A", referTo: ["trainer"] });
    release({
      data: {
        patientId: "A",
        referTo: ["trainer"],
        referredAt: null,
        referredBy: null,
      },
    });
    expect(
      await screen.findByText("Referral saved for Patient A."),
    ).toBeVisible();
  });

  it("TC-END-027-06 unticking everything asks first, and Cancel sends nothing", async () => {
    serve([card("A", { referTo: ["dietitian"] })], 1, () => ({
      data: { patientId: "A", referTo: [], referredAt: null, referredBy: null },
    }));
    const u = userEvent.setup();
    renderWithProviders(<ReferralCardsScreen />);
    await u.click(await screen.findByRole("checkbox", { name: "Dietitian" }));
    await u.click(
      screen.getByRole("button", { name: "Save Referral Patient A" }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText("Remove all referrals for Patient A?"),
    ).toBeVisible();
    await u.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(posts()).toHaveLength(0);
    await u.click(
      screen.getByRole("button", { name: "Save Referral Patient A" }),
    );
    await u.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Confirm",
      }),
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({ patient: "A", referTo: [] });
  });

  it("TC-END-027-08 a refused save shows a message on the card and keeps the ticks", async () => {
    serve([card("A")], 1, () => {
      throw new AppError({ kind: "not_found", status: 404, code: "not_found" });
    });
    const u = userEvent.setup();
    renderWithProviders(<ReferralCardsScreen />);
    await u.click(await screen.findByRole("checkbox", { name: "Dietitian" }));
    await u.click(
      screen.getByRole("button", { name: "Save Referral Patient A" }),
    );
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "Dietitian" })).toBeChecked();
  });

  it("TC-END-027-09 paging asks the ERP for the next page; empty and error states", async () => {
    serve([card("A")], 45);
    const u = userEvent.setup();
    renderWithProviders(<ReferralCardsScreen />);
    await screen.findByText("Patient A");
    await u.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(request.mock.calls.at(-1)![1].params.page).toBe(2),
    );
    cleanup();
    serve([]);
    renderWithProviders(<ReferralCardsScreen />);
    expect(await screen.findByText("No patients to refer.")).toBeVisible();
    cleanup();
    request.mockRejectedValue(new AppError({ kind: "server", status: 500 }));
    renderWithProviders(<ReferralCardsScreen />);
    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });
});
