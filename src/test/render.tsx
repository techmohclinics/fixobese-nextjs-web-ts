import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import Providers from "@/providers";
import type { UiLabels } from "@/types";
import labelsJson from "../../public/ui-labels-en.json";

/** Renders with the label catalogue, toast and confirm providers (as in the app). */
export function renderWithProviders(ui: ReactElement) {
  return render(
    <Providers uiLabels={labelsJson as unknown as UiLabels}>{ui}</Providers>,
  );
}
