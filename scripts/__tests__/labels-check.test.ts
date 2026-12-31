import { describe, expect, it } from "vitest";
import { UI_LABEL } from "@/constants/uiLabels";
import { checkCatalogue } from "../lib/labels-check.mjs";
import { findHardcodedStrings } from "../lib/hardcoded-strings.mjs";
import labelsJson from "../../public/ui-labels-en.json";

const json = () =>
  structuredClone(labelsJson) as Record<
    string,
    { type: string; value: string }
  >;

describe("TC-FND-003-01..03 labels:check catalogue rules", () => {
  it("TC-FND-003-01 passes on the committed catalogue", () => {
    expect(checkCatalogue(UI_LABEL, json())).toEqual([]);
  });

  it("TC-FND-003-02 reports a key present in TS only", () => {
    const problems = checkCatalogue(
      { ...UI_LABEL, COMMON_FOO_BAR: "x" },
      json(),
    );
    expect(problems.join("\n")).toMatch(
      /COMMON_FOO_BAR.*missing from ui-labels-en\.json/,
    );
  });

  it("TC-FND-003-03 reports bad key style, unknown AREA and placeholder drift", () => {
    const j = json();
    j["lower_case"] = { type: "STRING", value: "x" };
    j["FOO_BAR"] = { type: "STRING", value: "x" };
    j["AUTH_INVALID_CREDENTIALS"].value = "Email or password is incorrect.";
    const problems = checkCatalogue(
      { ...UI_LABEL, lower_case: "x", FOO_BAR: "x" },
      j,
    ).join("\n");
    expect(problems).toMatch(/lower_case: invalid key style/);
    expect(problems).toMatch(/FOO_BAR: invalid AREA prefix/);
    expect(problems).toMatch(/AUTH_INVALID_CREDENTIALS: placeholders differ/);
  });
});

describe("TC-FND-003-04..05 hard-coded string scan", () => {
  it("TC-FND-003-04 flags JSX text and accepts label calls", () => {
    expect(
      findHardcodedStrings("const A = () => <button>Save</button>;"),
    ).toHaveLength(1);
    expect(
      findHardcodedStrings(
        'const A = () => <button>{getUiLabel("COMMON_BUTTON_SAVE")}</button>;',
      ),
    ).toHaveLength(0);
  });

  it("TC-FND-003-05 flags placeholder / aria-label / metadata, ignores className and href", () => {
    const found = findHardcodedStrings(
      'const A = () => <input placeholder="Search" aria-label="Close" className="mt-2" id="x" />;',
    );
    expect(found.map((f) => f.kind)).toEqual([
      "placeholder prop",
      "aria-label prop",
    ]);
    expect(
      findHardcodedStrings('export const metadata = { title: "Home" };'),
    ).toHaveLength(1);
    expect(
      findHardcodedStrings(
        'const A = () => <a href="/x" data-id="y">{"·"}</a>;',
      ),
    ).toHaveLength(0);
  });
});
