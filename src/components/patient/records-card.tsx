import useUiLabels from "@/hooks/use-ui-label";
import { formatClinicDate, type RecordRow } from "@/lib/patient";
import { Card } from "@/components/ui/card";

/**
 * Records (SHR-007), display only: newest first, name, date and who added it.
 * Opening or downloading a file belongs to the records tasks.
 */
export default function RecordsCard({ records }: { records: RecordRow[] }) {
  const { getUiLabel } = useUiLabels();
  const addedBy = (row: RecordRow) =>
    row.source === "app"
      ? getUiLabel("PATIENT_RECORDS_ADDED_BY_PATIENT_LABEL")
      : row.source === "system" && row.uploadedBy
        ? row.uploadedBy
        : getUiLabel("PATIENT_RECORDS_ADDED_BY_CLINIC_LABEL");
  const rows = [...records].sort((a, b) =>
    b.uploadedAt.localeCompare(a.uploadedAt),
  );
  return (
    <Card className="grid gap-3 p-4">
      <h2 className="text-base font-semibold">
        {getUiLabel("PATIENT_RECORDS_TITLE")}
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {getUiLabel("PATIENT_RECORDS_EMPTY")}
        </p>
      ) : (
        <ul className="grid gap-2 text-sm" role="list">
          {rows.map((row) => {
            const text = getUiLabel("PATIENT_RECORDS_ROW_LABEL", {
              name: row.name,
              date: formatClinicDate(row.uploadedAt),
              addedBy: addedBy(row),
            });
            return (
              <li className="truncate" key={row.id} title={text}>
                {text}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        {getUiLabel("PATIENT_RECORDS_NOTE")}
      </p>
    </Card>
  );
}
