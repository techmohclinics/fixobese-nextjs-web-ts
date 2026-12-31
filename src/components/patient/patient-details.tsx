"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "@/components/ui/app-link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import SetActiveButton from "@/components/patient/set-active-button";
import { PATIENT_SECTION_REFUSED } from "@/lib/api/scope-lost";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { formatIdentityLine, type PatientOverview } from "@/lib/patient";
import DietPlanCard from "./diet-plan-card";
import CareTeamCard from "@/components/patient/care-team-card";
import AssessmentCard from "@/components/patient/assessment-card";
import RecordLabs from "@/components/patient/record-labs";
import RecordReading from "@/components/patient/record-reading";
import AppAccountCard from "@/components/patient/app-account-card";
import AdherenceCard from "@/components/patient/adherence-card";
import WellbeingCard from "@/components/patient/wellbeing-card";
import ValuesCard from "@/components/patient/values-card";
import RecordsTab from "@/components/records/records-tab";
import RecordsCard from "@/components/patient/records-card";
import ActivityTab from "@/components/patient/activity-tab";
import CommentsActivity from "@/components/patient/comments-activity";
import PrescriptionsCard from "@/components/patient/prescriptions-card";
import PackageCard from "@/components/patient/package-card";
import ProfileTab from "@/components/patient/profile-tab";
import { useBookingFollowUp } from "@/components/appointments/booking-follow-up";
import BookAppointmentDialog from "@/components/appointments/book-appointment-dialog";
import FoodLogTab from "@/components/patient/food-log-tab";
import MedicinesTab from "@/components/patient/medicines-tab";
import UpcomingVisitsCard from "@/components/patient/upcoming-visits-card";
import Badge from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import LabelButton from "@/components/ui/label-button";
import Tabs from "@/components/ui/tabs";
import { SkeletonDetailsPage } from "@/components/ui/skeleton-variants";

export type DetailsTab =
  "overview" | "activity" | "medicines" | "profile" | "foodlog" | "records";
const TAB_LABEL = {
  overview: "PATIENT_DETAIL_TAB_OVERVIEW",
  activity: "PATIENT_DETAIL_TAB_ACTIVITY",
  medicines: "PATIENT_DETAIL_TAB_MEDICINES",
  profile: "ADMIN_PROFILE_TAB",
  foodlog: "ADMIN_FOODLOG_TAB",
  records: "PATIENT_RECORDS_TITLE",
} as const;

type Props = {
  patientId: string;
  /** Tabs this role has, in order (the first is the default). */
  tabs: DetailsTab[];
  /** Where "← Patients" goes when there is no history to go back to. */
  listHref: string;
  /** False for the Personal trainer (SHR-007 AC-8). */
  canComment?: boolean;
  /** Dietitian and trainer see "View only — so you know" on Prescriptions. */
  viewOnly?: boolean;
  /** Shows "+ Record reading" in the labs card (`measurement.record_body_comp`). */
  canRecordReading?: boolean;
  /** `assessment.edit` and `lab_value.record`: the Record lab values button. */
  canRecordLabs?: boolean;
  /** Shows the App account & consent card (`app_account.manage`). */
  canManageApp?: boolean;
  /** Shows the admin card title and "Open & edit all 7 steps" (`assessment.edit`). */
  canEditAssessment?: boolean;
  /** `assessment.request_retake`: "Trigger re-take" on the assessment card. */
  canRequestRetake?: boolean;
  /** Shows Edit on the Personal details card (`patient.edit_demographics`). */
  canEditDemographics?: boolean;
  /** Weight, waist and height readings (`measurement.record`). */
  canRecordMeasurement?: boolean;
  /** `wellbeing.view`: shows the Wellbeing history card. */
  canViewWellbeing?: boolean;
  /** Show the Diet plan card (the Dietitian). */
  dietPlanCard?: boolean;
  /** `patient.set_active`: Mark inactive / Mark active in the header (ADM-010). */
  canSetActive?: boolean;
  /** `appointment.book`: shows "+ Book appointment" for this patient. */
  canBook?: boolean;
  /** `trainer.assign`: Change / Assign trainer on the Activity tab. */
  canAssignTrainer?: boolean;
  canEndPlan?: boolean;
  canExtendPlan?: boolean;
  /** `document.manage`: rename, move, delete or remove a document in Records. */
  canManageDocuments?: boolean;
  /** `document.upload`: the Records tab shows + Upload document. */
  canUploadDocuments?: boolean;
  /** `prescription.issue` in the Endocrinologist portal: "Prescribe & Titrate" and "Prescribe" (END-009). */
  canPrescribe?: boolean;
  /** Endocrinologist: the Activity tab has five read-only sub-tabs (FRD 4.12). */
  activitySections?: boolean;
  /** The Package card sits on Overview instead of Profile & settings (Endocrinologist). */
  packageOnOverview?: boolean;
  /** Admin: where staff are linked to clinics (`masters.staff_clinics`); none today. */
  staffClinicsHref?: string;
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

/**
 * Patient details shell (SHR-002): header, tabs from the role, and a not-found
 * state that is identical for "missing" and "not yours". Section bodies are
 * mounted into the tabs by SHR-003 onward.
 */
export default function PatientDetails({
  canComment = true,
  canRecordReading = false,
  canRecordLabs = false,
  canManageApp = false,
  canEditAssessment = false,
  canRequestRetake = false,
  canEditDemographics = false,
  canRecordMeasurement = false,
  canViewWellbeing = false,
  dietPlanCard = false,
  canBook = false,
  activitySections = false,
  canSetActive = false,
  canAssignTrainer = false,
  canEndPlan = false,
  canExtendPlan = false,
  canManageDocuments = false,
  canUploadDocuments = false,
  canPrescribe = false,
  packageOnOverview = false,
  staffClinicsHref,
  viewOnly = false,
  listHref,
  patientId,
  tabs,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [overview, setHeader] = useState<PatientOverview | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [bookOpen, setBookOpen] = useState(false);
  const follow = useBookingFollowUp({ canBook });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiRequest<PatientOverview>(
        `/api/patients/${encodeURIComponent(patientId)}`,
      );
      setHeader(data);
      setError(null);
    } catch (failure) {
      // No stale PHI stays on screen after a refusal (AC-8).
      setHeader(null);
      setError(failure);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  // A section of this patient was refused (404): check the patient itself. Only a refusal of
  // the patient flips the page; a missing file or row elsewhere does not (SHR-012 AC-6).
  useEffect(() => {
    const onRefused = (event: Event) => {
      const id = (event as CustomEvent<{ patientId: string }>).detail
        ?.patientId;
      if (id !== patientId) return;
      void apiRequest<PatientOverview>(
        `/api/patients/${encodeURIComponent(patientId)}`,
      ).catch((failure) => {
        const kind = (failure as { kind?: string }).kind;
        if (kind === "not_found" || kind === "forbidden") {
          setHeader(null);
          setError(failure);
        }
      });
    };
    window.addEventListener(PATIENT_SECTION_REFUSED, onRefused);
    return () => window.removeEventListener(PATIENT_SECTION_REFUSED, onRefused);
  }, [patientId]);

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push(listHref);
  };

  const tabParam = search.get("tab") as DetailsTab | null;
  const active = tabParam && tabs.includes(tabParam) ? tabParam : tabs[0];

  const selectTab = (value: string) => {
    const next = new URLSearchParams(search.toString());
    if (value === tabs[0]) next.delete("tab");
    else next.set("tab", value);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const prescribeHref = `/prescribe?patient=${encodeURIComponent(patientId)}`;

  const back = (
    <button
      aria-label={getUiLabel("PATIENT_DETAIL_BACK_ARIA")}
      className="w-fit text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      onClick={goBack}
      type="button"
    >
      {getUiLabel("PATIENT_DETAIL_BACK_BUTTON")}
    </button>
  );

  if (loading) {
    return (
      <div className="grid gap-4">
        {back}
        <SkeletonDetailsPage />
      </div>
    );
  }

  if (error || !overview) {
    const notFound =
      (error as { kind?: string } | null)?.kind === "not_found" ||
      (error as { kind?: string } | null)?.kind === "forbidden";
    return (
      <div className="grid justify-items-start gap-3" role="alert">
        {back}
        <p className="text-sm">
          {getUiLabel(notFound ? "ERR_NOT_FOUND" : errorToLabelKey(error))}
        </p>
        {notFound ? (
          <Link className="text-sm underline" href={listHref}>
            {getUiLabel("PATIENT_DETAIL_BACK_BUTTON")}
          </Link>
        ) : (
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        )}
      </div>
    );
  }

  const { header } = overview;
  const overviewBody = (
    <div className="grid gap-4 md:grid-cols-2">
      {overview.careTeam ? (
        <CareTeamCard
          helper={canBook}
          staffClinicsHref={staffClinicsHref}
          team={overview.careTeam}
        />
      ) : null}
      {canManageApp ? <AppAccountCard patientId={patientId} /> : null}
      {dietPlanCard ? <DietPlanCard patientId={patientId} /> : null}
      {overview.visits ? <UpcomingVisitsCard visits={overview.visits} /> : null}
      <PrescriptionsCard
        onSeeDoseHistory={
          canPrescribe && tabs.includes("medicines")
            ? () => selectTab("medicines")
            : undefined
        }
        patientId={patientId}
        prescribe={
          canPrescribe
            ? { href: prescribeHref, patientName: header.name }
            : undefined
        }
        viewOnly={viewOnly}
      />
      {overview.assessment ? (
        <AssessmentCard
          canRequestRetake={canRequestRetake}
          data={overview.assessment}
          patientId={patientId}
          onOpenRecord={
            canEditAssessment
              ? () =>
                  router.push(`/onboarding/${encodeURIComponent(patientId)}`)
              : undefined
          }
        />
      ) : null}
      {overview.values ? (
        <ValuesCard
          data={overview.values}
          labActions={
            canRecordLabs ? (
              <RecordLabs onSaved={() => void load()} patientId={patientId} />
            ) : undefined
          }
          readingActions={
            canRecordReading ? (
              <RecordReading
                onSaved={() => void load()}
                patientId={patientId}
              />
            ) : undefined
          }
        />
      ) : null}
      {overview.diet ? (
        <AdherenceCard activity={overview.activity} diet={overview.diet} />
      ) : null}
      {overview.wellbeing ? (
        <WellbeingCard entries={overview.wellbeing} />
      ) : null}
      {overview.records ? <RecordsCard records={overview.records} /> : null}
      {/* Roles without the Profile & settings tab read and use the package here (END-012). */}
      {tabs.includes("profile") && !packageOnOverview ? null : (
        <PackageCard patientId={patientId} />
      )}
      <CommentsActivity canComment={canComment} patientId={patientId} />
    </div>
  );

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      {back}
      <header className="flex min-w-0 flex-wrap items-center gap-4">
        <Avatar className="size-14">
          <AvatarFallback
            aria-label={getUiLabel("PATIENT_DETAIL_AVATAR_ARIA", {
              name: header.name,
            })}
          >
            {initialsOf(header.name)}
          </AvatarFallback>
        </Avatar>
        <div className="grid gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">{header.name}</h1>
            <Badge variant={header.active ? "success" : "neutral"}>
              {getUiLabel(
                header.active
                  ? "PATIENT_STATUS_ACTIVE_BADGE"
                  : "PATIENT_STATUS_INACTIVE_BADGE",
              )}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {formatIdentityLine(
              {
                id: header.id,
                sex: header.sex,
                age: header.age,
                clinic: header.clinic ?? "",
              },
              getUiLabel,
            )}
          </p>
        </div>
        {canPrescribe ? (
          <Link
            aria-label={getUiLabel("ENDO_PATIENT_PRESCRIBE_ARIA", {
              patient: header.name,
            })}
            className={`${canBook ? "" : "ml-auto"}inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none`}
            href={prescribeHref}
          >
            {getUiLabel("ENDO_PATIENT_PRESCRIBE_TITRATE_BUTTON")}
          </Link>
        ) : null}
        {canSetActive ? (
          <div className={canBook ? "" : "ml-auto"}>
            <SetActiveButton
              active={header.active}
              onChanged={() => void load()}
              patientId={header.id}
              patientName={header.name}
            />
          </div>
        ) : null}
        {canBook ? (
          <div className="ml-auto">
            <LabelButton
              labelKey="ADMIN_BOOK_BUTTON"
              onClick={() => setBookOpen(true)}
              type="button"
            />
            <BookAppointmentDialog
              onAddLink={(id) => {
                setBookOpen(false);
                follow.addLink(id);
              }}
              onOpenChange={setBookOpen}
              onViewDetails={(id) => {
                setBookOpen(false);
                follow.viewDetails(id);
              }}
              open={bookOpen}
              patient={{ id: header.id, name: header.name }}
            />
            {follow.node}
          </div>
        ) : null}
      </header>
      <p className="text-sm text-muted-foreground">
        {getUiLabel("PATIENT_DETAIL_SUBTITLE")}
      </p>
      <Tabs
        ariaLabel={getUiLabel("PATIENT_DETAIL_TABS_ARIA")}
        onValueChange={selectTab}
        tabs={tabs.map((tab) => ({
          value: tab,
          label: getUiLabel(TAB_LABEL[tab]),
          content:
            tab === "overview" ? (
              overviewBody
            ) : tab === "medicines" ? (
              <MedicinesTab
                patientId={patientId}
                patientName={canPrescribe ? header.name : undefined}
              />
            ) : tab === "profile" ? (
              <ProfileTab
                canEdit={canEditDemographics}
                patientId={patientId}
                showPackage={!packageOnOverview}
              />
            ) : tab === "activity" ? (
              <ActivityTab
                canAssign={canAssignTrainer}
                canEndPlan={canEndPlan}
                canExtendPlan={canExtendPlan}
                patientId={patientId}
                sections={activitySections}
              />
            ) : tab === "records" ? (
              <RecordsTab
                canManage={canManageDocuments}
                canUpload={canUploadDocuments}
                patientId={patientId}
              />
            ) : tab === "foodlog" ? (
              <FoodLogTab patientId={patientId} />
            ) : (
              <div className="min-h-24" />
            ),
        }))}
        value={active}
      />
    </div>
  );
}
