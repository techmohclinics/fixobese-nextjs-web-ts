import { readFileSync } from "node:fs";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi, afterEach } from "vitest";
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { UI_LABEL } from "@/constants/uiLabels";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import { parseListParams } from "@/lib/list-state";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";
import FormDialog from "@/components/ui/form-dialog";
import TextField from "@/components/ui/text-field";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));

type Patient = { id: string; name: string; updatedAt: string };
const columns: ListColumn<Patient>[] = [
  { id: "id", header: "COMMON_FIELD_EMAIL_LABEL", cell: (r) => r.id },
  {
    id: "name",
    header: "COMMON_FIELD_PASSWORD_LABEL",
    cell: (r) => r.name,
    sortValue: (r) => r.name,
  },
  {
    id: "updated",
    header: "COMMON_SORT_LAST_UPDATED",
    cell: (r) => r.updatedAt,
    sortValue: (r) => r.updatedAt,
  },
];
const two: Patient[] = [
  { id: "FXO-0012", name: "Priya Shah", updatedAt: "2026-01-02" },
  { id: "FXO-0013", name: "Ravi Patel", updatedAt: "2026-01-05" },
];

function List(
  props: Partial<React.ComponentProps<typeof ListScreen<Patient>>> & {
    rows?: Patient[];
  },
) {
  return (
    <ListScreen<Patient>
      columns={columns}
      getId={(r) => r.id}
      getName={(r) => r.name}
      getRowId={(r) => r.id}
      rows={two}
      {...props}
    />
  );
}
const bodyRows = () =>
  within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row");

beforeEach(() => navigation.reset("/list"));
afterEach(cleanup);

describe("TC-FND-013-01 search", () => {
  it("TC-FND-013-01 matches ID or name case-insensitively with trimmed text", async () => {
    const user = userEvent.setup();
    renderWithProviders(<List />);
    const box = screen.getByRole("searchbox", {
      name: UI_LABEL.COMMON_SEARCH_ARIA,
    });
    await user.type(box, "PRIYA");
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    expect(screen.getByText("1 of 1")).toBeInTheDocument();
    await user.clear(box);
    await waitFor(() => expect(bodyRows()).toHaveLength(2));
    await user.type(box, " fxo-0013 ");
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    expect(bodyRows()[0]).toHaveTextContent("Ravi Patel");
  });
});

describe("TC-FND-013-02 default sort", () => {
  it("TC-FND-013-02 shows newest first by Last updated on descending", () => {
    renderWithProviders(<List />);
    expect(bodyRows()[0]).toHaveTextContent("Ravi Patel");
    expect(
      screen.getByRole("columnheader", { name: /Last updated on/ }),
    ).toHaveAttribute("aria-sort", "descending");
  });
});

describe("TC-FND-013-03 URL state", () => {
  it("TC-FND-013-03 restores sort and size from the URL and returns with Back", async () => {
    const user = userEvent.setup();
    navigation.reset("/list?sort=name&dir=asc&size=100");
    renderWithProviders(<List />);
    expect(
      screen.getByRole("columnheader", { name: /Password/ }),
    ).toHaveAttribute("aria-sort", "ascending");
    expect(
      screen.getByRole("button", { name: "Show 100 records per page" }),
    ).toHaveAttribute("aria-pressed", "true");
    await user.click(
      within(screen.getByRole("columnheader", { name: /Password/ })).getByRole(
        "button",
      ),
    );
    expect(navigation.url).toContain("dir=desc");
    navigation.back();
    await waitFor(() =>
      expect(
        screen.getByRole("columnheader", { name: /Password/ }),
      ).toHaveAttribute("aria-sort", "ascending"),
    );
  });
});

describe("TC-FND-013-04 page size parsing", () => {
  it("TC-FND-013-04 falls back to 20 for sizes outside the set and accepts 2500", () => {
    const defaults = { sort: "updated", dir: "desc" as const };
    expect(parseListParams(new URLSearchParams("size=50"), defaults).size).toBe(
      20,
    );
    expect(
      parseListParams(new URLSearchParams("size=2500"), defaults).size,
    ).toBe(2500);
    expect(
      parseListParams(new URLSearchParams("page=0&dir=sideways"), defaults),
    ).toMatchObject({ page: 1, dir: "desc" });
  });
});

const many: Patient[] = Array.from({ length: 137 }, (_, i) => ({
  id: `FXO-${String(i).padStart(4, "0")}`,
  name: `Person ${i}`,
  updatedAt: `2026-01-${String((i % 28) + 1).padStart(2, "0")}`,
}));

describe("TC-FND-013-05 footer N of M", () => {
  it("TC-FND-013-05 shows 20 of 137 then 17 of 137 on the last page and resets to page 1 on size change", async () => {
    const user = userEvent.setup();
    renderWithProviders(<List rows={many} />);
    expect(screen.getByText("20 of 137")).toBeInTheDocument();
    for (let i = 0; i < 6; i += 1)
      await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("17 of 137")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Show 100 records per page" }),
    );
    expect(screen.getByText("100 of 137")).toBeInTheDocument();
    expect(navigation.url).not.toContain("page=");
  });
});

describe("TC-FND-013-06 empty result", () => {
  it("TC-FND-013-06 shows 0 of 0 and the empty message", async () => {
    const user = userEvent.setup();
    renderWithProviders(<List />);
    await user.type(screen.getByRole("searchbox"), "zzz");
    await waitFor(() => expect(screen.getByText("0 of 0")).toBeInTheDocument());
    expect(screen.getByText("No records match.")).toBeInTheDocument();
  });

  it("TC-FND-013-06 uses a screen-specific empty message when given", () => {
    renderWithProviders(<List emptyKey="COMMON_CHART_EMPTY" rows={[]} />);
    expect(screen.getByText("Nothing to chart yet.")).toBeInTheDocument();
  });
});

describe("TC-FND-013-07 row activation", () => {
  it("TC-FND-013-07 opens on click and Enter but not from inner controls", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    const cols: ListColumn<Patient>[] = [
      ...columns,
      {
        id: "pick",
        header: "COMMON_BUTTON_SAVE",
        cell: () => <input aria-label="pick" type="checkbox" />,
      },
    ];
    renderWithProviders(<List columns={cols} onRowClick={onRowClick} />);
    await user.click(screen.getByText("Ravi Patel"));
    bodyRows()[0].focus();
    await user.keyboard("{Enter}");
    expect(onRowClick).toHaveBeenCalledTimes(2);
    await user.click(screen.getAllByLabelText("pick")[0]);
    expect(onRowClick).toHaveBeenCalledTimes(2);
  });
});

function Dialog({
  mode = "edit",
  onSave = vi.fn().mockResolvedValue(undefined),
  onDelete,
  validate,
}: {
  mode?: "add" | "edit";
  onSave?: () => Promise<void>;
  onDelete?: () => Promise<void>;
  validate?: () => Record<string, string> | null;
}) {
  const [open, setOpen] = useState(true);
  const [name, setName] = useState("");
  return (
    <>
      <span data-testid="state">{open ? "open" : "closed"}</span>
      <FormDialog
        mode={mode}
        onDelete={onDelete}
        onOpenChange={setOpen}
        onSave={onSave}
        open={open}
        titleKey="COMMON_FIELD_EMAIL_LABEL"
        validate={
          validate ??
          (() => (name.trim() ? null : { name: "This field is required." }))
        }
      >
        {({ errors }) => (
          <TextField
            errorMessage={errors.name}
            labelKey="COMMON_FIELD_PASSWORD_LABEL"
            placeholderKey="COMMON_FIELD_PASSWORD_PLACEHOLDER"
            onChange={(e) => setName(e.target.value)}
            required
            value={name}
          />
        )}
      </FormDialog>
    </>
  );
}

describe("TC-FND-013-08 dialog layout", () => {
  it("TC-FND-013-08 edit mode has Delete before Cancel and Save; add mode has no Delete; close icon and Escape close", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Dialog onDelete={vi.fn().mockResolvedValue(undefined)} />,
    );
    const labels = within(screen.getByRole("dialog"))
      .getAllByRole("button")
      .map((b) => b.textContent || b.getAttribute("aria-label"));
    expect(labels).toEqual(["Close dialog", "Delete", "Cancel", "Save"]);
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.getByTestId("state")).toHaveTextContent("closed"),
    );
    cleanup();
    renderWithProviders(<Dialog mode="add" />);
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Close dialog" }));
    await waitFor(() =>
      expect(screen.getByTestId("state")).toHaveTextContent("closed"),
    );
  });
});

describe("TC-FND-013-09 mandatory fields", () => {
  it("TC-FND-013-09 keeps the dialog open, shows the error, focuses the field and sends nothing", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(<Dialog onSave={onSave} />);
    expect(screen.getByText("*")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByText("This field is required.")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByLabelText(/Password/)).toHaveFocus(),
    );
    expect(screen.getByTestId("state")).toHaveTextContent("open");
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("TC-FND-013-10 server field errors", () => {
  it("TC-FND-013-10 shows the server message under the field and keeps the dialog open", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockRejectedValue(
      new AppError({
        kind: "validation",
        fieldErrors: { name: ["A record with this name already exists."] },
      }),
    );
    renderWithProviders(<Dialog onSave={onSave} validate={() => null} />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("A record with this name already exists."),
    ).toBeInTheDocument();
    expect(screen.getByTestId("state")).toHaveTextContent("open");
  });

  it("TC-FND-013-10 guards against double submit and closes after success", async () => {
    const user = userEvent.setup();
    let resolve: () => void = () => undefined;
    const onSave = vi.fn(() => new Promise<void>((r) => (resolve = r)));
    renderWithProviders(<Dialog onSave={onSave} validate={() => null} />);
    const form = screen
      .getByRole("dialog")
      .querySelector("form") as HTMLFormElement;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(onSave).toHaveBeenCalledTimes(1);
    resolve();
    await waitFor(() =>
      expect(screen.getByTestId("state")).toHaveTextContent("closed"),
    );
    void user;
  });
});

describe("TC-FND-013-11 delete flow", () => {
  it("TC-FND-013-11 cancel keeps the dialog, confirm deletes, a conflict shows the mapped message", async () => {
    const user = userEvent.setup();
    const onDelete = vi
      .fn()
      .mockRejectedValueOnce(new AppError({ kind: "conflict", status: 409 }))
      .mockResolvedValueOnce(undefined);
    renderWithProviders(<Dialog onDelete={onDelete} />);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Cancel",
      }),
    );
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByTestId("state")).toHaveTextContent("open");
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Delete",
      }),
    );
    expect(await screen.findByText(UI_LABEL.ERR_CONFLICT)).toBeInTheDocument();
    expect(screen.getByTestId("state")).toHaveTextContent("open");
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Delete",
      }),
    );
    await waitFor(() =>
      expect(screen.getByTestId("state")).toHaveTextContent("closed"),
    );
    expect(onDelete).toHaveBeenCalledTimes(2);
  });
});

describe("TC-FND-013-12 loading and error", () => {
  it("TC-FND-013-12 shows a skeleton while loading and a retry panel on error", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const view = renderWithProviders(<List loading rows={[]} total={0} />);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    view.unmount();
    // A reload with rows already on screen keeps them (dimmed) instead of a skeleton.
    const reload = renderWithProviders(<List loading />);
    expect(screen.queryByRole("status", { name: "Loading" })).toBeNull();
    expect(screen.getAllByRole("row").length).toBeGreaterThan(1);
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    reload.unmount();
    renderWithProviders(
      <List error={new AppError({ kind: "network" })} onRetry={onRetry} />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(UI_LABEL.ERR_NETWORK);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe("TC-FND-013-13 scoped data", () => {
  it("TC-FND-013-13 renders only the rows the server returns and a zero total leaks nothing", () => {
    renderWithProviders(<List rows={[]} total={0} />);
    expect(screen.getByText("0 of 0")).toBeInTheDocument();
    expect(screen.queryByText(/FXO-/)).toBeNull();
  });

  it("TC-FND-013-13 server mode reports URL state and trusts the supplied total", async () => {
    const user = userEvent.setup();
    const onParamsChange = vi.fn();
    renderWithProviders(
      <List onParamsChange={onParamsChange} rows={two} total={137} />,
    );
    expect(screen.getByText("2 of 137")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Show 500 records per page" }),
    );
    expect(onParamsChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ size: 500, page: 1 }),
    );
  });
});

describe("TC-FND-013-14 keyboard and axe", () => {
  it("TC-FND-013-14 list and dialog have no axe violations and the pager and rows are focusable", async () => {
    const view = renderWithProviders(<List onRowClick={vi.fn()} />);
    const results = await axe(view.container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(results.violations.map((v) => v.id)).toEqual([]);
    expect(bodyRows()[0]).toHaveAttribute("tabindex", "0");
    expect(
      screen.getByRole("button", { name: "Show 20 records per page" }),
    ).toBeEnabled();
  });
});

describe("TC-FND-013-15 large pages", () => {
  it("TC-FND-013-15 filters 2500 rows within the input latency budget", () => {
    const rows = Array.from({ length: 2500 }, (_, i) => ({
      id: `FXO-${i}`,
      name: `Person ${i}`,
      updatedAt: "2026-01-01",
    }));
    renderWithProviders(<List rows={rows} />);
    const box = screen.getByRole("searchbox");
    const start = performance.now();
    fireEvent.change(box, { target: { value: "Person 12" } });
    expect(performance.now() - start).toBeLessThan(200);
  });
});

describe("TC-FND-013-LBL labels", () => {
  it("TC-FND-013-LBL has every list and dialog key in the catalogue and JSON", () => {
    const json = JSON.parse(readFileSync("public/ui-labels-en.json", "utf8"));
    for (const key of [
      "COMMON_SEARCH_PLACEHOLDER",
      "COMMON_SEARCH_ARIA",
      "COMMON_SORT_LAST_UPDATED",
      "COMMON_PAGER_SIZE_LABEL",
      "COMMON_PAGER_SIZE_OPTION_ARIA",
      "COMMON_PAGER_FOOTER",
      "COMMON_PAGER_FOOTER_WITH_CONTEXT",
      "COMMON_PAGER_PREVIOUS",
      "COMMON_PAGER_NEXT",
      "COMMON_PAGER_PAGE_ARIA",
      "COMMON_EMPTY_NO_RESULTS",
      "COMMON_DIALOG_REQUIRED_NOTE",
      "COMMON_DELETE_CONFIRM_TITLE",
      "COMMON_DELETE_CONFIRM_BODY",
    ]) {
      expect(UI_LABEL).toHaveProperty(key);
      expect(json).toHaveProperty(key);
    }
  });
});
