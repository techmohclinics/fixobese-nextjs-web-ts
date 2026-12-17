import type { ReactNode } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import type {
  BodyRow,
  ValueRow,
  ValuesCard as ValuesData,
} from "@/lib/patient";
import { Card } from "@/components/ui/card";
import { Sparkline } from "@/components/ui/chart-wrappers";
import Chip from "@/components/ui/chip";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const monthName = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1] ?? ym;

const SOURCE_KEY = {
  app: "PATIENT_LABS_SOURCE_PATIENT_LABEL",
  clinic: "PATIENT_LABS_SOURCE_CLINIC_LABEL",
  assessment: "PATIENT_LABS_SOURCE_ASSESSMENT_LABEL",
} as const;

/**
 * Lab and body-composition values (SHR-005), read only. The ERP already buckets
 * readings by clinic-local month and limits the window to three months, so this
 * card only lays them out. `readingActions` is the slot the END task fills.
 */
export default function ValuesCard({
  data,
  labActions,
  readingActions,
}: {
  data: ValuesData;
  /** The Record lab values button (ADM-123), shown beside the labs title. */
  labActions?: ReactNode;
  readingActions?: ReactNode;
}) {
  const { getUiLabel } = useUiLabels();
  const name = (row: ValueRow) =>
    getUiLabel("PATIENT_LABS_PARAMETER_LABEL", {
      name: row.label,
      unit: row.unit,
    }).trim();
  const trend = (row: ValueRow) => {
    if (row.values.every((v) => v === null)) return null;
    return <Sparkline label={name(row)} values={row.values} />;
  };
  const cell = (value: number | null) =>
    value === null ? getUiLabel("PATIENT_VALUE_NONE_LABEL") : String(value);

  return (
    <Card className="grid gap-4 p-4 md:col-span-2">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-base font-semibold">
          {getUiLabel("PATIENT_LABS_TITLE")}
        </h2>
        <Chip variant="outline">{getUiLabel("PATIENT_LABS_TAG")}</Chip>
        {labActions ? <span className="ml-auto">{labActions}</span> : null}
      </div>
      <p className="text-sm text-muted-foreground">
        {getUiLabel("PATIENT_LABS_HELPER")}
      </p>
      {data.labs.length === 0 ? (
        <p className="text-sm">{getUiLabel("PATIENT_LABS_EMPTY")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1 pr-3 font-medium">
                  {getUiLabel("PATIENT_LABS_COLUMN_PARAMETER")}
                </th>
                {data.months.map((m) => (
                  <th className="py-1 pr-3 font-medium" key={m}>
                    {monthName(m)}
                  </th>
                ))}
                <th className="py-1 font-medium">
                  {getUiLabel("PATIENT_LABS_COLUMN_TREND")}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.labs.map((row) => (
                <tr key={row.id}>
                  <th className="py-1 pr-3 text-left font-normal" scope="row">
                    {name(row)}
                  </th>
                  {row.values.map((v, i) => (
                    <td className="py-1 pr-3" key={data.months[i]}>
                      {cell(v)}
                    </td>
                  ))}
                  <td className="py-1">{trend(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <section aria-labelledby="values-body" className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold" id="values-body">
            {getUiLabel("PATIENT_LABS_BODY_TITLE")}
          </h3>
          {readingActions}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1 pr-3 font-medium">
                  {getUiLabel("PATIENT_LABS_COLUMN_PARAMETER")}
                </th>
                <th className="py-1 pr-3 font-medium">
                  {getUiLabel("PATIENT_LABS_BODY_COLUMN_LATEST")}
                </th>
                <th className="py-1 pr-3 font-medium">
                  {getUiLabel("PATIENT_LABS_BODY_COLUMN_SOURCE")}
                </th>
                <th className="py-1 font-medium">
                  {getUiLabel("PATIENT_LABS_COLUMN_TREND")}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.body.map((row: BodyRow) => (
                <tr key={row.id}>
                  <th className="py-1 pr-3 text-left font-normal" scope="row">
                    {getUiLabel(
                      row.type === "muscle_mass"
                        ? "PATIENT_LABS_MUSCLE_MASS_LABEL"
                        : "PATIENT_LABS_BODY_FAT_LABEL",
                    )}
                  </th>
                  <td className="py-1 pr-3">
                    {row.latest
                      ? `${row.latest.value}%`
                      : getUiLabel("PATIENT_VALUE_NONE_LABEL")}
                  </td>
                  <td className="py-1 pr-3">
                    {row.latest
                      ? getUiLabel(SOURCE_KEY[row.latest.source])
                      : getUiLabel("PATIENT_VALUE_NONE_LABEL")}
                  </td>
                  <td className="py-1">{trend(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">
          {getUiLabel("PATIENT_LABS_OASIS_NOTE")}
        </p>
      </section>
    </Card>
  );
}
