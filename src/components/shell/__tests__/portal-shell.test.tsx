import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { UI_LABEL } from "@/constants/uiLabels";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import PortalShell, { type ShellUser } from "@/components/shell/portal-shell";
import { RouteError, RouteLoading } from "@/components/shell/route-states";
import { getNavigation } from "@/nav";
import { buildBreadcrumb, initialsOf } from "@/lib/portal-nav";
import { PORTAL_ROLES } from "@/lib/portal-role";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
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

const clinics = [
  { name: "Clinic A", city: "Surat" },
  { name: "Clinic B", city: "Ahmedabad" },
];
const priya: ShellUser = {
  name: "Priya Shah",
  role: "dietitian",
  clinics,
  clinicOpen: true,
};
const shell = (
  user: ShellUser,
  extra: Partial<React.ComponentProps<typeof PortalShell>> = {},
) =>
  renderWithProviders(
    <PortalShell onLogout={vi.fn()} user={user} {...extra}>
      <p>content</p>
    </PortalShell>,
  );
const sidebar = () =>
  screen.getAllByRole("navigation", { name: "Main navigation" })[0];

beforeEach(() => navigation.reset("/home"));
afterEach(cleanup);

describe("TC-FND-006-01 dietitian shell", () => {
  it("TC-FND-006-01 shows the profile card, clinics, the exact menu and Log out", () => {
    shell(priya);
    expect(screen.getAllByText("Priya Shah").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Dietitian").length).toBeGreaterThan(0);
    expect(screen.getByText("clinic open")).toBeInTheDocument();
    expect(screen.getByText("Clinic A · Surat")).toBeInTheDocument();
    expect(screen.getByText("Clinic B · Ahmedabad")).toBeInTheDocument();
    const links = within(sidebar())
      .getAllByRole("link")
      .map((a) => a.textContent);
    expect(links).toEqual([
      "Diet tracking",
      "My patients",
      "Consultations",
      "Macro targets",
      "Diet plans",
      "Diet templates",
    ]);
    expect(within(sidebar()).getByText("Nutrition").closest("a")).toBeNull();
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
  });
});

describe("TC-FND-006-02 other roles", () => {
  it("TC-FND-006-02 matches the table per role with no other role's items", () => {
    navigation.reset("/home");
    shell({ name: "Dr Rao", role: "endocrinologist", clinics });
    expect(
      within(sidebar())
        .getAllByRole("link")
        .map((a) => a.textContent),
    ).toEqual([
      "My patients",
      "Consultations",
      "Prescribe & titrate",
      "Wellbeing flags",
      "Referrals",
      "Medications",
      "Dosage forms",
      "Prescription dosage",
      "Prescription duration",
      "Lab tests",
    ]);
    expect(screen.getAllByText("Endocrinologist").length).toBeGreaterThan(0);
    expect(screen.queryByText("Diet plans")).toBeNull();
    cleanup();
    navigation.reset("/home");
    shell({ name: "Asha", role: "personal_trainer", clinics: [] });
    expect(
      within(sidebar())
        .getAllByRole("link")
        .map((a) => a.textContent),
    ).toEqual([
      "Today",
      "My patients",
      "Plan builder",
      "Exercise library",
      "Weekly availability",
      "Session dates",
    ]);
    expect(screen.getAllByText("Personal trainer").length).toBeGreaterThan(0);
  });

  it("TC-FND-006-02 two roles share a URL only for the pages they really share", () => {
    const shared = new Set(["/home", "/patients", "/consultations"]);
    for (const role of PORTAL_ROLES) {
      for (const other of PORTAL_ROLES.filter((r) => r !== role)) {
        const mine = new Set(getNavigation(role).map((i) => i.href));
        for (const item of getNavigation(other))
          if (mine.has(item.href)) expect(shared.has(item.href)).toBe(true);
      }
    }
  });
});

describe("TC-FND-006-03 active item", () => {
  it("TC-FND-006-03 keeps My patients current on patient details and marks only one item", () => {
    navigation.reset("/patients/FXO-0012");
    shell(priya);
    const current = within(sidebar())
      .getAllByRole("link")
      .filter((a) => a.getAttribute("aria-current") === "page");
    expect(current.map((a) => a.textContent)).toEqual(["My patients"]);
  });

  it("TC-FND-006-03 highlights a nested route's item", () => {
    navigation.reset("/macro-targets/edit");
    shell(priya);
    expect(
      within(sidebar()).getByRole("link", { name: "Macro targets" }),
    ).toHaveAttribute("aria-current", "page");
  });
});

describe("TC-FND-006-04 small screens", () => {
  it("TC-FND-006-04 hides the sidebar below lg, opens a drawer from a 44 px icon and Escape returns focus", async () => {
    const user = userEvent.setup();
    const view = shell(priya);
    expect(view.container.querySelector("aside")?.className).toMatch(
      /hidden .*lg:block/,
    );
    const icon = screen.getByRole("button", { name: "Open menu" });
    expect(icon).toHaveClass("size-11", "lg:hidden");
    await user.click(icon);
    const drawer = screen.getByRole("dialog");
    expect(
      within(drawer).getByRole("link", { name: "Macro targets" }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(icon).toHaveFocus();
  });

  it("TC-FND-006-04 closes the drawer on navigation", async () => {
    const user = userEvent.setup();
    shell(priya);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("link", {
        name: "Diet plans",
      }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("TC-FND-006-05 breadcrumb", () => {
  it("TC-FND-006-05 builds 'Group / Screen' and just the name for a home screen", () => {
    const text = (role: "dietitian" | "endocrinologist", path: string) => {
      const crumb = buildBreadcrumb(getNavigation(role), path)!;
      return crumb.groupKey
        ? `${UI_LABEL[crumb.groupKey as keyof typeof UI_LABEL]} / ${UI_LABEL[crumb.screenKey as keyof typeof UI_LABEL]}`
        : UI_LABEL[crumb.screenKey as keyof typeof UI_LABEL];
    };
    expect(text("dietitian", "/macro-targets")).toBe(
      "Nutrition / Macro targets",
    );
    expect(text("endocrinologist", "/prescribe")).toBe(
      "Clinical / Prescribe & titrate",
    );
    expect(text("dietitian", "/home")).toBe("Diet tracking");
    expect(
      buildBreadcrumb(getNavigation("dietitian"), "/elsewhere"),
    ).toBeNull();
  });

  it("TC-FND-006-05 renders it in the top bar", () => {
    navigation.reset("/macro-targets");
    shell(priya);
    expect(
      within(screen.getByRole("navigation", { name: "Breadcrumb" })).getByText(
        "Nutrition / Macro targets",
      ),
    ).toBeInTheDocument();
  });
});

describe("TC-FND-006-06 bell", () => {
  it("TC-FND-006-06 shows the dot and unread label only when there are unread items", () => {
    const view = shell(priya, { unreadCount: 2 });
    expect(screen.getByTestId("bell-dot")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Notifications, you have unread items",
      }),
    ).toBeInTheDocument();
    view.unmount();
    shell(priya, { unreadCount: 0 });
    expect(screen.queryByTestId("bell-dot")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Notifications" }),
    ).toBeInTheDocument();
  });
});

describe("TC-FND-006-07 initials", () => {
  it("TC-FND-006-07 uses first and last initials and falls back to an icon", () => {
    expect(
      ["Priya Shah", "Priya", "  ", "Ravi Kumar Patel"].map(initialsOf),
    ).toEqual(["PS", "P", "", "RP"]);
    shell({ ...priya, name: "  " });
    expect(screen.getByRole("img", { name: "Account:" })).toBeInTheDocument();
    cleanup();
    shell(priya);
    const avatar = screen.getByRole("img", { name: "Account: Priya Shah" });
    expect(avatar).toHaveTextContent("PS");
  });
});

describe("TC-FND-006-08 route states", () => {
  it("TC-FND-006-08 renders loading and the error state with Try again inside the shell", async () => {
    const user = userEvent.setup();
    const reset = vi.fn();
    renderWithProviders(
      <PortalShell onLogout={vi.fn()} user={priya}>
        <RouteError reset={reset} />
      </PortalShell>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(UI_LABEL.ERR_SERVER);
    expect(sidebar()).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalled();
    cleanup();
    renderWithProviders(<RouteLoading />);
    expect(
      screen.getByRole("status", { name: "Loading page" }),
    ).toBeInTheDocument();
  });
});

describe("TC-FND-006-10 unknown clinic status", () => {
  it("TC-FND-006-10 shows no open/closed text when the status is unknown and closed text when closed", () => {
    const view = shell({ ...priya, clinicOpen: null });
    expect(screen.queryByText(/clinic (open|closed)/)).toBeNull();
    expect(sidebar()).toBeInTheDocument();
    view.unmount();
    shell({ ...priya, clinicOpen: false });
    expect(screen.getByText("clinic closed")).toBeInTheDocument();
  });
});

describe("TC-FND-006-12 clinic switcher", () => {
  it("TC-FND-006-12 lets staff with several clinics pick one and remembers it", async () => {
    const user = userEvent.setup();
    window.localStorage.clear();
    const onClinicChange = vi.fn();
    shell(priya, { onClinicChange });
    const select = screen.getAllByRole("combobox", {
      name: "Active clinic",
    })[0];
    await user.selectOptions(select, "1");
    expect(onClinicChange).toHaveBeenCalledWith(1);
    expect(window.localStorage.getItem("fixobese-active-clinic")).toBe("1");
    expect(select).toHaveValue("1");
    window.localStorage.clear();
  });

  it("TC-FND-006-12 shows a plain row, not a select, for one clinic", () => {
    shell({ ...priya, clinics: [clinics[0]] });
    expect(
      screen.queryByRole("combobox", { name: "Active clinic" }),
    ).toBeNull();
    expect(screen.getByText("Clinic A · Surat")).toBeInTheDocument();
  });
});

describe("TC-FND-006-11 keyboard and axe", () => {
  it("TC-FND-006-11 tabs skip link -> sidebar -> top bar and has no axe violations", async () => {
    const user = userEvent.setup();
    const view = shell(priya, { unreadCount: 1 });
    const results = await axe(view.container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(results.violations.map((v) => v.id)).toEqual([]);
    await user.tab();
    expect(
      screen.getByRole("link", { name: "Skip to main content" }),
    ).toHaveFocus();
    await user.tab();
    expect(
      screen.getAllByRole("combobox", { name: "Active clinic" })[0],
    ).toHaveFocus();
    await user.tab();
    expect(within(sidebar()).getAllByRole("link")[0]).toHaveFocus();
    const order = Array.from(
      view.container.querySelectorAll("a[href],button,main"),
    );
    const idx = (el: Element) => order.indexOf(el);
    expect(idx(sidebar().querySelector("a")!)).toBeLessThan(
      idx(screen.getByRole("button", { name: "Open menu" })),
    );
    expect(idx(screen.getByRole("button", { name: "Open menu" }))).toBeLessThan(
      idx(view.container.querySelector("main")!),
    );
  });

  it("TC-FND-006-11 moves focus to the content region on route change but not on first load", async () => {
    shell(priya);
    const main = screen.getByRole("main");
    expect(main).not.toHaveFocus();
    act(() => navigation.reset("/diet-plans"));
    await waitFor(() => expect(main).toHaveFocus());
  });
});

describe("TC-FND-006-LBL labels", () => {
  it("TC-FND-006-LBL has every SHELL_ key from the task in the catalogue and JSON", () => {
    const json = JSON.parse(readFileSync("public/ui-labels-en.json", "utf8"));
    const shellKeys = Object.keys(UI_LABEL).filter((k) =>
      k.startsWith("SHELL_"),
    );
    expect(shellKeys.length).toBeGreaterThanOrEqual(37);
    for (const key of shellKeys) expect(json).toHaveProperty(key);
    for (const role of PORTAL_ROLES) {
      for (const item of getNavigation(role))
        expect(UI_LABEL).toHaveProperty(item.labelKey);
    }
  });
});
