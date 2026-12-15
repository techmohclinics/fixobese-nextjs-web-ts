"use client";

import useUiLabels from "@/hooks/use-ui-label";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import {
  answerText,
  type AssessmentRecord,
} from "@/lib/patient/assessment-record";

type Props = {
  record: AssessmentRecord;
  /** `assessment.view`: the answers cards need it; the score parts need only the result. */
  canViewAnswers: boolean;
  onEdit: (section: number) => void;
};

/** Tab "Review & score" (ADM-025): the score the ERP worked out, its parts and the answers. */
export default function AssessmentReview({
  canViewAnswers,
  onEdit,
  record,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const dash = getUiLabel("PATIENT_VALUE_NONE_LABEL");
  const score = record.score;
  const show = (v: number | null | undefined) =>
    v === null || v === undefined ? dash : String(v);

  const cardItems = (number: number): { label: string; value: string }[] => {
    const section = record.sections.find((s) => s.number === number);
    if (!section) return [];
    const valueOf = (code: string) => record.answers[code];
    const items = section.questions.map((q) => ({
      label: q.label,
      value:
        q.kind === "rating" && valueOf(q.code) != null
          ? getUiLabel("ADMIN_OASIS_REVIEW_COUNT_OF_5", {
              n: String(valueOf(q.code)),
            })
          : (answerText(q, valueOf(q.code)) ?? dash),
    }));
    if (number !== 5) return items;
    // The grid areas collapse into one line: how many of them are answered.
    const areas = section.questions.filter((q) => q.kind === "single");
    const rated = areas.filter((q) => valueOf(q.code) != null).length;
    return [
      {
        label: getUiLabel("ADMIN_OASIS_REVIEW_LIFE_AREAS"),
        value: getUiLabel("ADMIN_OASIS_REVIEW_AREAS_ANSWERED", {
          n: rated,
          total: areas.length,
        }),
      },
      ...items.filter((i) => !areas.some((q) => q.label === i.label)),
    ];
  };

  return (
    <div className="grid gap-5 text-sm">
      <section className="grid gap-2">
        <h2 className="text-base font-semibold">
          {getUiLabel("ADMIN_OASIS_TAB_REVIEW")}
        </h2>
        {score ? (
          <div className="flex flex-wrap items-center gap-4">
            <div
              aria-label={`${score.percent}%`}
              className="grid size-20 place-items-center rounded-full border-4 border-primary text-lg font-semibold"
              role="img"
            >
              {score.percent}%
            </div>
            <div className="grid gap-1">
              <p className="font-medium">
                {getUiLabel("ADMIN_OASIS_SCORE_POINTS_LABEL", {
                  points: score.points,
                  max: score.max,
                })}
                {" · "}
                {score.band}
              </p>
              <p className="text-muted-foreground">
                {getUiLabel(
                  score.provisional
                    ? "ADMIN_OASIS_SCORE_PROVISIONAL_BADGE"
                    : "ADMIN_OASIS_SCORE_ALL_DOMAINS_BADGE",
                )}
              </p>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-2xl font-semibold">{dash}</p>
            <p className="text-muted-foreground">
              {getUiLabel("ADMIN_OASIS_SCORE_PENDING_EMPTY")}
            </p>
          </div>
        )}
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              ["ADMIN_OASIS_DERIVED_BMI_LABEL", record.derived.bmi],
              ["ADMIN_OASIS_DERIVED_WHTR_LABEL", record.derived.waistToHeight],
              ["ADMIN_OASIS_DERIVED_SMI_LABEL", record.derived.smi],
              ["ADMIN_OASIS_DERIVED_HOMA_LABEL", record.derived.homaIr],
            ] as const
          ).map(([key, value]) => (
            <div key={key}>
              <dt className="text-muted-foreground">{getUiLabel(key)}</dt>
              <dd className="font-medium">{show(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      {score?.domains.length ? (
        <table
          aria-label={getUiLabel("ADMIN_OASIS_DOMAIN_TABLE_ARIA")}
          className="w-full"
        >
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 font-medium" scope="col">
                {getUiLabel("ADMIN_OASIS_DOMAIN_COLUMN_DOMAIN")}
              </th>
              <th className="py-1 font-medium" scope="col">
                {getUiLabel("ADMIN_OASIS_DOMAIN_COLUMN_SCORE")}
              </th>
              <th className="py-1 font-medium" scope="col">
                {getUiLabel("ADMIN_OASIS_DOMAIN_COLUMN_MAX")}
              </th>
              <th className="py-1 font-medium" scope="col">
                {getUiLabel("ADMIN_OASIS_DOMAIN_COLUMN_PERCENT")}
              </th>
              <th className="py-1 font-medium" scope="col">
                {getUiLabel("ADMIN_OASIS_DOMAIN_COLUMN_SOURCE")}
              </th>
            </tr>
          </thead>
          <tbody>
            {score.domains.map((d) => {
              const source = record.badges[d.number]?.source;
              return (
                <tr className="border-t" key={d.number}>
                  <th className="py-1.5 text-left font-normal" scope="row">
                    {d.label}
                  </th>
                  <td>{show(d.points)}</td>
                  <td>{show(d.max)}</td>
                  <td>{d.percent === null ? dash : `${d.percent}%`}</td>
                  <td>
                    {source
                      ? getUiLabel(
                          source === "patient"
                            ? "ADMIN_OASIS_SOURCE_PATIENT"
                            : "ADMIN_OASIS_SOURCE_CLINIC",
                        )
                      : d.number >= 6
                        ? getUiLabel("ADMIN_OASIS_SOURCE_CLINIC")
                        : dash}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : null}

      {canViewAnswers ? (
        <section className="grid gap-3">
          <h3 className="text-base font-semibold">
            {getUiLabel("ADMIN_OASIS_REVIEW_ANSWERS_TITLE")}
          </h3>
          {[1, 2, 3, 4, 5].map((n) => {
            const section = record.sections.find((s) => s.number === n);
            if (!section) return null;
            return (
              <Card className="grid gap-2 p-3" key={n}>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-medium">{section.name}</h4>
                  <LabelButton
                    aria-label={`${getUiLabel("ADMIN_OASIS_REVIEW_EDIT_BUTTON")} ${section.name}`}
                    labelKey="ADMIN_OASIS_REVIEW_EDIT_BUTTON"
                    onClick={() => onEdit(n)}
                    variant="outline"
                  />
                </div>
                <dl className="grid gap-1">
                  {cardItems(n).map((item) => (
                    <div
                      className="grid gap-0.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
                      key={item.label}
                    >
                      <dt className="text-muted-foreground">{item.label}</dt>
                      <dd>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </Card>
            );
          })}
        </section>
      ) : null}

      {score ? (
        <section className="grid gap-1">
          <h3 className="text-base font-semibold">
            {getUiLabel("ADMIN_OASIS_FLAGS_TITLE")}
          </h3>
          {score.flags.length ? (
            <ul className="list-disc pl-5">
              {score.flags.map((f) => (
                <li key={f.code}>{f.label}</li>
              ))}
            </ul>
          ) : null}
          <p className="text-muted-foreground">
            {getUiLabel("ADMIN_OASIS_PATIENT_SEES_NOTE")}
          </p>
        </section>
      ) : null}
    </div>
  );
}
