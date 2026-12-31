import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { useState } from "react";
import { renderWithProviders } from "@/test/render";
import Radio from "@/components/ui/radio";
import Dropdown, { type DropdownOption } from "@/components/ui/dropdown";
import Calendar from "@/components/ui/calendar";
import DateField from "@/components/ui/date-field";
import { isOutOfRange, monthGrid, parseIso } from "@/lib/calendar";

afterEach(cleanup);

const options: DropdownOption[] = [
  { value: "a", label: "Clinic A" },
  { value: "b", label: "Clinic B" },
  { value: "c", label: "Clinic C", disabled: true },
];

function Single() {
  const [v, setV] = useState("");
  return (
    <Dropdown
      aria-label="Clinic"
      onChange={(x) => setV(x as string)}
      options={options}
      value={v}
    />
  );
}
function Multi() {
  const [v, setV] = useState<string[]>([]);
  return (
    <Dropdown
      aria-label="Clinics"
      multiple
      onChange={(x) => setV(x as string[])}
      options={options}
      value={v}
    />
  );
}

describe("TC-FND-004-30 radio", () => {
  it("TC-FND-004-30 selects one option of a group and is keyboard operable", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <Radio label="Morning" name="slot" />
        <Radio label="Evening" name="slot" />
      </>,
    );
    await user.click(screen.getByLabelText("Morning"));
    expect(screen.getByLabelText("Morning")).toBeChecked();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByLabelText("Evening")).toBeChecked();
    expect(screen.getByLabelText("Morning")).not.toBeChecked();
  });
});

describe("TC-FND-004-31 dropdown", () => {
  it("TC-FND-004-31 opens with the keyboard, moves to the next option and selects with Enter", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Single />);
    const trigger = screen.getByRole("combobox", { name: "Clinic" });
    expect(trigger).toHaveTextContent("Select an option");
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("option")).toHaveLength(3);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(trigger).toHaveTextContent("Clinic B");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(trigger).toHaveAttribute(
      "aria-activedescendant",
      expect.stringMatching(/opt-0$/),
    );
  });

  it("TC-FND-004-31 clicking a disabled option does nothing and Escape closes", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Single />);
    const trigger = screen.getByRole("combobox", { name: "Clinic" });
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "Clinic C" }));
    expect(trigger).toHaveTextContent("Select an option");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("TC-FND-004-32 multiple mode keeps the menu open and lists the chosen labels", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Multi />);
    await user.click(screen.getByRole("combobox", { name: "Clinics" }));
    await user.click(screen.getByRole("option", { name: "Clinic A" }));
    await user.click(screen.getByRole("option", { name: "Clinic B" }));
    expect(screen.getByRole("listbox")).toHaveAttribute(
      "aria-multiselectable",
      "true",
    );
    expect(screen.getByRole("combobox")).toHaveTextContent(
      "Clinic A, Clinic B",
    );
    await user.click(screen.getByRole("option", { name: "Clinic A" }));
    expect(screen.getByRole("combobox")).toHaveTextContent("Clinic B");
  });

  it("TC-FND-004-33 has no axe violations open", async () => {
    const user = userEvent.setup();
    const { container } = renderWithProviders(<Single />);
    await user.click(screen.getByRole("combobox"));
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("TC-FND-004-34 calendar helpers", () => {
  it("TC-FND-004-34 parses strict ISO dates, builds month grids and checks ranges", () => {
    expect(parseIso("2026-02-28")).toEqual({ y: 2026, m: 1, d: 28 });
    expect(parseIso("2026-02-30")).toBeNull();
    expect(parseIso("28/02/2026")).toBeNull();
    const grid = monthGrid(2026, 1);
    expect(grid.flat().filter(Boolean)).toHaveLength(28);
    expect(grid.every((w) => w.length === 7)).toBe(true);
    expect(isOutOfRange("2026-01-01", "2026-02-01", undefined)).toBe(true);
    expect(isOutOfRange("2026-03-01", undefined, "2026-02-01")).toBe(true);
    expect(isOutOfRange("2026-02-01", "2026-02-01", "2026-02-01")).toBe(false);
  });
});

describe("TC-FND-004-35 calendar", () => {
  it("TC-FND-004-35 selects a day, navigates months and blocks out-of-range days", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderWithProviders(
      <Calendar
        max="2026-03-10"
        min="2026-03-05"
        onSelect={onSelect}
        value="2026-03-07"
      />,
    );
    expect(screen.getByRole("button", { name: "7" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "3" }));
    expect(onSelect).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "9" }));
    expect(onSelect).toHaveBeenCalledWith("2026-03-09");
    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByRole("combobox", { name: "Month" })).toHaveValue("3");
    await user.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByRole("combobox", { name: "Month" })).toHaveValue("2");
  });

  it("TC-FND-004-35 arrow keys move between days and PageDown moves a month", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Calendar onSelect={() => {}} value="2026-03-07" />);
    screen.getByRole("button", { name: "7" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "8" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: "15" })).toHaveFocus();
    await user.keyboard("{PageDown}");
    expect(screen.getByRole("combobox", { name: "Month" })).toHaveValue("3");
  });

  it("TC-FND-004-36 has no axe violations", async () => {
    const { container } = renderWithProviders(
      <Calendar onSelect={() => {}} value="2026-03-07" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("TC-FND-004-37 date field", () => {
  it("TC-FND-004-37 shows dd/mm/yyyy, opens the calendar, picks a date and returns focus", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(
      <DateField
        label="Date of birth"
        onChange={onChange}
        required
        value="1990-02-28"
      />,
    );
    const trigger = screen.getByRole("button", { name: /Date of birth/ });
    expect(trigger).toHaveTextContent("28/02/1990");
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "14" }));
    expect(onChange).toHaveBeenCalledWith("1990-02-14");
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole("group", { name: "Choose date" })).toBeNull();
  });

  it("TC-FND-004-37 Escape closes the calendar and shows the error text linked to the field", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <DateField
        errorMessage="This field is required."
        label="Date"
        onChange={() => {}}
        value=""
      />,
    );
    const trigger = screen.getByRole("button", { name: /Date/ });
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "Choose date" })).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This field is required.",
    );
  });
});
