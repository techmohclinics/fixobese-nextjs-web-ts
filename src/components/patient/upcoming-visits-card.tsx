import useUiLabels from "@/hooks/use-ui-label";
import {
  formatVisitWhen,
  roleLabelKey,
  type UpcomingVisit,
} from "@/lib/patient";
import { Card } from "@/components/ui/card";

/** Upcoming visits (SHR-003): all consultants, soonest first; past ones are dropped defensively. */
export default function UpcomingVisitsCard({
  now = () => new Date(),
  visits,
}: {
  visits: UpcomingVisit[];
  now?: () => Date;
}) {
  const { getUiLabel } = useUiLabels();
  const current = now();
  const rows = visits
    .filter((v) => new Date(v.startsAt).getTime() >= current.getTime())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return (
    <Card className="grid gap-3 p-4">
      <h2 className="text-base font-semibold">
        {getUiLabel("PATIENT_VISITS_TITLE")}
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {getUiLabel("PATIENT_VISITS_EMPTY")}
        </p>
      ) : (
        <ul className="grid gap-2 text-sm" role="list">
          {rows.map((visit) => {
            const parts = {
              when: formatVisitWhen(visit.startsAt, current, getUiLabel),
              mode: getUiLabel(
                visit.mode === "online"
                  ? "PATIENT_VISIT_MODE_ONLINE_LABEL"
                  : "PATIENT_VISIT_MODE_IN_PERSON_LABEL",
              ),
            };
            const text = visit.role
              ? getUiLabel("PATIENT_VISITS_ROW_LABEL", {
                  ...parts,
                  role: getUiLabel(roleLabelKey(visit.role)),
                })
              : getUiLabel("PATIENT_VISITS_ROW_NO_ROLE_LABEL", parts);
            return (
              <li className="truncate" key={visit.id} title={text}>
                {text}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
