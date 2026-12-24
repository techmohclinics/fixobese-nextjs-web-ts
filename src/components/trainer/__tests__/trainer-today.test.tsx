import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import TrainerToday from "@/components/trainer/trainer-today";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const row = (over: object = {}) => ({
  patientId: "FXO-0042",
  name: "Anita Rao",
  age: 42,
  sex: "Female",
  focus: "Lower body & core",
  done: 2,
  total: 4,
  percent: 50,
  colour: "yellow",
  planStatus: "ACTIVE",
  ...over,
});
const todayData = (rows: object[]) => ({ data: { date: "2026-12-24", rows } });
// Today also asks for the alerts; these tests are about the list, so there are none.
const route = (rows: object[]) => async (url: string) =>
  url === "/api/trainer/alerts" ? { data: [] } : todayData(rows);

describe("TRN-004 Today", () => {
  it("TC-TRN-004-02 a row shows the patient as 'Anita Rao, 42, Female', the day's focus, 2 / 4 and the plan badge", async () => {
    request.mockImplementation(route([row()]));
    renderWithProviders(<TrainerToday />);
    expect(await screen.findByText("Anita Rao, 42, Female")).toBeVisible();
    expect(screen.getByText("Lower body & core")).toBeVisible();
    expect(screen.getByText("2 / 4")).toBeVisible();
    expect(screen.getByText("Active")).toBeVisible();
    expect(request).toHaveBeenCalledWith("/api/trainer/today");
  });

  it("TC-TRN-004-04 the ring reads '50 percent, 2 of 4 exercises done' and takes the ERP's colour: grey at 0, yellow in between, blue at 100", async () => {
    request.mockImplementation(
      route([
        row(),
        row({
          patientId: "B",
          name: "Bo",
          done: 0,
          percent: 0,
          colour: "grey",
        }),
        row({
          patientId: "C",
          name: "Cy",
          done: 4,
          percent: 100,
          colour: "blue",
        }),
      ]),
    );
    renderWithProviders(<TrainerToday />);
    const half = await screen.findByRole("img", {
      name: "50 percent, 2 of 4 exercises done",
    });
    expect(half.querySelector("circle:last-child")).toHaveClass(
      "stroke-warning",
    );
    const zero = screen.getByRole("img", {
      name: "0 percent, 0 of 4 exercises done",
    });
    expect(zero.querySelector("circle:last-child")).toHaveClass(
      "stroke-muted-foreground",
    );
    const full = screen.getByRole("img", {
      name: "100 percent, 4 of 4 exercises done",
    });
    expect(full.querySelector("circle:last-child")).toHaveClass("stroke-info");
  });

  it("TC-TRN-004-06 each of the four plan statuses shows its own badge text", async () => {
    request.mockImplementation(
      route([
        row({ patientId: "A", name: "A", planStatus: "ACTIVE" }),
        row({ patientId: "B", name: "B", planStatus: "ENDING_SOON" }),
        row({ patientId: "C", name: "C", planStatus: "FINISHED" }),
        row({ patientId: "D", name: "D", planStatus: "NONE" }),
      ]),
    );
    renderWithProviders(<TrainerToday />);
    for (const t of ["Active", "Ending soon", "Finished", "No plan"])
      expect(await screen.findByText(t)).toBeVisible();
  });

  it("TC-TRN-004-07 Mark exercises opens the patient's Activity tab and Open opens the patient", async () => {
    request.mockImplementation(route([row()]));
    renderWithProviders(<TrainerToday />);
    const li = (await screen.findByText("Anita Rao, 42, Female")).closest(
      "li",
    )!;
    expect(
      within(li).getByRole("link", { name: "Mark exercises" }),
    ).toHaveAttribute("href", "/patients/FXO-0042?tab=activity");
    expect(within(li).getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      "/patients/FXO-0042",
    );
  });

  it("TC-TRN-004-08 with nobody planned it says 'Nothing planned for today.'", async () => {
    request.mockImplementation(route([]));
    renderWithProviders(<TrainerToday />);
    expect(await screen.findByText("Nothing planned for today.")).toBeVisible();
  });

  it("TC-TRN-004-11 a failed load shows an error with Try again, then the rows", async () => {
    let first = true;
    request.mockImplementation(async (url: string) => {
      if (url === "/api/trainer/alerts") return { data: [] };
      if (first) {
        first = false;
        throw new AppError({ kind: "network", code: "network_error" });
      }
      return todayData([row()]);
    });
    renderWithProviders(<TrainerToday />);
    expect(
      await screen.findByText("We couldn't load today's patients."),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Anita Rao, 42, Female")).toBeVisible();
    expect(
      screen.queryByText("We couldn't load today's patients."),
    ).not.toBeInTheDocument();
  });

  it("TC-TRN-004-14 a patient with no age or gender on file shows just what exists, without a made-up text", async () => {
    request.mockImplementation(
      route([
        row({
          patientId: "A",
          name: "Dev Shah",
          age: null,
          sex: null,
          focus: null,
        }),
      ]),
    );
    renderWithProviders(<TrainerToday />);
    expect(await screen.findByText("Dev Shah")).toBeVisible();
    expect(screen.getByText("—")).toBeVisible();
  });
});
