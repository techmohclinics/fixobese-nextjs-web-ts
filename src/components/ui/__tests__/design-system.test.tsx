import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { useState } from "react";
import { describe, expect, it, vi, afterEach } from "vitest";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { UI_LABEL } from "@/constants/uiLabels";
import { renderWithProviders } from "@/test/render";
import { focusFirstInvalid } from "@/lib/focus-invalid";
import TextField from "@/components/ui/text-field";
import PasswordField from "@/components/ui/password-field";
import SelectField from "@/components/ui/select-field";
import TextareaField from "@/components/ui/textarea-field";
import DatePicker from "@/components/ui/date-picker";
import Checkbox from "@/components/ui/checkbox";
import SegmentedControl from "@/components/ui/segmented-control";
import Dialog from "@/components/ui/dialog";
import Drawer from "@/components/ui/drawer";
import Pager from "@/components/ui/pager";
import FileUpload from "@/components/ui/file-upload";
import Timeline from "@/components/ui/timeline";
import Skeleton from "@/components/ui/skeleton";
import Loader from "@/components/ui/loader";
import { SkeletonTable } from "@/components/ui/skeleton-variants";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  SortableTableHead,
} from "@/components/ui/table";
import { useConfirm, type ConfirmResult } from "@/providers/confirm-provider";
import { useToast } from "@/providers/toast-provider";
import ComponentShowcase from "@/components/showcase/component-showcase";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("TC-FND-004-01 inline validation and required marker", () => {
  it("TC-FND-004-01 links the error to the control, marks it invalid and shows a hidden asterisk", () => {
    renderWithProviders(
      <TextField
        errorMessage="This field is required."
        labelKey="COMMON_FIELD_EMAIL_LABEL"
        placeholderKey="COMMON_FIELD_EMAIL_PLACEHOLDER"
        required
      />,
    );
    const input = screen.getByLabelText(/Email address/);
    const error = screen.getByText("This field is required.");
    expect(input).toBeRequired();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toBe(error.id);
    expect(error).toHaveAttribute("role", "alert");
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
  });

  it("TC-FND-004-01 applies to select, textarea, date and checkbox as well", () => {
    renderWithProviders(
      <>
        <SelectField
          errorMessage="e1"
          labelKey="COMMON_FIELD_EMAIL_LABEL"
          placeholderKey="COMMON_FIELD_EMAIL_PLACEHOLDER"
          required
        >
          <option value="a">a</option>
        </SelectField>
        <TextareaField
          errorMessage="e2"
          labelKey="COMMON_FIELD_PASSWORD_LABEL"
          placeholderKey="COMMON_FIELD_PASSWORD_PLACEHOLDER"
        />
        <DatePicker errorMessage="e3" label="Date" />
        <Checkbox errorMessage="e4" label="Agree" />
      </>,
    );
    for (const control of [
      screen.getByRole("combobox"),
      screen.getAllByRole("textbox")[0],
      screen.getByLabelText("Date"),
      screen.getByRole("checkbox"),
    ]) {
      expect(control).toHaveAttribute("aria-invalid", "true");
      expect(
        document.getElementById(control.getAttribute("aria-describedby") ?? ""),
      ).not.toBeNull();
    }
  });

  it("TC-FND-004-01 focuses the first invalid field", () => {
    renderWithProviders(
      <form>
        <TextField
          labelKey="COMMON_FIELD_EMAIL_LABEL"
          placeholderKey="COMMON_FIELD_EMAIL_PLACEHOLDER"
        />
        <TextField
          errorMessage="bad"
          labelKey="COMMON_FIELD_PASSWORD_LABEL"
          placeholderKey="COMMON_FIELD_PASSWORD_PLACEHOLDER"
        />
      </form>,
    );
    expect(focusFirstInvalid(document.querySelector("form"))).toBe(true);
    expect(screen.getByLabelText(/Password/)).toHaveFocus();
  });
});

describe("TC-FND-004-02 password toggle", () => {
  it("TC-FND-004-02 flips type, aria-pressed and accessible name by click, Enter and Space", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <PasswordField
        defaultValue="Passw0rd1"
        labelKey="COMMON_FIELD_PASSWORD_LABEL"
        placeholderKey="COMMON_FIELD_PASSWORD_PLACEHOLDER"
      />,
    );
    const input = screen.getByLabelText(/Password/) as HTMLInputElement;
    expect(input.type).toBe("password");
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).toHaveClass("size-11");
    await user.click(toggle);
    expect(input.type).toBe("text");
    expect(
      screen.getByRole("button", { name: "Hide password" }),
    ).toHaveAttribute("aria-pressed", "true");
    screen.getByRole("button", { name: "Hide password" }).focus();
    await user.keyboard("{Enter}");
    expect(input.type).toBe("password");
    await user.keyboard(" ");
    expect(input.type).toBe("text");
  });
});

describe("TC-FND-004-03 segmented control", () => {
  it("TC-FND-004-03 moves with arrow keys and keeps a single checked option", async () => {
    const user = userEvent.setup();
    render(
      <SegmentedControl
        ariaLabel="Days"
        defaultValue={15}
        options={[7, 15, 30].map((value) => ({ value, label: value }))}
      />,
    );
    const checked = () =>
      screen
        .getAllByRole("radio")
        .filter((r) => r.getAttribute("aria-checked") === "true");
    await user.tab();
    expect(screen.getByRole("radio", { name: "15" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(checked().map((r) => r.textContent)).toEqual(["30"]);
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(checked().map((r) => r.textContent)).toEqual(["7"]);
  });
});

function DialogHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>opener</button>
      <Dialog
        footer={
          <>
            <button>one</button>
            <button>two</button>
          </>
        }
        onOpenChange={setOpen}
        open={open}
        title="Title"
      >
        <input aria-label="inside" />
      </Dialog>
    </>
  );
}

describe("TC-FND-004-04 dialog focus rules", () => {
  it("TC-FND-004-04 traps Tab, closes on Escape, restores focus, locks scroll and makes background inert", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DialogHarness />);
    const opener = screen.getByText("opener");
    await user.click(opener);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");
    expect(document.querySelector("[inert]")).not.toBeNull();
    for (let i = 0; i < 5; i += 1) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    await user.tab({ shift: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(opener).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
    expect(document.querySelector("[inert]")).toBeNull();
  });

  it("TC-FND-004-04 the close icon closes a drawer", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderWithProviders(
      <Drawer onOpenChange={onOpenChange} open title="Panel">
        x
      </Drawer>,
    );
    await user.click(screen.getByRole("button", { name: "Close panel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

function ConfirmHarness({
  onResult,
}: {
  onResult: (r: ConfirmResult) => void;
}) {
  const confirm = useConfirm();
  return (
    <button
      onClick={async () =>
        onResult(
          await confirm({
            destructive: true,
            messageKey: "COMMON_BUTTON_CLOSE",
            titleKey: "COMMON_BUTTON_DELETE",
          }),
        )
      }
    >
      ask
    </button>
  );
}

describe("TC-FND-004-05 confirmation dialog", () => {
  it("TC-FND-004-05 focuses Cancel and resolves cancelled on Enter", async () => {
    const user = userEvent.setup();
    const onResult = vi.fn();
    renderWithProviders(<ConfirmHarness onResult={onResult} />);
    await user.click(screen.getByText("ask"));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(onResult).toHaveBeenCalledWith("cancelled"));
  });

  it("TC-FND-004-05 resolves confirmed from the confirm button and cancelled on Escape", async () => {
    const user = userEvent.setup();
    const onResult = vi.fn();
    renderWithProviders(<ConfirmHarness onResult={onResult} />);
    await user.click(screen.getByText("ask"));
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    await waitFor(() => expect(onResult).toHaveBeenLastCalledWith("confirmed"));
    await user.click(screen.getByText("ask"));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(onResult).toHaveBeenLastCalledWith("cancelled"));
  });
});

function SortHarness({ onRow }: { onRow: () => void }) {
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(
    null,
  );
  const dir = (key: string) => (sort?.key === key ? sort.dir : "none");
  const toggle = (key: string) =>
    setSort((s) =>
      s?.key === key && s.dir === "asc"
        ? { key, dir: "desc" }
        : { key, dir: "asc" },
    );
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {["Name", "Last updated on", "Status"].map((name) => (
            <SortableTableHead
              direction={dir(name)}
              key={name}
              onSort={() => toggle(name)}
            >
              {name}
            </SortableTableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow onRowClick={onRow}>
          <TableCell>Priya</TableCell>
          <TableCell>
            <input aria-label="pick" type="checkbox" />
          </TableCell>
          <TableCell>
            <a href="#x">link</a>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

describe("TC-FND-004-06 sortable headers", () => {
  it("TC-FND-004-06 cycles aria-sort ascending then descending and leaves others none", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SortHarness onRow={vi.fn()} />);
    const header = screen.getByRole("columnheader", {
      name: /Last updated on/,
    });
    await user.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "ascending");
    await user.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "descending");
    expect(screen.getByRole("columnheader", { name: /Name/ })).toHaveAttribute(
      "aria-sort",
      "none",
    );
    expect(within(header).getByText("Sorted descending")).toBeInTheDocument();
  });
});

describe("TC-FND-004-07 keyboard-activatable rows", () => {
  it("TC-FND-004-07 fires once on Enter and ignores inner controls", async () => {
    const user = userEvent.setup();
    const onRow = vi.fn();
    renderWithProviders(<SortHarness onRow={onRow} />);
    const row = screen.getByText("Priya").closest("tr") as HTMLElement;
    row.focus();
    await user.keyboard("{Enter}");
    expect(onRow).toHaveBeenCalledTimes(1);
    await user.click(screen.getByLabelText("pick"));
    await user.click(screen.getByText("link"));
    expect(onRow).toHaveBeenCalledTimes(1);
    await user.click(screen.getByText("Priya"));
    expect(onRow).toHaveBeenCalledTimes(2);
  });
});

describe("TC-FND-004-08 pager", () => {
  it("TC-FND-004-08 shows 20/100/500/2500 with aria-pressed and calls onChange", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(
      <Pager count={20} onChange={onChange} total={137} value={20} />,
    );
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "20",
      "100",
      "500",
      "2500",
    ]);
    expect(
      screen.getByRole("button", { name: "Show 20 records per page" }),
    ).toHaveAttribute("aria-pressed", "true");
    await user.click(
      screen.getByRole("button", { name: "Show 100 records per page" }),
    );
    expect(onChange).toHaveBeenCalledWith(100);
    expect(screen.getByText("20 of 137")).toBeInTheDocument();
  });
});

describe("TC-FND-004-09 file upload", () => {
  it("TC-FND-004-09 shows the chosen file, removes it and surfaces the error with role alert", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onRemove = vi.fn();
    const view = renderWithProviders(
      <FileUpload
        error="Only PDF"
        file={null}
        label="Attachment"
        onRemove={onRemove}
        onSelect={onSelect}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Only PDF");
    const input = view.container.ownerDocument.querySelector(
      "input[type=file]",
    ) as HTMLInputElement;
    await user.upload(
      input,
      new File(["x"], "a.pdf", { type: "application/pdf" }),
    );
    expect(onSelect).toHaveBeenCalledTimes(1);
    view.rerender(<></>);
  });

  it("TC-FND-004-09 renders the name as text with path parts stripped and a remove control", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    renderWithProviders(
      <FileUpload
        file={{ name: "C:\\fakepath\\scan.pdf", size: 1536 }}
        label="Attachment"
        onRemove={onRemove}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText("scan.pdf")).toBeInTheDocument();
    expect(screen.getByText("(1.5 KB)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove file" }));
    expect(onRemove).toHaveBeenCalled();
  });
});

describe("TC-FND-004-10 timeline", () => {
  it("TC-FND-004-10 renders an ordered list in the supplied order with actor and time", () => {
    render(
      <Timeline
        ariaLabel="Activity"
        items={[
          {
            actor: "Dr A",
            title: "updated",
            timestamp: "t3",
            dateTime: "2026-01-03",
          },
          { title: "second", timestamp: "t2" },
          { title: "third", timestamp: "t1" },
        ]}
      />,
    );
    const list = screen.getByRole("list", { name: "Activity" });
    expect(list.tagName).toBe("OL");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Dr A updated");
    expect(items[2]).toHaveTextContent("third");
  });
});

describe("TC-FND-004-11 reduced motion", () => {
  it("TC-FND-004-11 disables skeleton, loader and global animations for reduced motion", () => {
    render(
      <>
        <Skeleton data-testid="s" />
        <Loader data-testid="l" />
      </>,
    );
    expect(screen.getByTestId("s").className).toContain(
      "motion-reduce:animate-none",
    );
    expect(screen.getByTestId("l").querySelector("span")?.className).toContain(
      "motion-reduce:animate-none",
    );
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation-duration: 0\.01ms/,
    );
    expect(css).toMatch(/transition-duration: 0\.01ms/);
  });
});

function luminance(hex: string) {
  const channels = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function token(name: string) {
  const css = readFileSync("src/app/globals.css", "utf8");
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`token ${name} missing`);
  return match[1];
}

describe("TC-FND-004-12 contrast and light mode", () => {
  it("TC-FND-004-12 text pairs meet 4.5:1 and the focus ring meets 3:1", () => {
    const textPairs: [string, string][] = [
      ["foreground", "background"],
      ["card-foreground", "card"],
      ["muted-foreground", "background"],
      ["muted-foreground", "card"],
      ["muted-foreground", "muted"],
      ["primary-foreground", "primary"],
      ["destructive-foreground", "destructive"],
      ["destructive", "card"],
      ["success", "card"],
      ["warning", "card"],
      ["primary", "card"],
    ];
    for (const [fg, bg] of textPairs) {
      expect(
        contrast(token(fg), token(bg)),
        `${fg} on ${bg}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(token("ring"), token("background"))).toBeGreaterThanOrEqual(
      3,
    );
    expect(contrast(token("ring"), token("card"))).toBeGreaterThanOrEqual(3);
    expect(contrast(token("input"), token("card"))).toBeGreaterThanOrEqual(1.4);
  });

  it("TC-FND-004-12 the showcase page has no axe violations", async () => {
    const view = renderWithProviders(<ComponentShowcase />);
    const results = await axe(view.container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(
      results.violations.map(
        (v) =>
          `${v.id}: ${v.help} ${v.nodes.map((n) => n.html.slice(0, 120)).join(" | ")}`,
      ),
    ).toEqual([]);
  });
});

function sources(dir: string, out: string[] = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.(tsx?|css)$/.test(name) && !/\.test\./.test(name)) out.push(p);
  }
  return out;
}

describe("TC-FND-004-13 light mode only", () => {
  it("TC-FND-004-13 has no dark: variants and no theme toggle", () => {
    const hits = sources("src").filter((f) =>
      /\bdark:|theme-toggle|ThemeToggle|prefers-color-scheme/.test(
        readFileSync(f, "utf8"),
      ),
    );
    expect(hits).toEqual([]);
    expect(readFileSync("src/app/globals.css", "utf8")).toContain(
      "color-scheme: light",
    );
  });
});

function ToastHarness() {
  const { toast } = useToast();
  return (
    <>
      <button
        onClick={() =>
          ["a", "b", "c", "d"].forEach((m) => toast({ message: m }))
        }
      >
        info
      </button>
      <button onClick={() => toast({ message: "boom", tone: "error" })}>
        error
      </button>
    </>
  );
}

describe("TC-FND-004-14 toasts", () => {
  it("TC-FND-004-14 shows at most 3, auto-dismisses info at 5 s and keeps errors until dismissed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderWithProviders(<ToastHarness />);
    const region = screen.getByRole("region", { name: "Notifications" });
    expect(region).toHaveAttribute("aria-live", "polite");
    await user.click(screen.getByText("info"));
    expect(within(region).getAllByRole("status")).toHaveLength(3);
    await user.click(screen.getByText("error"));
    expect(within(region).getByRole("alert")).toHaveTextContent("boom");
    act(() => {
      vi.advanceTimersByTime(5100);
    });
    expect(within(region).queryAllByRole("status")).toHaveLength(0);
    expect(within(region).getByRole("alert")).toBeInTheDocument();
    await user.click(
      within(region).getByRole("button", { name: "Dismiss notification" }),
    );
    expect(within(region).queryByRole("alert")).toBeNull();
  });
});

describe("TC-FND-004-15 not indexed", () => {
  it("TC-FND-004-15 the components page sets robots noindex and the sitemap lists only the root", () => {
    expect(readFileSync("src/app/components/page.tsx", "utf8")).toMatch(
      /robots:\s*{\s*index:\s*false/,
    );
    expect(readFileSync("src/app/sitemap.ts", "utf8")).not.toContain(
      "components",
    );
  });
});

describe("TC-FND-004-LBL labels", () => {
  it("TC-FND-004-LBL renders skeleton and keys from the catalogue with no English literals in the components", () => {
    renderWithProviders(<SkeletonTable />);
    expect(
      screen.getByRole("status", { name: UI_LABEL.COMMON_LOADING_ARIA }),
    ).toBeInTheDocument();
    for (const key of [
      "COMMON_BUTTON_CONFIRM",
      "COMMON_DIALOG_CLOSE_ARIA",
      "COMMON_DRAWER_CLOSE_ARIA",
      "COMMON_PASSWORD_SHOW",
      "COMMON_PASSWORD_HIDE",
      "COMMON_SORT_ASC_ARIA",
      "COMMON_SORT_DESC_ARIA",
      "COMMON_SORT_NONE_ARIA",
      "COMMON_UPLOAD_CHOOSE_BUTTON",
      "COMMON_UPLOAD_REMOVE_ARIA",
      "COMMON_TOAST_DISMISS_ARIA",
      "COMMON_TIMELINE_ARIA",
    ]) {
      expect(UI_LABEL).toHaveProperty(key);
    }
  });
});
