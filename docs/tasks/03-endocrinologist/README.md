# Endocrinologist Portal — Task Backlog (END)

Source: `Endocrinologist.txt` (FRD v1.2, 30 Nov 2026, all sections), `DEVELOPMENT_PLAN.md` sections 2, 3, 5.B, 6, 8, 12.3, 13, mobile FRDs m1, m4, m5, m7, Gym_Trainer.txt (activity wording).
Conventions, statuses, template, label rules and test-case ID format: see `00-README.md`. Shared foundation tasks are `FND-001..019` (`01-foundation-auth-shell.md`); shared patient surfaces are `SHR-001..012` (`02-shared-patient-surfaces.md`).

Label ownership: keys with prefix `PATIENT_`, `CONSULT_`, `MEDICINE_` are owned by SHR tasks and are referenced here as "existing". Keys introduced in this file use `ENDO_<SCREEN>_<ELEMENT>`. `COMMON_*`, `ERR_*`, `SHELL_*` and `AUTH_*` are owned by FND tasks. Where a label is a proposal (FRD gives no wording) it is marked "(proposed)" and needs BA/product sign-off before UAT.

Role naming: UI says Dietitian / Endocrinologist / Personal trainer. Where the FRD says "Gym coach" / "Gym trainer" / "Nutritionist" the label value uses the decided names (README), the FRD text is quoted only in the traceability table.

## Epics at a glance

| Epic | Goal | Tasks |
| ---- | ---- | ----- |
| E1 Endocrinologist shell and masters | Portal configuration (navigation, role chip, routing) and the five clinical masters that feed prescribing | END-001 .. END-007 |
| E2 Patient details endocrinologist actions | Compose the shared patient views for the Endocrinologist and add the role-only actions (reading capture, package assign, view-only activity) | END-008 .. END-012 |
| E3 Prescribe & Titrate | The highest-risk clinical workflow: prescription form, validations, transaction, PDF, patient notifications, dose history | END-013 .. END-023 |
| E4 Clinical workflows | Consultations, wellbeing flags, referrals, notifications, ERPNext adapters, permission matrix and end-to-end suite | END-024 .. END-031 |

## Dependency and order summary

| Task | Title | Initial status | Depends on | Blocked by |
| ---- | ----- | -------------- | ---------- | ---------- |
| END-001 | Endocrinologist portal configuration | TO DO | FND-004, FND-007, FND-012 | none |
| END-002 | Master list screen framework | TO DO | FND-005, FND-013, END-001 | OD-3 (delete policy, proposal used) |
| END-003 | Dosage Forms master | BACKLOG | END-002 | none |
| END-004 | Prescription Duration master | BACKLOG | END-002 | none |
| END-005 | Prescription Dosage master | BACKLOG | END-002 | Medicine slots master read (Super-admin, external) |
| END-006 | Medications master | BACKLOG | END-002, END-003, END-004, END-005 | none |
| END-007 | Lab Tests master | BACKLOG | END-002 | none |
| END-008 | My Patients wiring | TO DO | SHR-001, END-001 | none |
| END-009 | Patient details Endocrinologist actions | BACKLOG | SHR-002, END-001 | none |
| END-010 | Record body-fat / muscle reading | WAITING EXTERNAL | SHR-005, END-009 | OD-1 (readings endpoint) |
| END-011 | Activity tab (view-only) | BACKLOG | SHR-002 | OD-8 for settings-derived values |
| END-012 | Package card and Assign Package | WAITING EXTERNAL | SHR-002, END-009 | OD-1, OD-9 |
| END-013 | Prescribe screen shell and patient selection | BACKLOG | END-001, END-009 | none |
| END-014 | Drug prescription table rows | BACKLOG | END-013, END-003..END-006, SHR-011 | none |
| END-015 | Change type logic | BACKLOG | END-014, END-023 | Clinical sign-off |
| END-016 | Start date and end-date calculation | BACKLOG | END-013 | Clinic timezone OD-6 |
| END-017 | Prescription validations and error messages | BACKLOG | END-014, END-015, END-016 | none |
| END-018 | Note and attachment | BACKLOG | END-013, FND-016 | OD-1 (storage contract) |
| END-019 | Issue prescription transaction | WAITING EXTERNAL | END-017, END-018, END-023 | OD-1 (RX numbering, atomicity) |
| END-020 | Prescription PDF generation and viewer | WAITING EXTERNAL | END-019, FND-016 | OD-1 (PDF generation owner) |
| END-021 | Patient notifications on issue/step/stop | WAITING EXTERNAL | END-019 | OD-9, OD-11 |
| END-022 | Current prescriptions and dose history below the form | BACKLOG | SHR-008, SHR-009, END-013 | none |
| END-023 | Dose-step and status calculation correctness suite | TO DO | none (pure logic) | Clinical sign-off |
| END-024 | Consultations for Endocrinologist | BACKLOG | SHR-010, END-001 | none |
| END-025 | Wellbeing flags list | WAITING EXTERNAL | END-001, END-029 | OD-1 |
| END-026 | Flag actions | WAITING EXTERNAL | END-025 | OD-1 |
| END-027 | Referrals | WAITING EXTERNAL | END-001, SHR-004 | OD-11 |
| END-028 | Endocrinologist notifications | WAITING EXTERNAL | FND-014, END-001 | OD-1 |
| END-029 | Endocrinologist ERPNext adapters | WAITING EXTERNAL | FND-001, SHR-011 | OD-1 |
| END-030 | Permission matrix and negative-action tests | BACKLOG | END-001..END-028 | none |
| END-031 | End-to-end journey suite | BACKLOG | END-030 and all feature tasks | none |

Suggested build order (plan 9.4): END-001 -> END-002..007 (masters) -> END-008..012 -> END-023 -> END-013..END-022 -> END-024..END-028 -> END-029 as contracts arrive -> END-030, END-031.

## Cross-cutting open questions (referenced by tasks)

- OD-new-1 (master footer note wording): FRD 9.1 says "'Used in …' note and the record count" without the text per master. This file proposes wording per master and marks it "(proposed)".
- OD-new-2 (duplicate-name matching): FRD says duplicate IDs are not allowed. Proposal: trimmed and case-insensitive comparison, enforced server-side, client pre-check only for UX.
- OD-new-3 (route prefix and URLs): proposal `/endocrinologist/...`; confirm with FND-012.
- OD-3 (in-use master deletion): this backlog implements "archive/deactivate when in use; hard delete only when never referenced" and keeps a rename path; confirm with client.
- OD-new-4 (flag creation owner): flags are created by the patient-app/ERPNext side (m4: mood 'Very bad' or red-flag side effect). The portal only lists and actions; END-025 documents the rule for test fixtures.

---

# Epic E1 — Endocrinologist shell and masters

Goal: give the Endocrinologist a correctly scoped portal (navigation, breadcrumbs, role chip, sign-in messages, home routing) and the five masters (Medications, Dosage forms, Prescription dosage, Prescription duration, Lab tests) that every prescription depends on.
Order: END-001 first; END-002 builds the shared list/dialog framework; END-003, 004, 007 are independent of each other; END-005 needs the Medicine slots read; END-006 needs 003, 004 and 005 for its dropdowns.

## FRD requirements not converted to a build task, or needing a decision

1. FRD 6.6 PDF is "generated automatically" but the generating system (portal BFF vs ERPNext print format) is undefined: OD-1; END-020 specifies content only.
2. End-date convention: FRD 6.3 says "start date + Duration", while FRD/mobile examples ('01 – 28 Jul 2026 · 4 weeks') imply an inclusive last day: OD-new-15, confirmed inclusive by clinical 2026-12-23.
3. Strength: the ERP now names the first strength of a medication as its default (guide `portal.masters.medications`), so the portal pre-selects it (2026-12-31); no explicit mandatory flag on the table column: OD-new-13; strength comparison needs a numeric-plus-unit format on strengths: OD-new-5c.
4. Stop lines: FRD requires Medication, Dosage and Duration on every row, which is awkward for Stop; 'Other' reason free text not specified: OD-new-14. Stop on the day the current step began: OD-new-19.
5. Scheduled steps and overlap when a future step already exists: OD-new-17. RX number reset per year / per clinic and gap policy: OD-new-18.
6. Package assignment details (start-date range, end-date rule, replace vs add, usage format): OD-new-12; reminder owner OD-9.
7. Referral list scope (which patients get a card): OD-new-25; destinations/push OD-11. Flag mood values (Good/Bad vs Okay/Very bad): OD-new-21.
8. Master footer 'Used in …' wording per master and the in-use delete policy: OD-new-1, OD-3. Duplicate-name matching rules: OD-new-2. Editing a Duration or Dosage that is in use (snapshot): OD-new-6.
9. Subtitle in 6 has an unbalanced parenthesis; 'Gym coach' / 'Nutritionist' wording is mapped to Personal trainer / Dietitian in labels; BA should align the FRD.
10. FRD 1.2 says OTP by SMS; the platform decision is WhatsApp (FND-008).

<!-- EPIC_TABLE:START -->
## Epics and tasks in this module

| Epic | Tasks | Test cases | Status mix |
| ---- | ----- | ---------- | ---------- |
| [E1 Endocrinologist shell and masters](e1-endocrinologist-shell-and-masters/README.md) | 7 | 79 | 7 READY FOR REVIEW |
| [E2 Patient details endocrinologist actions](e2-patient-details-endocrinologist-actions/README.md) | 5 | 61 | 5 READY FOR REVIEW |
| [E3 Prescribe & Titrate](e3-prescribe-titrate/README.md) | 11 | 145 | 1 WAITING EXTERNAL · 10 READY FOR REVIEW |
| [E4 Clinical workflows](e4-clinical-workflows/README.md) | 8 | 92 | 1 BACKLOG · 1 WAITING EXTERNAL · 6 READY FOR REVIEW |
<!-- EPIC_TABLE:END -->
