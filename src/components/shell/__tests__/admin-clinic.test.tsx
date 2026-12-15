import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import PortalShell, { type ShellUser } from "@/components/shell/portal-shell";
import PortalFrame from "@/components/shell/portal-frame";
import { useClinicContext } from "@/components/shell/clinic-context";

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
  apiRequest: (...a: unknown[]) => request(...a),
}));
vi.mock("@/lib/notifications-client", () => ({
  notificationsApi: {
    list: async () => ({ items: [], hasMore: false }),
    markRead: async () => undefined,
  },
}));

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  cleanup();
  navigation.reset("/admin");
  vi.clearAllMocks();
});

const SUR = { id: "SUR", name: "Surat", isLive: true };
const AMD = { id: "AMD", name: "Ahmedabad", isLive: false };
const user = (clinics = [SUR], kind: "mine" | "all" = "mine"): ShellUser => ({
  name: "Riya Shah",
  role: "admin",
  clinics: clinics.map((c) => ({ name: c.name, city: "" })),
  clinicScope: { kind, clinics },
});
function Probe() {
  const { clinicId, noClinic } = useClinicContext();
  return <p>{`clinic=${clinicId ?? "none"} noClinic=${noClinic}`}</p>;
}
const shell = (u: ShellUser) =>
  renderWithProviders(
    <PortalShell onLogout={() => undefined} user={u}>
      <Probe />
    </PortalShell>,
  );

describe("ADM-006 clinic context in the Admin shell", () => {
  it("TC-ADM-006-01 one clinic: the name shows without a selector and is the context", () => {
    shell(user([SUR]));
    expect(
      screen.queryByRole("combobox", { name: "Choose clinic" }),
    ).toBeNull();
    expect(screen.getAllByText("Surat").length).toBeGreaterThan(0);
    expect(screen.getByText("clinic=SUR noClinic=false")).toBeVisible();
  });

  it("TC-ADM-006-02 several clinics: a selector with All my clinics, defaulting to the first", () => {
    shell(user([SUR, AMD]));
    const select = screen.getAllByRole("combobox", {
      name: "Choose clinic",
    })[0];
    expect(select).toHaveValue("SUR");
    expect(
      [...(select as HTMLSelectElement).options].map((o) => o.text),
    ).toEqual(["All my clinics", "Surat", "Ahmedabad · Not live"]);
  });

  it("TC-ADM-006-04 a clinic that is not live says so, also when it is the only one", () => {
    shell(user([AMD]));
    expect(screen.getAllByText("Not live").length).toBeGreaterThan(0);
  });

  it("TC-ADM-006-05 picking a clinic sets the clinic argument and is remembered", async () => {
    const u = userEvent.setup();
    shell(user([SUR, AMD]));
    await u.selectOptions(
      screen.getAllByRole("combobox", { name: "Choose clinic" })[0],
      "AMD",
    );
    expect(screen.getByText("clinic=AMD noClinic=false")).toBeVisible();
    expect(window.localStorage.getItem("fixobese-clinic-context")).toBe("AMD");
    await u.selectOptions(
      screen.getAllByRole("combobox", { name: "Choose clinic" })[0],
      "*",
    );
    expect(screen.getByText("clinic=none noClinic=false")).toBeVisible();
    cleanup();
    window.localStorage.setItem("fixobese-clinic-context", "AMD");
    shell(user([SUR, AMD]));
    expect(screen.getByText("clinic=AMD noClinic=false")).toBeVisible();
  });

  it("TC-ADM-006-06 no linked clinic: the message shows and the screen is not rendered", () => {
    shell(user([]));
    expect(
      screen.getByText(
        "No clinic is linked to your account. Ask your Super-admin.",
      ),
    ).toBeVisible();
    expect(screen.queryByText(/clinic=/)).toBeNull();
  });

  it("TC-ADM-006-07 a stored clinic that is no longer allowed falls back to the default", () => {
    window.localStorage.setItem("fixobese-clinic-context", "XYZ");
    shell(user([SUR, AMD]));
    expect(screen.getByText("clinic=SUR noClinic=false")).toBeVisible();
  });

  it("TC-ADM-006-03 a Super-admin gets every clinic from the ERP plus All clinics", async () => {
    const five = ["SUR", "AMD", "VAD", "RAJ", "PUN"].map((id) => ({
      id,
      name: id,
      isLive: true,
    }));
    request.mockResolvedValue({ data: { clinics: five } });
    renderWithProviders(
      <PortalFrame user={user([SUR], "all")}>
        <Probe />
      </PortalFrame>,
    );
    await waitFor(() =>
      expect(
        [
          ...(
            screen.getAllByRole("combobox", {
              name: "Choose clinic",
            })[0] as HTMLSelectElement
          ).options,
        ].map((o) => o.text),
      ).toEqual(["All clinics", "SUR", "AMD", "VAD", "RAJ", "PUN"]),
    );
    expect(request).toHaveBeenCalledWith("/api/clinics");
    expect(screen.getByText("clinic=none noClinic=false")).toBeVisible();
  });
});
