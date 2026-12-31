import useUiLabels from "@/hooks/use-ui-label";
import {
  roleLabelKey,
  type CareTeam,
  type ConsultantRole,
} from "@/lib/patient";
import { Card } from "@/components/ui/card";

const FULL: ConsultantRole[] = [
  "COUNSELLOR",
  "ENDOCRINOLOGIST",
  "DIETITIAN",
  "PERSONAL_TRAINER",
];
const TRAINER_VIEW: ConsultantRole[] = ["ENDOCRINOLOGIST", "DIETITIAN"];

/** Care team (SHR-003): read only, no controls. `trainer` lists only Endocrinologist and Dietitian. */
export default function CareTeamCard({
  team,
  variant = "full",
  helper = false,
  staffClinicsHref,
}: {
  team: CareTeam;
  variant?: "full" | "trainer";
  /** Admin: "The care team comes from the clinic" line (ADM-019). */
  helper?: boolean;
  /** Where staff are linked to clinics; the link shows only when this is given. */
  staffClinicsHref?: string;
}) {
  const { getUiLabel } = useUiLabels();
  const roles = variant === "trainer" ? TRAINER_VIEW : FULL;
  return (
    <Card className="grid gap-3 p-4">
      <h2 className="text-base font-semibold">
        {getUiLabel("PATIENT_CARE_TEAM_TITLE")}
      </h2>
      <dl className="grid gap-2 text-sm">
        {roles.map((role) => {
          const names = team[role]?.join(", ");
          return (
            <div className="flex justify-between gap-4" key={role}>
              <dt className="text-muted-foreground">
                {getUiLabel(roleLabelKey(role))}
              </dt>
              <dd
                className="min-w-0 truncate text-right font-medium"
                title={names || undefined}
              >
                {names || getUiLabel("PATIENT_VALUE_NONE_LABEL")}
              </dd>
            </div>
          );
        })}
      </dl>
      {helper ? (
        <p className="text-xs text-muted-foreground">
          {getUiLabel("ADMIN_CARE_TEAM_FROM_CLINIC_HELPER")}{" "}
          {staffClinicsHref ? (
            <a className="text-primary underline" href={staffClinicsHref}>
              {getUiLabel("ADMIN_CARE_TEAM_FROM_CLINIC_LINK")}
            </a>
          ) : null}
        </p>
      ) : null}
    </Card>
  );
}
