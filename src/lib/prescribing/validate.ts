import type { LabelTranslator } from "@/types";

/**
 * END-017: the prescription rules the form can check before anything is sent. The ERP stays the
 * authority and checks again inside the issue transaction; this copy only saves the doctor a round
 * trip and puts each message on the row that needs it. A rule the form cannot know (for example
 * a course that changed in another tab) comes back from the ERP and is shown as it arrives.
 */
export type ValidationRow = {
  medication: string;
  dosage: string;
  duration: string;
  whenToTake: string;
  change: string;
  weeklyDay: string;
  stopReason: string;
  stopReasonOther: string;
};

export type RowIssue = {
  /** Same keys the ERP's field errors use: `rows.<index>.<field>`. */
  key: string;
  /** The message, in the user's language, through the label translator. */
  text: (t: LabelTranslator) => string;
};

type Context = {
  /** Medicines with an ongoing course for this patient. */
  ongoing: ReadonlySet<string>;
  /** Active medications from the master list; a medicine not in it is inactive. */
  activeMedicines: ReadonlySet<string>;
  /** Dosage names that are weekly (and so need a weekly day). */
  weeklyDosages: ReadonlySet<string>;
};

export function validateRows(
  rows: readonly ValidationRow[],
  context: Context,
): RowIssue[] {
  const issues: RowIssue[] = [];
  const count = new Map<string, number>();
  for (const row of rows)
    if (row.medication)
      count.set(row.medication, (count.get(row.medication) ?? 0) + 1);

  rows.forEach((row, i) => {
    const at = (field: string) => `rows.${i}.${field}`;
    const medicine = row.medication;
    const add = (field: string, text: RowIssue["text"]) =>
      issues.push({ key: at(field), text });

    // One message per incomplete row, on its first empty required cell.
    const missing = (
      [
        ["medication", row.medication],
        ["dosage", row.dosage],
        ["duration", row.duration],
      ] as const
    ).find(([, value]) => !value);
    if (missing) {
      add(missing[0], (t) => t("ENDO_PRESCRIBE_ROW_INCOMPLETE_ERROR"));
      return;
    }
    if ((count.get(medicine) ?? 0) > 1)
      add("medication", (t) =>
        t("ENDO_PRESCRIBE_DUPLICATE_MEDICINE_ERROR", { medicine }),
      );
    if (!context.activeMedicines.has(medicine))
      add("medication", (t) =>
        t("ENDO_PRESCRIBE_INACTIVE_MEDICINE_ERROR", { medicine }),
      );
    if (!row.whenToTake)
      add("whenToTake", (t) => t("ENDO_PRESCRIBE_FIELD_REQUIRED"));
    if (context.weeklyDosages.has(row.dosage) && !row.weeklyDay)
      add("weeklyDay", (t) => t("ENDO_PRESCRIBE_FIELD_REQUIRED"));
    if (!row.change) {
      add("changeType", (t) =>
        t("ENDO_PRESCRIBE_CHANGE_REQUIRED_ERROR", { medicine }),
      );
      return;
    }
    const isOngoing = context.ongoing.has(medicine);
    if (row.change === "Start" && isOngoing)
      add("changeType", (t) =>
        t("ENDO_PRESCRIBE_START_ON_ONGOING_ERROR", { medicine }),
      );
    else if (
      ["Step-up", "Maintain", "Step-down"].includes(row.change) &&
      !isOngoing
    )
      add("changeType", (t) =>
        t("ENDO_PRESCRIBE_NO_ONGOING_ERROR", { medicine }),
      );
    else if (row.change === "Stop") {
      if (!isOngoing)
        add("changeType", (t) =>
          t("ENDO_PRESCRIBE_STOP_NO_ONGOING_ERROR", { medicine }),
        );
      else if (
        !row.stopReason ||
        (row.stopReason === "Other" && !row.stopReasonOther.trim())
      )
        add("stopReason", (t) =>
          t("ENDO_PRESCRIBE_STOP_REASON_REQUIRED_ERROR", { medicine }),
        );
    }
  });
  return issues;
}
