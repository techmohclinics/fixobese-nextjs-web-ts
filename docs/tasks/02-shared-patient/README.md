# 02 — Shared Patient Surfaces (SHR)

Scope: the patient surfaces that Dietitian, Endocrinologist and (read-only, where relevant) Personal trainer share: scoped patient list, Patient Details shell and every Overview section, the Medicines tab, the Consultations list, the shared data layer and the isolation tests.
Sources: Endocrinologist FRD v1.2 §3, §4 (4.1–4.11), §5, §9.1; Dietitian FRD v1.1 §4, §5, §6; Gym Trainer FRD v1.0 §4.1 (care team, health notes); Mobile Home/Wellbeing FRD (m4), Patient Medicines FRD (m5), Onboarding FRD (m6 §13); `DEVELOPMENT_PLAN.md` §2, §3, §5, §13. Conventions, statuses, label rules and the task template are in `00-README.md` and are not repeated here.

## Reading guide for this file

- **One component, many roles.** Every surface is built once as a role-agnostic component. Role differences enter only through a typed `PatientSurfaceContext` (see "Shared composition model" below) and named slots. A component never checks `role === "ENDOCRINOLOGIST"` inline; the portal passes capabilities and slot content.
- **Hidden is not secure.** Every action visibility flag here is UX only. The server decides (SHR-011, SHR-012).
- **Label ownership.** Shared keys use areas `PATIENT_`, `CONSULT_`, `MEDICINE_` and are defined once in this file. END/DIE/TRN task files list them as "existing: KEY". Keys marked "(proposed)" are not FRD wording but are needed for a complete UI; confirm wording with the BA.
- **FND references.** Only FND-001, FND-004 (generic API/error labels) and FND-016 (shared PDF/external-link viewer) are referenced by number. Other foundation dependencies are written as "FND UI primitives" (table, tabs, chip/badge, pager, chart wrapper, timeline, skeleton, date picker, empty state, shell) and must be mapped to FND task IDs when `01-foundation-auth-shell.md` is final.

## Shared composition model (applies to SHR-001 to SHR-010)

```
type StaffRole = "DIETITIAN" | "ENDOCRINOLOGIST" | "PERSONAL_TRAINER";

type PatientSurfaceContext = {
  role: StaffRole;                      // display + default capability set only
  capabilities: {
    canComment: boolean;                // Endo true, Dietitian true, Trainer false (OD-new-SHR-3)
    canMarkConsultAttended: boolean;    // Endo, Dietitian true
    canPrescribe: boolean;              // Endo only (slot visibility, not authorization)
    canRecordReadings: boolean;         // Endo only (body fat / muscle mass)
    showViewOnlyPrescriptionNote: boolean; // Dietitian, Trainer
  };
  tabs: Array<"overview" | "activity" | "medicines">;   // role-based (SHR-002)
  slots: {                              // each slot is optional ReactNode / render prop owned by END/DIE/TRN
    headerActions?, overviewExtras?, prescriptionActions?, readingActions?, medicinesTabActions?, activityTab?
  };
  hrefs: { patientDetails(id), consultationOpenTarget(visit) };   // role-specific routing
  scopeLabel: string;                   // clinic text(s) for subtitle/footer
};
```

Rules: capabilities are derived once from the authenticated session in one place (`getPatientSurfaceContext(session)`), are covered by unit tests, and are never read from URL/query/local storage. Slot content owned by END/DIE/TRN tasks is not built in this file.

## Epic SHR-E1 — Shared patient list, details and medicines

**Goal.** Give the three staff portals one trusted implementation of the patient list, Patient Details (Overview, Medicines), Consultations and the read models behind them, so a rule such as "score band colours", "ongoing vs finished" or "who can see this patient" is implemented and tested exactly once. The epic ends with a cross-role isolation test suite that proves out-of-scope patients, visits, PDFs and comments cannot be read or written, even by direct URL.

**Order and dependencies**

| Order | Task | Title | Initial status | Depends on | Blocked by |
| ----- | ---- | ----- | -------------- | ---------- | ---------- |
| 1 | SHR-013 | Shared patient domain helpers and formatters | TO DO | none | none |
| 1 | SHR-009c | Medicine status, step and schedule calculation library (+ unit tests) | TO DO | SHR-013 | OD-new-SHR-6 (rule confirmation, non-blocking) |
| 1 | SHR-011 | Shared adapters and read models against ERPNext | WAITING EXTERNAL | FND-001, FND-004 | OD-1 |
| 2 | SHR-001 | Scoped patient list component | BACKLOG | SHR-013, SHR-011 (or fixture adapter), FND UI primitives | none |
| 2 | SHR-002 | Patient Details shell, header, tabs | BACKLOG | SHR-013, SHR-011 (or fixture adapter), FND UI primitives | none |
| 3 | SHR-003 | Care team and Upcoming visits | BACKLOG | SHR-002 | none |
| 3 | SHR-004 | OASIS onboarding assessment card | BACKLOG | SHR-002, SHR-013 | none |
| 3 | SHR-005 | Lab and body-composition values | BACKLOG | SHR-002 | none |
| 3 | SHR-006 | Adherence and Wellbeing | BACKLOG | SHR-002 | OD-5 (medication stays hidden) |
| 3 | SHR-007 | Records and Comments & Activity | BACKLOG | SHR-002 | OD-new-SHR-3 (trainer comments), OD-new-SHR-4 |
| 3 | SHR-008 | Prescriptions card (view only) | BACKLOG | SHR-002, SHR-009c, FND-016 | none |
| 4 | SHR-009 | Medicines tab: Summary and Schedule | BACKLOG | SHR-002, SHR-009c, FND-016 | OD-new-SHR-5 (Medication settings read) |
| 4 | SHR-009b | Medicines tab: Dose history | BACKLOG | SHR-009, SHR-009c, FND-016 | none |
| 4 | SHR-010 | Consultations list and actions (Endo + Dietitian) | BACKLOG | SHR-013, SHR-011, FND-016 | OD-6 (clinic timezone) |
| 5 | SHR-012 | Shared-surface authorization and scope isolation tests | BACKLOG | SHR-001..SHR-011 | OD-1 (needs real or contract-faithful fixtures) |

Suggested build order inside the epic: SHR-013 -> SHR-009c -> (SHR-001, SHR-002 in parallel) -> sections (SHR-003..SHR-008 in parallel) -> SHR-009/009b -> SHR-010 -> SHR-012. SHR-011 runs in parallel from day one against a typed fixture adapter; real endpoints are swapped in when OD-1 is resolved.

**New open decisions raised in this file** (propose adding to the README list)

| ID | Question | Default used in this backlog |
| -- | -------- | ---------------------------- |
| OD-new-SHR-1 | Patient Details tab matrix per role (Activity tab for Dietitian; does Personal trainer open this page at all, or only the TRN workout page?) | Endo: Overview, Activity, Medicines. Dietitian: Overview, Medicines (view only). Trainer: not routed to this page in Phase 1; shared sections reusable by TRN. |
| OD-new-SHR-2 | Multi-clinic subtitle/footer text for staff assigned to several clinics ('<clinic>') | Clinic names joined with ", " |
| OD-new-SHR-3 | May Personal trainer comment on a patient? Comment max length? | Trainer cannot comment; no max-length validation until stated (server limit mapped to a label) |
| OD-new-SHR-4 | Records: should a record row open the stored file? Allowed for patient-uploaded images/PDFs? | Rows are display-only; open-in-viewer is a flagged follow-up |
| OD-new-SHR-5 | Medication settings read contract: Ending soon period (days), Finished-medicines retention, Medicine slots (names, windows, order) | Read from ERPNext settings; retention "all" for staff |
| OD-new-SHR-6 | Confirm dose-history rules: inclusive end date (start + duration - 1 day), calendar-month clamping at month end, singular wording ('1 week'), which step is "current" for a finished medicine | See SHR-009c |
| OD-new-SHR-8 | Must reads of patient records (not only writes) be audit-logged for access review? | No read audit in UI scope; server decides (SHR-011) |
| OD-new-SHR-9 | OASIS re-take cadence (3 months from onboarding vs from last re-take) and whether staff see the 'Provisional' label | Backend-provided dates shown; no 'Provisional' |
| OD-new-SHR-10 | Prescriptions card: is the Dietitian-FRD 'Current' badge an alternative to, or in addition to, the Ongoing/Finished/Stopped tag? | Both shown (SHR-008) |
| OD-new-SHR-7 | Consultation status when a start time has passed and the visit is not yet attended; where past unattended visits are listed | 'Due now' until marked; past-day unattended visits are not listed (gap) |



## Traceability (FRD section -> tasks)

| FRD source | Requirement | Task(s) |
| ---------- | ----------- | ------- |
| Endo §3, §3.1, §3.2; Dietitian §4, §4.1, §4.2 | Scoped patient list, columns, badges, bands, filters, footer, empty state, no add button | SHR-001, SHR-013, SHR-011, SHR-012 |
| Endo §4 (subtitle), §4.1; Dietitian §5, §5.1 (header) | Patient Details shell, header, tabs, '← Patients' | SHR-002 |
| Endo §4.2, §4.3; Dietitian §5.1; Gym Trainer §4.1 (care team) | Care team, upcoming visits | SHR-003 |
| Endo §4.5, §9.6 (OASIS mapping display), m6 §13 | OASIS card, domain bars, history, bands | SHR-004, SHR-013 |
| Endo §4.6, Dietitian §5.1 | Lab and body-composition table, source labels | SHR-005 (+ END for '+ Record reading') |
| Endo §4.7, §4.8, §12; Dietitian §5.1; m4 §5 | Adherence (no medication), Wellbeing | SHR-006 |
| Endo §4.9, §4.10, §10 (audit); Dietitian §5.1, §11 | Records, Comments & Activity, event rendering | SHR-007 |
| Endo §4.4, §6.6 (viewer, chips); Dietitian §5.2; Gym Trainer §4.1 (Health notes) | Prescriptions card, view-only note | SHR-008 (+ FND-016 viewer, END actions) |
| Endo §4.11, §6.7; m5 §2–§5 | Medicines tab: Summary, Schedule, Dose history, rules | SHR-009, SHR-009b, SHR-009c |
| Endo §5, §10 (link notifications); Dietitian §6, §11 | Consultations lists, Join, Open, Mark attended | SHR-010 |
| DEVELOPMENT_PLAN §2, §3.3, §7, §8 | Server-side scope, adapters, authorization tests | SHR-011, SHR-012 |
| Endo §2.4 | Common list behaviour (search, sort, pager 20/100/500/2500, footer 'N of M') | SHR-001, SHR-010 (pager), SHR-011 |

**FRD requirements not turned into tasks in this file (owned elsewhere or flagged)**

| Item | Where handled / status |
| ---- | ---------------------- |
| Endo §4.1 'Prescribe & Titrate' header button; §4.4 'Prescribe'; §4.11 'Prescribe' | Slots provided (SHR-002, SHR-008, SHR-009); behaviour owned by END tasks |
| Endo §4.12 Activity tab content | Tab slot provided (SHR-002); content owned by END/TRN Activity tasks |
| Endo §4.13 Package card and Assign Package | `overviewExtras` slot (SHR-002); owned by END; placement in the Overview order is undefined in the FRD |
| Dietitian §8.8 Diet Plan card; §3.3 'Adjust plan' | Slots; owned by DIE |
| Endo §4.6 '+ Record reading' dialog, ranges 3–70% / 10–70% | Slot (SHR-005); owned by END |
| Notifications panel and unread dot (Endo §2.3, Dietitian §2.3) | FND; SHR-010 only defines the link-changed/visit notification texts |
| Gym Trainer §4.1 header (current plan, create/edit plan, mark exercises) | TRN |
| Patient-app Next dose card visibility switch, medicine icon colours, month calendar (m5 §2–§3) | Patient-app only; not built (staff FRD does not require) |
| Finished-medicine retention period (m5 §5) | OD-new-SHR-5: staff view shows all finished medicines until confirmed |
| Mobile 'Provisional' score label (m6 §13.3) | Not built; OD-new-SHR-9 |

**Ambiguities and gaps found while writing this file**

1. Dietitian FRD §5.1 lists Medication adherence; Endo FRD §4.7/plan say it is not shown. Followed the plan (OD-5), no medication prop exists.
2. Tab matrix per role (Activity for Dietitian; whether Personal trainer opens this page) is undefined (OD-new-SHR-1).
3. FRD 'Current' badge (Dietitian) vs Ongoing/Finished/Stopped tags (Endo) on the Prescriptions card are both implemented (OD-new-SHR-10).
4. Dose-history rules need BA confirmation: inclusive end date, month-end clamping, singular wording, which step is 'current' for finished medicines, effect of a Stop line with a future date (OD-new-SHR-6).
5. Consultations: past-day unattended visits are unreachable; 'Due now' threshold; no confirm before the irreversible Mark attended; Endo contexts other than 'Monthly visit N of M' (OD-new-SHR-7).
6. OASIS: re-take rule differs between staff FRD (3 months from onboarding) and mobile FRD (from last assessment) (OD-new-SHR-9); labelled 'Complete' vs 'Onboarding complete'.
7. Trainer comment permission, comment length limit, and whether Records rows open the file are unspecified (OD-new-SHR-3, -4).
8. Multi-clinic text for the subtitle/footer ('<clinic>') when a staff member has several clinics (OD-new-SHR-2); plural/singular wording for '1 patient still pending' and '1 week/day/month' is not in the FRD.
9. Numeric FND task IDs other than FND-001, FND-004 and FND-016 were not available when this file was written; dependencies are expressed as 'FND UI primitives' and must be mapped.
10. Prescription 'Ending soon' period and Medicine slot names/windows (only Morning 05:00–11:59 and Night 20:00–04:59 appear in the FRDs) must come from Super-admin settings; Afternoon/Evening windows in fixtures are assumptions.

<!-- EPIC_TABLE:START -->
## Epics and tasks in this module

| Epic | Tasks | Test cases | Status mix |
| ---- | ----- | ---------- | ---------- |
| [SHR-E1](shr-e1/README.md) | 15 | 232 | 12 BACKLOG · 1 TO DO · 1 WAITING EXTERNAL · 1 READY FOR REVIEW |
<!-- EPIC_TABLE:END -->
